from pathlib import Path
import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "failure_model.pkl"

model = joblib.load(MODEL_PATH)


def predict_failure(machine):

    temperature = float(machine.get("temperature", 0))
    health_score = float(machine.get("health_score", 100))

    machine_name = machine.get(
        "machine_name", "Unknown Machine"
    )

    input_data = pd.DataFrame(
        [[temperature, health_score]],
        columns=["temperature", "health_score"]
    )

    probabilities = model.predict_proba(input_data)[0]

    failure_index = list(model.classes_).index(1)

    failure_probability = float(
        probabilities[failure_index] * 100
    )

    if failure_probability >= 70:
        risk_level = "High"
        recommendation = "Schedule immediate machine inspection"

    elif failure_probability >= 30:
        risk_level = "Medium"
        recommendation = "Monitor machine condition"

    else:
        risk_level = "Low"
        recommendation = "Machine operating normally"

    return {
        "machine_name": machine_name,
        "risk_level": risk_level,
        "failure_probability": round(failure_probability, 2),
        "temperature": temperature,
        "health_score": health_score,
        "recommendation": recommendation,
        "message": f"Machine failure risk: {risk_level}"
    }