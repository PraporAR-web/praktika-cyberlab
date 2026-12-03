"""PRAKTIKA: в строке SQL добавь фильтр по сервису, чтобы отчёты отличались."""
import sqlite3

QUERY = """
SELECT COUNT(*) FROM events
WHERE code >= 500 AND code < 600
"""


def main():
    checks = [("api", 2), ("web", 1), ("backup", 0)]
    with sqlite3.connect(":memory:") as db:
        db.execute("CREATE TABLE events (service TEXT, code INTEGER)")
        db.executemany("INSERT INTO events VALUES (?, ?)", [
            ("api", 499), ("api", 500), ("api", 599), ("api", 600), ("web", 503),
        ])
        success = True
        for service, expected in checks:
            actual = db.execute(QUERY, {"service": service}).fetchone()[0]
            print(f"{service}: получилось {actual}, ожидается {expected}")
            success = success and actual == expected
    print("Все 3 проверки пройдены." if success else "Есть ошибки. Смотри строки выше.")
    return 0 if success else 1


if __name__ == "__main__":
    raise SystemExit(main())
