from contextlib import contextmanager
import logging

import jwt

from fastapi import (
    FastAPI,
    HTTPException,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from pydantic import BaseModel, Field

from psycopg2.extras import RealDictCursor

from database import get_connection
from ai_model.failure_prediction import predict_failure

from auth import ALGORITHM, SECRET_KEY
from auth_routes import router as auth_router


# ==========================================
# 1. CONFIGURATION
# ==========================================

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger("smart_factory")

API_VERSION = "2.5.2"


# ==========================================
# 2. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Smart Factory API",
    description=(
        "AI-Based Machine Monitoring "
        "and Failure Prediction"
    ),
    version=API_VERSION
)

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173", "https://smart-factory-ai-system-2.onrender.com"
    ],

    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)

security = HTTPBearer(auto_error=False)


# ==========================================
# 3. REQUEST MODELS
# ==========================================

class RecoveryRequest(BaseModel):

    recovery_notes: str = Field(min_length=1)

    recovery_status: str = "Maintenance completed"

    temperature: float = Field(ge=0, le=200)

    health_score: float = Field(ge=0, le=100)


class SensorUpdate(BaseModel):

    machine_id: int = Field(gt=0)

    temperature: float = Field(ge=0, le=200)

    health_score: float = Field(ge=0, le=100)


# ==========================================
# 4. DATABASE HELPERS
# ==========================================

def database_connection():

    try:

        connection = get_connection()

        if connection is None:

            raise HTTPException(
                status_code=503,
                detail="Database connection failed"
            )

        return connection

    except HTTPException:

        raise

    except Exception:

        logger.exception("Database connection failed")

        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )


@contextmanager
def database_session(write=False):

    connection = database_connection()

    try:

        with connection.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            yield cursor

        if write:
            connection.commit()

    except HTTPException:

        connection.rollback()

        raise

    except Exception:

        connection.rollback()

        logger.exception("Database operation failed")

        raise HTTPException(
            status_code=500,
            detail=(
                "Database operation failed. "
                "Check backend terminal logs."
            )
        )

    finally:

        connection.close()


def get_machine_by_id(cursor, machine_id):

    cursor.execute(
        """
        SELECT *
        FROM machines
        WHERE machine_id = %s
        """,
        (machine_id,)
    )

    machine = cursor.fetchone()

    if not machine:

        raise HTTPException(
            status_code=404,
            detail="Machine not found"
        )

    return machine


