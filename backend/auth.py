import os

from datetime import (
    datetime,
    timedelta,
    timezone
)

import jwt

from pwdlib import PasswordHash


# ==========================================
# 1. JWT CONFIGURATION
# ==========================================

SECRET_KEY = os.getenv("SECRET_KEY")

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60


if not SECRET_KEY:

    raise RuntimeError(
        "SECRET_KEY environment variable is missing"
    )


# ==========================================
# 2. PASSWORD HASHING CONFIGURATION
# ==========================================

password_hash = PasswordHash.recommended()


# ==========================================
# 3. HASH PASSWORD
# ==========================================

def hash_password(password: str) -> str:

    return password_hash.hash(password)


# ==========================================
# 4. VERIFY PASSWORD
# ==========================================

def verify_password(
    password: str,
    hashed_password: str
) -> bool:

    try:

        return password_hash.verify(
            password,
            hashed_password
        )

    except Exception:

        return False


# ==========================================
# 5. CREATE JWT ACCESS TOKEN
# ==========================================

def create_access_token(
    user_id: int,
    email: str
) -> str:

    now = datetime.now(timezone.utc)

    expires = now + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": now,
        "exp": expires

    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token
