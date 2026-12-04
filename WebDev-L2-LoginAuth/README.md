# Web Development & Designing — Level 2, Task 4: Login Authentication System

A full-stack session-based authentication system built with **Python Flask**, **SQLite**, **Werkzeug password hashing**, and **HTML5/CSS3/Vanilla JS** (Approach C).

## Features Implemented
- **Registration (`/register`)**: Username/email + password form with client- and server-side validation (minimum 8 characters, at least 1 digit, no empty submissions) and duplicate-account protection.
- **Secure Password Storage**: Passwords are salted and hashed with `werkzeug.security.generate_password_hash` before saving to SQLite.
- **Login (`/login`)**: Validates credentials via `check_password_hash` and displays a generic error message on invalid credentials without revealing which field was wrong.
- **Protected Dashboard (`/dashboard`)**: Guarded by `@login_required`; unauthenticated requests redirect to `/login`.
- **Logout (`POST /logout`)**: Clears the Flask session cookie and redirects to `/login`.

## How to Run
```bash
cd WebDev-L2-LoginAuth
pip install -r requirements.txt
python app.py
```
Then open `http://127.0.0.1:5001` in your browser.

## Run Tests
```bash
python -m unittest discover -s tests
```

## Author
**Umm-e-hani** · [GitHub](https://github.com/ummehani2006)