# ==========================================
# 5. JWT AUTHENTICATION
# ==========================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        security
    )
):

    authentication_error = HTTPException(
        status_code=401,
        detail="Not authenticated",
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )

    invalid_token_error = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token",
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )

    if credentials is None:

        raise authentication_error

    token = credentials.credentials

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if user_id is None:

            raise invalid_token_error

    except jwt.ExpiredSignatureError:

        raise HTTPException(
            status_code=401,
            detail="Authentication token has expired",
            headers={
                "WWW-Authenticate": "Bearer"
            }
        )

    except jwt.InvalidTokenError:

        raise invalid_token_error

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT
                user_id,
                full_name,
                email,
                created_at
            FROM users
            WHERE user_id::text = %s
            """,
            (str(user_id),)
        )

        user = cursor.fetchone()

        if not user:

            raise invalid_token_error

        return user


# ==========================================
# 6. AI PREDICTION FUNCTIONS
# ==========================================

def normalize_prediction(result):

    if isinstance(result, dict):

        risk = result.get("failure_risk")

        if risk is None:
            risk = result.get("risk_level")

        probability = result.get(
            "failure_probability"
        )

        recommendation = result.get(
            "recommendation"
        )

        message = result.get("message")

    elif isinstance(result, (tuple, list)):

        if len(result) < 3:

            raise ValueError(
                "AI prediction result is incomplete"
            )

        risk = result[0]
        probability = result[1]
        recommendation = result[2]

        message = (
            result[3]
            if len(result) > 3
            else None
        )

    else:

        raise ValueError(
            "Unsupported AI prediction result"
        )

    if risk is None:

        raise ValueError(
            "Missing failure risk"
        )

    if probability is None:

        raise ValueError(
            "Missing failure probability"
        )

    if recommendation is None:

        raise ValueError(
            "Missing recommendation"
        )

    return {
        "failure_risk": str(risk),

        "failure_probability": float(probability),

        "recommendation": str(recommendation),

        "message": (
            str(message)
            if message is not None
            else None
        )
    }


def save_prediction(cursor, machine):

    result = normalize_prediction(
        predict_failure(machine)
    )

    cursor.execute(
        """
        INSERT INTO prediction_history (
            machine_id,
            machine_name,
            failure_probability,
            risk_level,
            prediction_result,
            recommendation
        )
        VALUES (%s, %s, %s, %s, %s, %s)
        RETURNING *
        """,

        (
            machine["machine_id"],
            machine["machine_name"],
            result["failure_probability"],
            result["failure_risk"],
            result["message"] or result["failure_risk"],
            result["recommendation"]
        )
    )

    return cursor.fetchone()


def save_temperature(cursor, machine):

    cursor.execute(
        """
        INSERT INTO temperature_history (
            machine_id,
            temperature
        )
        VALUES (%s, %s)
        RETURNING *
        """,

        (
            machine["machine_id"],
            machine["temperature"]
        )
    )

    return cursor.fetchone()


def calculate_status(temperature, health_score):

    if temperature < 85 and health_score > 50:

        return "Running"

    return "Maintenance"


def update_machine_sensors(
    cursor,
    machine_id,
    temperature,
    health_score
):

    status = calculate_status(
        temperature,
        health_score
    )

    cursor.execute(
        """
        UPDATE machines

        SET temperature = %s,
            health_score = %s,
            status = %s

        WHERE machine_id = %s

        RETURNING *
        """,

        (
            temperature,
            health_score,
            status,
            machine_id
        )
    )

    machine = cursor.fetchone()

    if not machine:

        raise HTTPException(
            status_code=404,
            detail="Machine not found"
        )

    return machine


# ==========================================
# 7. HOME AND HEALTH
# ==========================================

@app.get("/", tags=["Home"])
def home():

    return {
        "message": "Smart Factory API is running",
        "version": API_VERSION
    }


@app.get("/health", tags=["Home"])
def health():

    with database_session() as cursor:

        cursor.execute("SELECT 1")

        cursor.fetchone()

    return {
        "status": "healthy",
        "database": "connected"
    }


# ==========================================
# 8. MACHINE MANAGEMENT
# ==========================================

@app.get("/machines", tags=["Machines"])
def get_machines(
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT *
            FROM machines
            ORDER BY machine_id
            """
        )

        return cursor.fetchall()


