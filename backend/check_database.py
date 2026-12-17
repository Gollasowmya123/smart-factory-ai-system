
import sqlite3

conn = sqlite3.connect("smart_factory.db")
cursor = conn.cursor()

print("\nRECOVERIES TABLE STRUCTURE")
print("==========================")

cursor.execute("PRAGMA table_info(recoveries)")

for column in cursor.fetchall():
    print(column[1], "-", column[2])

print("\nLATEST RECOVERY RECORDS")
print("=======================")

cursor.execute(
    "SELECT * FROM recoveries ORDER BY id DESC LIMIT 5"
)

for row in cursor.fetchall():
    print(row)

conn.close()
