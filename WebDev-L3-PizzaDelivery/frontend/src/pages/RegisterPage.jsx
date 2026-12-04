import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", { name, email, password });
      setSuccess(data.message);
      if (data.verificationTokenPreview) {
        setVerifyToken(data.verificationTokenPreview);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>Create Account</h1>
      <p>Register and verify your email address to start ordering.</p>
      {error && <div className="alert alert-error">{error}</div>}
      {success && (
        <div className="alert alert-success">
          {success}
          {verifyToken && (
            <div style={{ marginTop: "0.5rem" }}>
              Dev link:{" "}
              <Link to={`/verify-email/${verifyToken}`}>Verify Email Now</Link>
            </div>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="regName">Full Name</label>
          <input
            id="regName"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="regEmail">Email</label>
          <input
            id="regEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="regPassword">Password (min 8 chars, 1 number)</label>
          <input
            id="regPassword"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Creating..." : "Register"}
        </button>
      </form>
      <p style={{ marginTop: "1rem" }}>
        Already verified? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
