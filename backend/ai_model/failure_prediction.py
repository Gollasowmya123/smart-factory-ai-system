def predict_failure(machine):

    temperature = float(machine.get("temperature", 0))
    health_score = float(machine.get("health_score", 100))

    machine_name = machine.get("machine_name", "Unknown Machine")

    if temperature >= 100 or health_score <= 30:
        risk_level = "Critical"
        recommendation = "Immediate inspection required"

    elif temperature >= 80 or health_score <= 60:
        risk_level = "High"
        recommendation = "Schedule maintenance soon"

    elif temperature >= 60 or health_score <= 80:
        risk_level = "Medium"
        recommendation = "Monitor machine condition"

    else:
        risk_level = "Low"
        recommendation = "Machine operating normally"

    return {
        "machine_name": machine_name,
        "risk_level": risk_level,
        "temperature": temperature,
        "health_score": health_score,
        "recommendation": recommendation,
        "message": f"Machine failure risk: {risk_level}"
    }
