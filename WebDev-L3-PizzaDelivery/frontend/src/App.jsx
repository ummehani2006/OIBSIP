import React from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import UserDashboard from "./pages/UserDashboard";
import CustomPizzaBuilder from "./pages/CustomPizzaBuilder";
import OrderSummaryPage from "./pages/OrderSummaryPage";
import AdminDashboard from "./pages/AdminDashboard";

function ProtectedRoute({ role, children }) {
  const { user, token } = useAuth();
  if (!token || !user) {
    return <Navigate to={role === "admin" ? "/admin/login" : "/login"} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === "admin" ? "/admin/dashboard" : "/dashboard"} replace />;
  }
  return children;
}

export default function App() {
  const { user, logoutSession } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"} className="brand-link">
            Pizza<span>Craft</span>
          </Link>

          <nav className="nav-actions">
            {user ? (
              <>
                {user.role === "user" && (
                  <>
                    <Link to="/dashboard">Menu &amp; Orders</Link>
                    <Link to="/builder">Custom Builder</Link>
                    <Link to="/order-summary">Checkout</Link>
                  </>
                )}
                {user.role === "admin" && <Link to="/admin/dashboard">Admin Panel</Link>}
                <button type="button" className="btn btn-outline" onClick={logoutSession}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Customer Login</Link>
                <Link to="/register">Register</Link>
                <Link to="/admin/login">Admin Login</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute role="user">
              <UserDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/builder"
          element={
            <ProtectedRoute role="user">
              <CustomPizzaBuilder />
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-summary"
          element={
            <ProtectedRoute role="user">
              <OrderSummaryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}
