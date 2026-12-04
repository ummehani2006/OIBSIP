import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState("Verifying your email...");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    api
      .get(`/auth/verify-email/${token}`)
      .then(({ data }) => {
        setStatus(data.message);
        setIsError(false);
      })
      .catch((err) => {
        setStatus(err.response?.data?.message || "Verification failed.");
        setIsError(true);
      });
  }, [token]);

  return (
    <div className="auth-card">
      <h1>Email Verification</h1>
      <div className={`alert ${isError ? "alert-error" : "alert-success"}`}>{status}</div>
      <Link to="/login" className="btn btn-primary">
        Go to Login
      </Link>
    </div>
  );
}
