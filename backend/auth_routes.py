import logging

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from psycopg2 import IntegrityError
from psycopg2.extras import RealDictCursor

from database import get_connection
from auth import (
    hash_password,
    verify_password,
    create_access_token
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# ========================================
# 1. USER REGISTRATION MODEL
# ========================================

class RegisterRequest(BaseModel):

    full_name: str = Field(
        min_length=1,
        max_length=100
    )

    email: str = Field(
        min_length=5,
        max_length=254
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )


# ========================================
# 2. USER LOGIN MODEL
# ========================================

class LoginRequest(BaseModel):

    email: str = Field(
        min_length=5,
        max_length=254
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )


# ========================================
# 3. USER REGISTRATION
# ========================================

@router.post("/register")
def register_user(user: RegisterRequest):

    full_name = user.full_name.strip()
    email = user.email.strip().lower()

    if not full_name:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Full name cannot be empty"
        )

    if "@" not in email:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email address"
        )

    conn = None

    try:

        # Connect to PostgreSQL
        conn = get_connection()

        # Generate secure password hash
        hashed_password = hash_password(
            user.password
        )

        with conn.cursor() as cursor:

            # Check existing user
            cursor.execute(
                """
                SELECT user_id
                FROM users
                WHERE email = %s
                """,
                (email,)
            )

            if cursor.fetchone():

                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )

            # Insert new user
            cursor.execute(
                """
                INSERT INTO users (
                    full_name,
                    email,
                    hashed_password
                )
                VALUES (%s, %s, %s)
                RETURNING user_id
                """,
                (
                    full_name,
                    email,
                    hashed_password
                )
            )

            user_id = cursor.fetchone()[0]

        # Save changes
        conn.commit()

        logger.info(
            "User registration successful"
        )

        return {
            "message": "Registration successful",
            "user_id": user_id
        }

    except HTTPException:

        if conn is not None:
            conn.rollback()

        raise

    except IntegrityError as exc:

        if conn is not None:
            conn.rollback()

        logger.exception(
            "Registration database constraint error"
        )

        if exc.pgcode == "23505":

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed"
        )

    except Exception:

        if conn is not None:
            conn.rollback()

        logger.exception(
            "Registration failed"
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed. Check backend terminal."
        )

    finally:

        if conn is not None:
            conn.close()


# ========================================
# 4. USER LOGIN
# ========================================

@router.post("/login")
def login_user(user: LoginRequest):

    email = user.email.strip().lower()

    conn = None

    try:

        conn = get_connection()

        with conn.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            cursor.execute(
                """
                SELECT
                    user_id,
                    full_name,
                    email,
                    hashed_password
                FROM users
                WHERE email = %s
                """,
                (email,)
            )

            db_user = cursor.fetchone()

        # Check email
        if not db_user:

            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        # Check password
        if not verify_password(
            user.password,
            db_user["hashed_password"]
        ):

            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        # Generate JWT token
        token = create_access_token(
            db_user["user_id"],
            db_user["email"]
        )

        logger.info("User login successful")

        return {
            "access_token": token,
            "token_type": "bearer",

            "user": {
                "user_id": db_user["user_id"],
                "full_name": db_user["full_name"],
                "email": db_user["email"]
            }
        }

    except HTTPException:

        if conn is not None:
            conn.rollback()

        raise

    except Exception:

        if conn is not None:
            conn.rollback()

        logger.exception("Login failed")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Login failed. Check backend terminal."
        )

    finally:

        if conn is not None:
            conn.close()