import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetToken, setResetToken] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const { data } = await api.post("/auth/forgot-password", { email });
    setMessage(data.message);
    if (data.resetTokenPreview) {
      setResetToken(data.resetTokenPreview);
    }
  }

  return (
    <div className="auth-card">
      <h1>Forgot Password</h1>
      <p>Enter your account email to receive a reset link.</p>
      {message && (
        <div className="alert alert-success">
          {message}
          {resetToken && (
            <div style={{ marginTop: "0.5rem" }}>
              Dev link: <Link to={`/reset-password/${resetToken}`}>Reset Password Now</Link>
            </div>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="forgotEmail">Email</label>
          <input
            id="forgotEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Send Reset Link
        </button>
      </form>
      <p style={{ marginTop: "1rem" }}>
        <Link to="/login">&larr; Back to Login</Link>
      </p>
    </div>
  );
}
