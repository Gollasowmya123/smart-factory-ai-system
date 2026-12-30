
from pathlib import Path
import joblib
import pandas as pd


# ==========================================
# 1. LOAD TRAINED MODEL
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "failure_model.pkl"

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Trained model not found: {MODEL_PATH}. "
        "Run train_model.py first."
    )

model = joblib.load(MODEL_PATH)

print("AI Failure Prediction Model Loaded Successfully!")


# ==========================================
# 2. PREDICT MACHINE FAILURE
# ==========================================

def predict_failure(machine):

    try:
        temperature = float(
            machine.get("temperature", 0)
        )

        health_score = float(
            machine.get("health_score", 100)
        )

        machine_name = machine.get(
            "machine_name",
            "Unknown Machine"
        )

        # Validate temperature

        if not 0 <= temperature <= 200:
            raise ValueError(
                "Temperature must be between 0 and 200 °C"
            )

        # Validate health score

        if not 0 <= health_score <= 100:
            raise ValueError(
                "Health score must be between 0 and 100"
            )

        # Prepare input data

        input_data = pd.DataFrame(
            [[temperature, health_score]],
            columns=[
                "temperature",
                "health_score"
            ]
        )

        # Predict failure probability

        probabilities = model.predict_proba(
            input_data
        )[0]

        failure_index = list(
            model.classes_
        ).index(1)

        failure_probability = float(
            probabilities[failure_index] * 100
        )

        # Classify risk

        if failure_probability >= 70:

            risk_level = "High"

            recommendation = (
                "Schedule immediate machine inspection"
            )

        elif failure_probability >= 30:

            risk_level = "Medium"

            recommendation = (
                "Schedule preventive maintenance "
                "and monitor machine condition"
            )

        else:

            risk_level = "Low"

            recommendation = (
                "Continue regular machine monitoring"
            )

        # Return prediction

        return {
            "machine_name": machine_name,
            "risk_level": risk_level,
            "failure_probability": round(
                failure_probability, 2
            ),
            "temperature": temperature,
            "health_score": health_score,
            "recommendation": recommendation,
            "message": (
                f"Machine failure risk: {risk_level}"
            )
        }

    except (ValueError, TypeError) as error:

        raise ValueError(
            f"Invalid machine input: {error}"
        ) from error
