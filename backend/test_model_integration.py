
from ai_model.failure_prediction import predict_failure

print("\n====================================")
print(" SMART FACTORY MODEL INTEGRATION TEST")
print("====================================")

test_machines = [
    {
        "machine_name": "Normal Machine",
        "temperature": 45,
        "health_score": 95
    },
    {
        "machine_name": "Healthy Machine",
        "temperature": 60,
        "health_score": 85
    },
    {
        "machine_name": "Critical Machine",
        "temperature": 90,
        "health_score": 40
    },
    {
        "machine_name": "High Temperature Machine",
        "temperature": 100,
        "health_score": 60
    }
]

print("\nTEST RESULTS")
print("------------------------------------")

for machine in test_machines:

    try:
        result = predict_failure(machine)

        print("\nMachine:", result["machine_name"])
        print("Temperature:", result["temperature"])
        print("Health Score:", result["health_score"])
        print("Failure Probability:",
              result["failure_probability"], "%")
        print("Risk Level:", result["risk_level"])
        print("Recommendation:", result["recommendation"])

        assert 0 <= result["failure_probability"] <= 100
        assert result["risk_level"] in ["Low", "Medium", "High"]

        print("Test Status: PASSED")

    except Exception as error:
        print("Test Status: FAILED")
        print("Error:", error)

print("\n====================================")
print(" MODEL INTEGRATION TEST COMPLETED")
print("====================================")
