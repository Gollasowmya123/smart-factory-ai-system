
def predict_failure(machine):

    temperature = float(machine["temperature"])
    health_score = float(machine["health_score"])

    if temperature > 80 or health_score <= 40:

        risk_level = "Critical"
        recommendation = "Immediate inspection required"

    elif temperature > 60 or health_score <= 75:

        risk_level = "Warning"
        recommendation = "Schedule machine maintenance"

    else:

        risk_level = "Normal"
        recommendation = "Machine operating normally"

    return {
        "machine_name": machine["machine_name"],
        "risk_level": risk_level,
        "temperature": temperature,
        "health_score": health_score,
        "recommendation": recommendation,
        "message": f"Machine failure risk: {risk_level}"
    }
