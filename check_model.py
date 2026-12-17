import joblib
import pandas as pd

model = joblib.load("backend/ai_model/failure_model.pkl")

samples = pd.DataFrame(
    [
        [45, 95],
        [60, 85],
        [85, 55],
        [90, 40]
    ],
    columns=["temperature", "health_score"]
)

probabilities = model.predict_proba(samples)

failure_index = list(model.classes_).index(1)

print("\nCURRENT MODEL PREDICTIONS\n")

for i, row in samples.iterrows():
    probability = probabilities[i][failure_index] * 100

    print(
        f"Temperature: {row['temperature']}°C | "
        f"Health: {row['health_score']}% | "
        f"Failure Probability: {probability:.2f}%"
    )