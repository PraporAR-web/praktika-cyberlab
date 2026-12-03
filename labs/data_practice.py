"""PRAKTIKA: worked Python and SQLite examples on synthetic data only."""
import sqlite3
import unittest


def is_success(status):
    return type(status) is int and 200 <= status < 300


def count_server_errors(connection, service):
    return connection.execute(
        "SELECT COUNT(*) FROM events WHERE service = ? AND code >= ? AND code < ?",
        (service, 500, 600),
    ).fetchone()[0]


class PracticeTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("CREATE TABLE events (service TEXT NOT NULL, code INTEGER NOT NULL)")
        self.db.executemany("INSERT INTO events VALUES (?, ?)", [
            ("api", 499), ("api", 500), ("api", 599), ("api", 600), ("web", 503),
        ])

    def test_status_boundaries(self):
        for code, expected in [(199, False), (200, True), (299, True), (300, False), ("200", False)]:
            with self.subTest(code=code):
                self.assertEqual(is_success(code), expected)

    def test_report_filters_service_and_range(self):
        self.assertEqual(count_server_errors(self.db, "api"), 2)
        self.assertEqual(count_server_errors(self.db, "web"), 1)

    def test_no_matching_events(self):
        self.assertEqual(count_server_errors(self.db, "backup"), 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
