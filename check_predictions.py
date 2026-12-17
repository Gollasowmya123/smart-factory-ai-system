
import sqlite3

conn = sqlite3.connect("backend/smart_factory.db")

query = """
SELECT
    id,
    machine_name,
    temperature,
    health_score,
    prediction,
    failure_probability
FROM predictions
WHERE
    (failure_probability = 0 AND prediction = 'High Risk')
    OR
    (failure_probability >= 70 AND prediction != 'High Risk')
    OR
    (failure_probability < 30
     AND prediction NOT IN ('Low Risk', 'No Failure'))
ORDER BY id;
"""

rows = conn.execute(query).fetchall()

print("\nINCONSISTENT PREDICTION RECORDS\n")

if rows:
    for row in rows:
        print(row)
else:
    print("No matching inconsistent records found.")

conn.close()
