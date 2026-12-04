import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { loginSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/auth/admin-login", { email, password });
      loginSession(data.token, data.user);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Admin authentication failed.");
    }
  }

  return (
    <div className="auth-card">
      <h1>Admin Login</h1>
      <p>Restricted access for kitchen &amp; inventory management.</p>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="adminEmail">Admin Email</label>
          <input
            id="adminEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="adminPass">Password</label>
          <input
            id="adminPass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-olive">
          Sign In as Admin
        </button>
      </form>
      <p style={{ marginTop: "1rem" }}>
        <Link to="/login">&larr; Customer Login</Link>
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
        <strong>Demo Admin:</strong> <code>admin@pizzacraft.local</code> / <code>AdminStrongPass123!</code>
        <button
          type="button"
          className="btn btn-outline"
          style={{ marginTop: "0.5rem", width: "100%", padding: "0.45rem" }}
          onClick={() => {
            setEmail("admin@pizzacraft.local");
            setPassword("AdminStrongPass123!");
          }}
        >
          Fill Demo Admin
        </button>
      </div>
    </div>
  );
}