@app.get(
    "/machines/{machine_id}",
    tags=["Machines"]
)
def get_machine(
    machine_id: int,
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        return get_machine_by_id(
            cursor,
            machine_id
        )


# ==========================================
# 9. AI FAILURE PREDICTIONS
# ==========================================

@app.get(
    "/predictions",
    tags=["AI Predictions"]
)
def get_predictions(
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT DISTINCT ON (p.machine_id)
                p.*,
                m.machine_name AS machine_name

            FROM prediction_history p

            JOIN machines m
                ON p.machine_id = m.machine_id

            ORDER BY
                p.machine_id,
                p.prediction_id DESC
            """
        )

        return cursor.fetchall()


@app.post(
    "/predict/{machine_id}",
    tags=["AI Predictions"]
)
def predict_machine(
    machine_id: int,
    current_user: dict = Depends(get_current_user)
):

    with database_session(write=True) as cursor:

        machine = get_machine_by_id(
            cursor,
            machine_id
        )

        prediction = save_prediction(
            cursor,
            machine
        )

        return prediction


@app.get(
    "/predictions/history",
    tags=["AI Predictions"]
)
def get_prediction_history(
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT
                p.*,
                m.machine_name AS machine_name

            FROM prediction_history p

            JOIN machines m
                ON p.machine_id = m.machine_id

            ORDER BY p.prediction_id DESC

            LIMIT 100
            """
        )

        return cursor.fetchall()


@app.get(
    "/predictions/history/{machine_id}",
    tags=["AI Predictions"]
)
def get_machine_prediction_history(
    machine_id: int,
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        get_machine_by_id(
            cursor,
            machine_id
        )

        cursor.execute(
            """
            SELECT
                p.*,
                m.machine_name AS machine_name

            FROM prediction_history p

            JOIN machines m
                ON p.machine_id = m.machine_id

            WHERE p.machine_id = %s

            ORDER BY p.prediction_id DESC

            LIMIT 100
            """,

            (machine_id,)
        )

        return cursor.fetchall()


# ==========================================
# 10. AUTOMATIC RECOVERY MANAGEMENT
# ==========================================

@app.get(
    "/recovery",
    tags=["Recovery"]
)
def get_recovery_history(
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT
                r.recovery_id,
                r.machine_id,
                r.machine_name,
                r.recovery_status,
                r.recovery_time,
                r.recovery_notes

            FROM recovery_history r

            ORDER BY r.recovery_id DESC
            """
        )

        return cursor.fetchall()


@app.post(
    "/recovery/{machine_id}",
    tags=["Recovery"]
)
def recover_machine(
    machine_id: int,
    request: RecoveryRequest,
    current_user: dict = Depends(get_current_user)
):

    recovery_notes = request.recovery_notes.strip()

    if not recovery_notes:

        raise HTTPException(
            status_code=422,
            detail="Recovery notes cannot be empty"
        )

    with database_session(write=True) as cursor:

        get_machine_by_id(
            cursor,
            machine_id
        )

        machine = update_machine_sensors(
            cursor,
            machine_id,
            request.temperature,
            request.health_score
        )

        recovery_status = (
            request.recovery_status
            if machine["status"] == "Running"
            else "Maintenance"
        )

        cursor.execute(
            """
            INSERT INTO recovery_history (
                machine_id,
                machine_name,
                recovery_notes,
                recovery_status
            )

            VALUES (%s, %s, %s, %s)

            RETURNING *
            """,

            (
                machine["machine_id"],
                machine["machine_name"],
                recovery_notes,
                recovery_status
            )
        )

        recovery = cursor.fetchone()

        temperature_record = save_temperature(
            cursor,
            machine
        )

        prediction = save_prediction(
            cursor,
            machine
        )

        return {
            "message": "Recovery processed successfully",

            "machine": machine,

            "recovery": recovery,

            "temperature_record": temperature_record,

            "prediction": prediction
        }


# ==========================================
# 11. TEMPERATURE HISTORY
# ==========================================

@app.get(
    "/temperature-history",
    tags=["Temperature"]
)
def get_temperature_history(
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        cursor.execute(
            """
            SELECT
                t.*,
                m.machine_name

            FROM temperature_history t

            JOIN machines m
                ON t.machine_id = m.machine_id

            ORDER BY t.reading_id DESC

            LIMIT 500
            """
        )

        return cursor.fetchall()


@app.get(
    "/temperature-history/{machine_id}",
    tags=["Temperature"]
)
def get_machine_temperature_history(
    machine_id: int,
    current_user: dict = Depends(get_current_user)
):

    with database_session() as cursor:

        get_machine_by_id(
            cursor,
            machine_id
        )

        cursor.execute(
            """
            SELECT
                t.*,
                m.machine_name

            FROM temperature_history t

            JOIN machines m
                ON t.machine_id = m.machine_id

            WHERE t.machine_id = %s

            ORDER BY t.reading_id DESC

            LIMIT 100
            """,

            (machine_id,)
        )

        return cursor.fetchall()


@app.post(
    "/temperature-history/save",
    tags=["Temperature"]
)
def save_current_temperatures(
    current_user: dict = Depends(get_current_user)
):

    with database_session(write=True) as cursor:

        cursor.execute(
            """
            SELECT *
            FROM machines
            ORDER BY machine_id
            """
        )

        machines = cursor.fetchall()

        readings = []

        for machine in machines:

            reading = save_temperature(
                cursor,
                machine
            )

            readings.append(reading)

        return {
            "message": (
                "Current temperature readings "
                "saved successfully"
            ),

            "total_saved": len(readings),

            "readings": readings
        }


# ==========================================
# 12. REAL-TIME SENSOR SIMULATION
# ==========================================

@app.post(
    "/simulate-sensors",
    tags=["Sensors"]
)
def simulate_sensors(
    request: SensorUpdate,
    current_user: dict = Depends(get_current_user)
):

    with database_session(write=True) as cursor:

        get_machine_by_id(
            cursor,
            request.machine_id
        )

        machine = update_machine_sensors(
            cursor,
            request.machine_id,
            request.temperature,
            request.health_score
        )

        temperature_record = save_temperature(
            cursor,
            machine
        )

        prediction = save_prediction(
            cursor,
            machine
        )

        return {
            "message": (
                "Sensor reading saved and "
                "AI prediction generated successfully"
            ),

            "machine": machine,

            "temperature_record": temperature_record,

            "prediction": prediction
        }


# ==========================================
# 13. CURRENT LOGGED-IN USER
# ==========================================

@app.get(
    "/auth/me",
    tags=["Authentication"]
)
def get_logged_in_user(
    current_user: dict = Depends(get_current_user)
):

    return current_user
