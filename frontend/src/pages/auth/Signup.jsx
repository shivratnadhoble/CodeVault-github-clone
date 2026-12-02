import React, { useState } from "react";
import { useAuth } from "../../context/useAuth";
import { useTheme } from "../../context/useTheme";
import { useNavigate } from "react-router-dom";
import brandLogo from "../../assets/brand-logo.svg";
import "./auth.css";
import { api } from "../../services/api";

const Signup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { setCurrentUser } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      setLoading(true);
      const res = await api.post("/signup", { username: name, email, password });
      localStorage.setItem("token", res.data.token);
      if (res.data.refreshToken) {
        localStorage.setItem("refreshToken", res.data.refreshToken);
      }
      if (res.data.userId) {
        localStorage.setItem("userId", res.data.userId);
        if (res.data.username) {
          localStorage.setItem("username", res.data.username);
        }
        setCurrentUser(res.data.userId);
        navigate("/");
      } else {
        navigate("/auth");
      }
    } catch (err) {
      console.error("Signup failed:", err);
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="auth-theme-bar">
        <select
          aria-label="Color theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          className="auth-theme-select"
        >
          {themes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="login-logo-container">
        <img src={brandLogo} alt="CodeVault" className="logo-login" />
      </div>
      <div className="login-box-wrapper">
        <div className="login-box">
          <h2>Sign up</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="label">Username</label>
              <input
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="3-20 chars (letters, numbers, _)"
                required
              />
            </div>
            <div className="form-group">
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            <div className="form-group">
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                required
              />
            </div>
            {error && <div className="error-message">{error}</div>}
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Signing up..." : "Sign up"}
            </button>
          </form>
        </div>
        <div className="pass-box">
          <p>
            Already have an account?{" "}
            <span className="signup" onClick={() => navigate("/auth")}>
              Sign in
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
