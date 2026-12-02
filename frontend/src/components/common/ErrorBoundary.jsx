import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("UI ErrorBoundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)", padding: "24px" }}>
          <div style={{ maxWidth: "480px", width: "100%", backgroundColor: "var(--bg-elevated)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-md)", padding: "28px", textAlign: "center" }}>
            <h2 style={{ marginTop: 0, color: "var(--accent-danger)" }}>Something went wrong</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>{this.state.errorMessage}</p>
            <button
              onClick={() => window.location.assign("/")}
              className="cv-btn cv-btn--primary"
              style={{ marginTop: "12px" }}
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
