
from pathlib import Path

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report


# Model folder
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "failure_model.pkl"

# 1. Generate demonstration training data
data = []

for temperature in range(30, 111, 1):
    for health_score in range(20, 101, 2):

        failure = int(
            temperature >= 85 or health_score <= 50
        )

        data.append({
            "temperature": temperature,
            "health_score": health_score,
            "failure": failure
        })

df = pd.DataFrame(data)

# 2. Input and output
X = df[["temperature", "health_score"]]
y = df["failure"]

# 3. Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

# 4. Create Random Forest model
model = RandomForestClassifier(
    n_estimators=200,
    random_state=42,
    class_weight="balanced"
)

# 5. Train model
model.fit(X_train, y_train)

# 6. Evaluate model
predictions = model.predict(X_test)

print("\nMODEL TRAINING COMPLETED")
print("------------------------")

print("Accuracy:", accuracy_score(y_test, predictions))

print("\nClassification Report:")
print(classification_report(y_test, predictions))

# 7. Test four machines
test_machines = pd.DataFrame([
    [45, 95],
    [60, 85],
    [85, 55],
    [90, 40]
], columns=["temperature", "health_score"])

probabilities = model.predict_proba(test_machines)

failure_index = list(model.classes_).index(1)

print("\nMACHINE PREDICTIONS")
print("-------------------")

for i, probability in enumerate(probabilities):

    failure_probability = probability[failure_index] * 100

    risk = (
        "High Risk"
        if failure_probability >= 70
        else "Medium Risk"
        if failure_probability >= 30
        else "Low Risk"
    )

    print(
        f"Machine {chr(65+i)}: "
        f"{failure_probability:.2f}% - {risk}"
    )

# 8. Save trained model
joblib.dump(model, MODEL_PATH)

print("\nModel saved successfully!")
print("Saved at:", MODEL_PATH)
