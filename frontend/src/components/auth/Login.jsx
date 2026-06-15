import React, { useState } from "react";
import { useAuth } from "../../authContext";
import { useNavigate } from "react-router-dom";
import "./auth.css";
import axios from "axios";
import API_URL from "../../api";

// ApnaGit brand SVG icon (self-hosted, no third-party branding)
const ApnaGitIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="logo-login"
    aria-label="ApnaGit Logo"
  >
    <circle cx="12" cy="12" r="11" stroke="#58a6ff" strokeWidth="2" />
    <path
      d="M8 8h2v8H8zM14 8h2v8h-2zM10 11.5h4"
      stroke="#58a6ff"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="8" cy="8" r="1.5" fill="#58a6ff" />
    <circle cx="16" cy="8" r="1.5" fill="#58a6ff" />
    <circle cx="8" cy="16" r="1.5" fill="#58a6ff" />
    <circle cx="16" cy="16" r="1.5" fill="#58a6ff" />
  </svg>
);

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { setCurrentUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/login`, { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.userId);
      setCurrentUser(res.data.userId);
      navigate("/");
    } catch (error) {
      console.error("Login failed:", error);
      setError(error.response?.data?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-logo-container">
        <ApnaGitIcon />
        <span className="app-brand-name">ApnaGit</span>
      </div>
      <div className="login-box-wrapper">
        <div className="login-box">
          <h1 className="login-heading">Sign in to ApnaGit</h1>
          <form onSubmit={handleSubmit} id="login-form">
            <div className="form-group">
              <label className="label" htmlFor="login-email">Email or Username</label>
              <input
                id="login-email"
                type="text"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email or username"
                autoComplete="username"
                required
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>
            {error && <div className="error-message" role="alert">{error}</div>}
            <button type="submit" id="login-submit-btn" className="submit-btn" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
        <div className="pass-box">
          <p>
            New to ApnaGit?{" "}
            <span className="signup" onClick={() => navigate("/signup")} role="link" tabIndex={0}>
              Create an account
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;