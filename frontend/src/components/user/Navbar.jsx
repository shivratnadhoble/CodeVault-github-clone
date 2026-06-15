import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../authContext";
import "./navbar.css";

// ApnaGit self-hosted brand icon — no external URLs, no third-party branding
const ApnaGitNavLogo = () => (
    <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="nav-logo"
        aria-label="ApnaGit Logo"
    >
        <circle cx="16" cy="16" r="15" stroke="#58a6ff" strokeWidth="2" />
        <rect x="9" y="9" width="3" height="14" rx="1" fill="#58a6ff" />
        <rect x="20" y="9" width="3" height="14" rx="1" fill="#58a6ff" />
        <rect x="12" y="14" width="8" height="2.5" rx="1" fill="#58a6ff" />
        <circle cx="10.5" cy="9" r="2" fill="#7ee787" />
        <circle cx="21.5" cy="9" r="2" fill="#7ee787" />
        <circle cx="10.5" cy="23" r="2" fill="#7ee787" />
        <circle cx="21.5" cy="23" r="2" fill="#7ee787" />
    </svg>
);

const Navbar = () => {
    const { setCurrentUser } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");
        setCurrentUser(null);
        navigate("/auth");
    };

    return (
        <nav className="navbar" role="navigation" aria-label="Main navigation">
            <div className="navbar-left">
                <Link to="/" className="logo-link" aria-label="ApnaGit Home">
                    <ApnaGitNavLogo />
                    <h3 className="nav-brand">ApnaGit</h3>
                </Link>
                <div className="nav-search">
                    <input
                        type="search"
                        placeholder="Search repositories..."
                        className="search-input"
                        aria-label="Search repositories"
                    />
                </div>
                <div className="nav-links">
                    <Link to="/pulls"><p>Pull requests</p></Link>
                    <Link to="/issues"><p>Issues</p></Link>
                    <Link to="/codespaces"><p>Codespaces</p></Link>
                    <Link to="/marketplace"><p>Marketplace</p></Link>
                    <Link to="/explore"><p>Explore</p></Link>
                </div>
            </div>
            <div className="navbar-right">
                <Link to="/create" className="nav-icon-link" aria-label="Create new repository">
                    <svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16" fill="currentColor">
                        <path d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z"></path>
                    </svg>
                </Link>
                <div className="profile-menu">
                    <Link to="/profile" className="profile-link" aria-label="View profile">
                        <div className="nav-profile-image"></div>
                    </Link>
                    <button onClick={handleLogout} className="logout-btn" id="navbar-logout-btn">Logout</button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;