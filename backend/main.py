
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from psycopg2.extras import RealDictCursor

from database import get_connection
from ai_model.failure_prediction import predict_failure


app = FastAPI(title="Smart Factory API")


# React frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Recovery request format
class RecoveryRequest(BaseModel):
    recovery_notes: str
    recovery_status: str = "Maintenance completed"


# 1. Home API
@app.get("/")
def home():
    return {"message": "Smart Factory API is running"}


# 2. Database health check
@app.get("/health")
def health():
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    conn.close()

    return {
        "status": "healthy",
        "database": "connected"
    }


# 3. Get all machines
@app.get("/machines")
def get_machines():
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT machine_id, machine_name, machine_type,
                   status, temperature, health_score
            FROM machines
            ORDER BY machine_id;
        """)

        return [dict(row) for row in cursor.fetchall()]

    except Exception as e:
        print("Machines error:", e)
        raise HTTPException(500, "Unable to fetch machines")

    finally:
        conn.close()


# 4. Get recovery history
@app.get("/recovery")
def get_recovery():
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT recovery_id, machine_id, machine_name,
                   recovery_status, recovery_time, recovery_notes
            FROM recovery_history
            ORDER BY recovery_id DESC;
        """)

        return [dict(row) for row in cursor.fetchall()]

    except Exception as e:
        print("Recovery history error:", e)
        raise HTTPException(500, "Unable to fetch recovery history")

    finally:
        conn.close()


# 5. Get latest saved prediction for each machine
# This endpoint does NOT create new prediction records.
@app.get("/predictions")
def get_predictions():
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT DISTINCT ON (machine_id)
                   prediction_id,
                   machine_id,
                   machine_name,
                   failure_probability,
                   risk_level,
                   prediction_result,
                   recommendation,
                   prediction_time
            FROM prediction_history
            ORDER BY machine_id, prediction_id DESC;
        """)

        predictions = [dict(row) for row in cursor.fetchall()]

        return {
            "total_machines": len(predictions),
            "predictions": predictions
        }

    except Exception as e:
        print("Prediction history error:", e)
        raise HTTPException(500, "Unable to fetch predictions")

    finally:
        conn.close()


# 6. Generate and save prediction for one machine
@app.post("/predict/{machine_id}")
def predict_machine(machine_id: int):
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT machine_id, machine_name,
                   temperature, health_score
            FROM machines
            WHERE machine_id = %s;
        """, (machine_id,))

        machine = cursor.fetchone()

        if machine is None:
            raise HTTPException(404, "Machine not found")

        result = predict_failure(dict(machine))

        cursor.execute("""
            INSERT INTO prediction_history (
                machine_id,
                machine_name,
                failure_probability,
                risk_level,
                prediction_result,
                recommendation,
                prediction_time
            )
            VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
            RETURNING prediction_id, prediction_time;
        """, (
            machine_id,
            machine["machine_name"],
            result["failure_probability"],
            result["risk_level"],
            result["message"],
            result["recommendation"]
        ))

        saved = cursor.fetchone()
        conn.commit()

        result["machine_id"] = machine_id
        result["prediction_id"] = saved["prediction_id"]
        result["prediction_time"] = saved["prediction_time"]

        return result

    except HTTPException:
        conn.rollback()
        raise

    except Exception as e:
        conn.rollback()
        print("Prediction error:", e)
        raise HTTPException(500, "Unable to generate prediction")

    finally:
        conn.close()


# 7. Get saved prediction history
@app.get("/predictions/history")
def get_prediction_history():
    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT prediction_id, machine_id, machine_name,
                   failure_probability, risk_level,
                   prediction_result, recommendation,
                   prediction_time
            FROM prediction_history
            ORDER BY prediction_id DESC
            LIMIT 100;
        """)

        return [dict(row) for row in cursor.fetchall()]

    except Exception as e:
        print("Prediction history error:", e)
        raise HTTPException(500, "Unable to fetch prediction history")

    finally:
        conn.close()


# 8. Save recovery record
@app.post("/recovery/{machine_id}")
def save_recovery(machine_id: int, request: RecoveryRequest):
    notes = request.recovery_notes.strip()
    status = request.recovery_status.strip()

    if not notes:
        raise HTTPException(400, "Recovery notes cannot be empty")

    if not status:
        raise HTTPException(400, "Recovery status cannot be empty")

    conn = get_connection()

    if conn is None:
        raise HTTPException(500, "Database connection failed")

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        cursor.execute("""
            SELECT machine_id, machine_name
            FROM machines
            WHERE machine_id = %s;
        """, (machine_id,))

        machine = cursor.fetchone()

        if machine is None:
            raise HTTPException(404, "Machine not found")

        cursor.execute("""
            INSERT INTO recovery_history (
                machine_id,
                machine_name,
                recovery_status,
                recovery_time,
                recovery_notes
            )
            VALUES (%s, %s, %s, CURRENT_TIMESTAMP, %s)
            RETURNING recovery_id, machine_id, machine_name,
                      recovery_status, recovery_time, recovery_notes;
        """, (
            machine_id,
            machine["machine_name"],
            status,
            notes
        ))

        saved = dict(cursor.fetchone())
        conn.commit()

        return {
            "message": "Recovery record saved successfully",
            "recovery": saved
        }

    except HTTPException:
        conn.rollback()
        raise

    except Exception as e:
        conn.rollback()
        print("Recovery save error:", e)
        raise HTTPException(500, "Unable to save recovery record")

    finally:
        conn.close()
