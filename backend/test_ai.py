from ai_model.failure_prediction import predict_failure

tests = [
    (45, 95, "Low"),
    (60, 85, "Low"),
    (85, 90, "High"),
    (80, 50, "High"),
    (90, 40, "High"),
    (100, 60, "High"),
]

for temperature, health, expected in tests:
    result = predict_failure({
        "machine_name": "Test Machine",
        "temperature": temperature,
        "health_score": health
    })

    actual = result["risk_level"]
    status = "PASS" if actual == expected else "FAIL"

    print(
        f"Temperature: {temperature} | "
        f"Health: {health} | "
        f"Risk: {actual} | "
        f"{status}"
    )