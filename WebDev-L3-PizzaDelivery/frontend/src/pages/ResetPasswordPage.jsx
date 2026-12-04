import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Password reset failed.");
    }
  }

  return (
    <div className="auth-card">
      <h1>Reset Password</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {message && (
        <div className="alert alert-success">
          {message} <Link to="/login">Login</Link>
        </div>
      )}
      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="newPass">New Password (min 8 chars, 1 number)</label>
          <input
            id="newPass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Update Password
        </button>
      </form>
    </div>
  );
}
