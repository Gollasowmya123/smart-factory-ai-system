
from pathlib import Path

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)


# ==========================================
# 1. MODEL CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "failure_model.pkl"


# ==========================================
# 2. GENERATE DEMONSTRATION DATASET
# ==========================================

data = []

for temperature in range(0, 201):

    for health_score in range(0, 101):

        failure = int(
            temperature >= 85 or health_score <= 50
        )

        data.append({
            "temperature": temperature,
            "health_score": health_score,
            "failure": failure
        })


df = pd.DataFrame(data)

print("\nDATASET INFORMATION")
print("-------------------")

print("Total records:", len(df))
print("Normal records:", (df["failure"] == 0).sum())
print("Failure records:", (df["failure"] == 1).sum())


# ==========================================
# 3. INPUT AND OUTPUT FEATURES
# ==========================================

X = df[[
    "temperature",
    "health_score"
]]

y = df["failure"]


# ==========================================
# 4. TRAIN TEST SPLIT
# ==========================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("\nDATA SPLIT")
print("----------")

print("Training records:", len(X_train))
print("Testing records:", len(X_test))


# ==========================================
# 5. CREATE RANDOM FOREST MODEL
# ==========================================

model = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    min_samples_split=4,
    min_samples_leaf=2,
    random_state=42,
    class_weight="balanced",
    n_jobs=-1
)


# ==========================================
# 6. TRAIN MODEL
# ==========================================

print("\nTraining Random Forest Model...")

model.fit(X_train, y_train)

print("Model training completed!")


# ==========================================
# 7. MODEL EVALUATION
# ==========================================

predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)

precision = precision_score(
    y_test,
    predictions,
    zero_division=0
)

recall = recall_score(
    y_test,
    predictions,
    zero_division=0
)

f1 = f1_score(
    y_test,
    predictions,
    zero_division=0
)

print("\nMODEL PERFORMANCE")
print("------------------")

print(f"Accuracy  : {accuracy * 100:.2f}%")
print(f"Precision : {precision * 100:.2f}%")
print(f"Recall    : {recall * 100:.2f}%")
print(f"F1 Score  : {f1 * 100:.2f}%")


# ==========================================
# 8. CLASSIFICATION REPORT
# ==========================================

print("\nCLASSIFICATION REPORT")
print("---------------------")

print(
    classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Normal", "Failure"],
        zero_division=0
    )
)


# ==========================================
# 9. CONFUSION MATRIX
# ==========================================

print("\nCONFUSION MATRIX")
print("----------------")

cm = confusion_matrix(
    y_test,
    predictions,
    labels=[0, 1]
)

print(cm)

print("\nTN:", cm[0][0])
print("FP:", cm[0][1])
print("FN:", cm[1][0])
print("TP:", cm[1][1])


# ==========================================
# 10. FEATURE IMPORTANCE
# ==========================================

print("\nFEATURE IMPORTANCE")
print("-------------------")

for feature, importance in zip(
    X.columns,
    model.feature_importances_
):

    print(f"{feature}: {importance:.4f}")


# ==========================================
# 11. TEST FOUR MACHINES
# ==========================================

test_machines = pd.DataFrame(
    [
        [45, 95],
        [60, 85],
        [85, 55],
        [90, 40]
    ],
    columns=[
        "temperature",
        "health_score"
    ]
)

probabilities = model.predict_proba(test_machines)

failure_index = list(model.classes_).index(1)

print("\nMACHINE FAILURE PREDICTIONS")
print("---------------------------")

for i, probability in enumerate(probabilities):

    failure_probability = (
        probability[failure_index] * 100
    )

    if failure_probability >= 70:
        risk = "High Risk"
        recommendation = "Schedule machine inspection"

    elif failure_probability >= 30:
        risk = "Medium Risk"
        recommendation = "Schedule preventive maintenance"

    else:
        risk = "Low Risk"
        recommendation = "Continue regular monitoring"

    print(f"\nMachine {chr(65 + i)}")

    print(
        f"Temperature: "
        f"{test_machines.iloc[i]['temperature']} °C"
    )

    print(
        f"Health Score: "
        f"{test_machines.iloc[i]['health_score']}%"
    )

    print(
        f"Failure Probability: "
        f"{failure_probability:.2f}%"
    )

    print(f"Risk Level: {risk}")
    print(f"Recommendation: {recommendation}")


# ==========================================
# 12. SAVE TRAINED MODEL
# ==========================================

joblib.dump(model, MODEL_PATH)

print("\nMODEL SAVING")
print("------------")

print("Model saved successfully!")
print("Saved location:", MODEL_PATH)


# ==========================================
# 13. FINAL STATUS
# ==========================================

print("\n===================================")
print(" SMART FACTORY AI MODEL COMPLETED")
print("===================================")

print("Algorithm: Random Forest Classifier")
print("Training: Successful")
print("Evaluation: Successful")
print("Predictions: Successful")
print("Model File: failure_model.pkl")

print("\nReady for model integration testing.")
