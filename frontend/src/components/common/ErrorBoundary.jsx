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
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#0c1116", color: "#f0f6fc", padding: "24px" }}>
          <div style={{ maxWidth: "480px", width: "100%", backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: "8px", padding: "28px", textAlign: "center" }}>
            <h2 style={{ marginTop: 0, color: "#f85149" }}>Something went wrong</h2>
            <p style={{ color: "#8b949e", fontSize: "14px" }}>{this.state.errorMessage}</p>
            <button
              onClick={() => window.location.assign("/")}
              style={{ marginTop: "12px", backgroundColor: "#238636", color: "#ffffff", padding: "8px 16px", borderRadius: "6px", border: "none", fontWeight: "600" }}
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
