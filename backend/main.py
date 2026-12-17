
# ==========================================
# GET RECOVERY HISTORY
# ==========================================

@app.get("/recovery")
def get_recovery():

    conn = get_connection()

    try:
        cursor = conn.cursor()

        # Get available recovery table columns
        cursor.execute("PRAGMA table_info(recoveries)")

        columns = {
            row["name"]
            for row in cursor.fetchall()
        }

        # Check recovery notes column
        if "recovery_notes" in columns:
            notes_column = "recovery_notes"
        elif "notes" in columns:
            notes_column = "notes"
        else:
            raise HTTPException(
                status_code=500,
                detail="Recovery notes column not found"
            )

        # Check recovery date column
        if "recovered_at" in columns:
            date_column = "recovered_at"
        elif "created_at" in columns:
            date_column = "created_at"
        else:
            date_column = None

        # Prepare date expression
        date_expression = (
            f"r.{date_column}"
            if date_column
            else "NULL"
        )

        # Prepare machine name expression
        machine_name_expression = (
            "COALESCE(r.machine_name, m.name)"
            if "machine_name" in columns
            else "m.name"
        )

        # Fetch recovery history
        cursor.execute(f"""
            SELECT
                r.id,
                r.machine_id,
                {machine_name_expression} AS machine_name,
                r.{notes_column} AS recovery_notes,
                {date_expression} AS recovered_at

            FROM recoveries r

            LEFT JOIN machines m
                ON r.machine_id = m.id

            ORDER BY r.id DESC
        """)

        recoveries = cursor.fetchall()

        return [
            dict(row)
            for row in recoveries
        ]

    except HTTPException:
        raise

    except Exception as e:
        print("Recovery history error:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to fetch recovery history"
        )

    finally:
        conn.close()
