"""Automated tests for the Flask Login Authentication System."""

import sqlite3
import tempfile
import unittest
from pathlib import Path

from app import create_app


class AuthFlowTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp_dir.name) / "test_auth.db"
        self.app = create_app(
            {
                "TESTING": True,
                "DATABASE": str(self.db_path),
                "SECRET_KEY": "test-secret",
            }
        )
        self.client = self.app.test_client()

    def tearDown(self):
        self.tmp_dir.cleanup()

    def test_protected_dashboard_redirects_without_session(self):
        res = self.client.get("/dashboard", follow_redirects=False)
        self.assertEqual(res.status_code, 302)
        self.assertIn("/login", res.headers["Location"])

    def test_password_validation_and_duplicate_user(self):
        # Too short
        res_short = self.client.post(
            "/register",
            data={"identifier": "ummehani", "password": "abc1"},
        )
        self.assertEqual(res_short.status_code, 400)

        # Missing number
        res_no_num = self.client.post(
            "/register",
            data={"identifier": "ummehani", "password": "onlyletters"},
        )
        self.assertEqual(res_no_num.status_code, 400)

        # Valid registration
        res_ok = self.client.post(
            "/register",
            data={"identifier": "ummehani", "password": "SecurePass1"},
            follow_redirects=False,
        )
        self.assertEqual(res_ok.status_code, 302)
        self.assertIn("/login", res_ok.headers["Location"])

        # Duplicate registration rejected
        res_dup = self.client.post(
            "/register",
            data={"identifier": "ummehani", "password": "SecurePass1"},
        )
        self.assertEqual(res_dup.status_code, 409)

        # Verify password is not stored in plain text
        conn = sqlite3.connect(self.db_path)
        row = conn.execute(
            "SELECT password_hash FROM users WHERE identifier = ?", ("ummehani",)
        ).fetchone()
        conn.close()
        self.assertIsNotNone(row)
        self.assertNotEqual(row[0], "SecurePass1")

    def test_login_dashboard_and_logout(self):
        self.client.post(
            "/register",
            data={"identifier": "hani@example.com", "password": "Password9"},
        )

        # Wrong password returns generic error
        bad_login = self.client.post(
            "/login",
            data={"identifier": "hani@example.com", "password": "WrongPassword9"},
        )
        self.assertEqual(bad_login.status_code, 401)
        self.assertIn(b"Invalid username/email or password.", bad_login.data)

        # Successful login redirects to protected dashboard
        good_login = self.client.post(
            "/login",
            data={"identifier": "hani@example.com", "password": "Password9"},
            follow_redirects=True,
        )
        self.assertEqual(good_login.status_code, 200)
        self.assertIn(b"Welcome, hani@example.com", good_login.data)

        # Logout clears session and blocks subsequent direct dashboard access
        logout_res = self.client.post("/logout", follow_redirects=False)
        self.assertEqual(logout_res.status_code, 302)
        self.assertIn("/login", logout_res.headers["Location"])

        after_logout = self.client.get("/dashboard", follow_redirects=False)
        self.assertEqual(after_logout.status_code, 302)


if __name__ == "__main__":
    unittest.main()
