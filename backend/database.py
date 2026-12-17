
import psycopg2

def get_connection():
    try:
        conn = psycopg2.connect(
            host="127.0.0.1",
            database="smart_factory",
            user="postgres",
            password="sowmya2425",
            port=5432
        )

        print("Database connected successfully!")
        return conn

    except Exception as e:
        print("Database connection failed:", e)
        return None


def get_machines():
    conn = get_connection()

    if conn:
        try:
            cursor = conn.cursor()

            cursor.execute("""
                SELECT machine_id, machine_name, machine_type,
                       status, temperature, health_score
                FROM machines;
            """)

            machines = cursor.fetchall()

            print("\nSMART FACTORY MACHINES")

            for machine in machines:
                print(machine)

            print("\nTotal Machines:", len(machines))

            cursor.close()

        finally:
            conn.close()


if __name__ == "__main__":
    get_machines()
