"""Flask session-based Login & Registration Authentication System."""

from functools import wraps
import os
import re
import sqlite3
from pathlib import Path
from flask import (
    Flask,
    flash,
    g,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "auth.db"


def create_app(test_config=None):
    """Application factory for creating and configuring the Flask app."""
    app = Flask(__name__)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("FLASK_SECRET_KEY", "oibsip-dev-secret-change-in-prod"),
        DATABASE=str(DEFAULT_DB_PATH),
    )

    if test_config is not None:
        app.config.update(test_config)

    def get_db():
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DATABASE"])
            g.db.row_factory = sqlite3.Row
        return g.db

    @app.teardown_appcontext
    def close_db(exception=None):
        db = g.pop("db", None)
        if db is not None:
            db.close()

    def init_db():
        db = get_db()
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                identifier TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        db.commit()

    with app.app_context():
        init_db()

    def login_required(view):
        @wraps(view)
        def wrapped_view(**kwargs):
            if "user_id" not in session:
                flash("Please log in to access the protected dashboard.", "error")
                return redirect(url_for("login"))
            return view(**kwargs)

        return wrapped_view

    def validate_password(password: str):
        if len(password) < 8:
            return "Password must be at least 8 characters long."
        if not re.search(r"\d", password):
            return "Password must contain at least 1 number."
        return None

    @app.route("/")
    def index():
        if "user_id" in session:
            return redirect(url_for("dashboard"))
        return redirect(url_for("login"))

    @app.route("/register", methods=["GET", "POST"])
    def register():
        if "user_id" in session:
            return redirect(url_for("dashboard"))

        if request.method == "POST":
            identifier = request.form.get("identifier", "").strip().lower()
            password = request.form.get("password", "")

            if not identifier or not password:
                flash("Username/email and password are required.", "error")
                return render_template("register.html", identifier=identifier), 400

            password_error = validate_password(password)
            if password_error:
                flash(password_error, "error")
                return render_template("register.html", identifier=identifier), 400

            db = get_db()
            existing = db.execute(
                "SELECT id FROM users WHERE identifier = ?", (identifier,)
            ).fetchone()
            if existing is not None:
                flash("An account with this username/email already exists.", "error")
                return render_template("register.html", identifier=identifier), 409

            password_hash = generate_password_hash(password)
            db.execute(
                "INSERT INTO users (identifier, password_hash) VALUES (?, ?)",
                (identifier, password_hash),
            )
            db.commit()

            flash("Registration successful! Please log in with your credentials.", "success")
            return redirect(url_for("login"))

        return render_template("register.html", identifier="")

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if "user_id" in session:
            return redirect(url_for("dashboard"))

        if request.method == "POST":
            identifier = request.form.get("identifier", "").strip().lower()
            password = request.form.get("password", "")

            if not identifier or not password:
                flash("Please fill in both username/email and password.", "error")
                return render_template("login.html", identifier=identifier), 400

            db = get_db()
            user = db.execute(
                "SELECT id, identifier, password_hash FROM users WHERE identifier = ?",
                (identifier,),
            ).fetchone()

            if user is None or not check_password_hash(user["password_hash"], password):
                # Intentionally generic error so we never reveal which field was wrong
                flash("Invalid username/email or password.", "error")
                return render_template("login.html", identifier=identifier), 401

            session.clear()
            session["user_id"] = user["id"]
            session["user_identifier"] = user["identifier"]
            return redirect(url_for("dashboard"))

        return render_template("login.html", identifier="")

    @app.route("/dashboard")
    @login_required
    def dashboard():
        db = get_db()
        user = db.execute(
            "SELECT id, identifier, created_at FROM users WHERE id = ?",
            (session["user_id"],),
        ).fetchone()
        if user is None:
            session.clear()
            return redirect(url_for("login"))
        return render_template("dashboard.html", user=user)

    @app.route("/logout", methods=["POST"])
    def logout():
        session.clear()
        flash("You have been logged out securely.", "success")
        return redirect(url_for("login"))

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(debug=True, port=port)
