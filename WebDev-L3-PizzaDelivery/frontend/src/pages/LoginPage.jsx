import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { loginSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      loginSession(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>Customer Login</h1>
      <p>Sign in to order pizzas and track live kitchen updates.</p>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="loginEmail">Email</label>
          <input
            id="loginEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="loginPassword">Password</label>
          <input
            id="loginPassword"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>
      <p style={{ marginTop: "1rem" }}>
        <Link to="/forgot-password">Forgot password?</Link> ·{" "}
        <Link to="/register">Create account</Link>
      </p>
      <p>
        <Link to="/admin/login">Administrator Portal &rarr;</Link>
      </p>
      <div
        style={{
          marginTop: "1rem",
          padding: "0.75rem",
          borderRadius: "10px",
          backgroundColor: "#faf7f2",
          border: "1px dashed #e6ddd2",
          fontSize: "0.84rem",
        }}
      >
        <strong>Demo Customer:</strong> <code>user@pizzacraft.local</code> / <code>UserPass123!</code>
        <button
          type="button"
          className="btn btn-outline"
          style={{ marginTop: "0.5rem", width: "100%", padding: "0.45rem" }}
          onClick={() => {
            setEmail("user@pizzacraft.local");
            setPassword("UserPass123!");
          }}
        >
          Fill Demo Customer
        </button>
      </div>
    </div>
  );
}
