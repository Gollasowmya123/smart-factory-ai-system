import os
import psycopg2


def get_connection():
    password = os.getenv("DB_PASSWORD")

    if not password:
        print("Database connection failed: DB_PASSWORD is not set.")
        return None

    try:
        conn = psycopg2.connect(
            host="127.0.0.1",
            database="smart_factory",
            user="postgres",
            password=password,
            port=5432
        )

        print("Database connected successfully!")
        return conn

    except Exception as e:
        print("Database connection failed:", e)
        return None
      
        print("Database connected successfully!")
        return conn

    except psycopg2.Error as e:
        print("Database connection failed:", e)
        return None

        print("Database connected successfully!")
        return conn

    except Exception as e:
        print("Database connection failed:", e)
        return None


# GET ALL MACHINES
def get_machines():
    conn = get_connection()

    if conn is None:
        return []

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT machine_id, machine_name, machine_type,
                   status, temperature, health_score
            FROM machines
            ORDER BY machine_id;
        """)

        machines = cursor.fetchall()

        print("\nSMART FACTORY MACHINES")

        for machine in machines:
            print(machine)

        print("\nTotal Machines:", len(machines))

        return machines

    except Exception as e:
        print("Error fetching machines:", e)
        return []

    finally:
        conn.close()


# SAVE TEMPERATURE HISTORY
def save_temperature_history():
    conn = get_connection()

    if conn is None:
        return 0

    try:
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO temperature_history
                (machine_id, temperature, recorded_at)
            SELECT machine_id, temperature, CURRENT_TIMESTAMP
            FROM machines
            RETURNING reading_id;
        """)

        saved_count = len(cursor.fetchall())
        conn.commit()

        print("Temperature readings saved:", saved_count)
        return saved_count

    except Exception as e:
        conn.rollback()
        print("Temperature saving failed:", e)
        return 0

    finally:
        conn.close()


# GET TEMPERATURE HISTORY
def get_temperature_history():
    conn = get_connection()

    if conn is None:
        return []

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT reading_id, machine_id,
                   temperature, recorded_at
            FROM temperature_history
            ORDER BY recorded_at DESC, reading_id DESC;
        """)

        readings = cursor.fetchall()

        print("\nTEMPERATURE HISTORY")

        for reading in readings:
            print(reading)

        print("\nTotal Readings:", len(readings))

        return readings

    except Exception as e:
        print("Error fetching temperature history:", e)
        return []

    finally:
        conn.close()


if __name__ == "__main__":
    get_machines()