import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useTheme } from "../../context/useTheme";
import brandLogo from "../../assets/brand-logo.svg";
import "./navbar.css";

const Navbar = () => {
  const { logout } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const navigate = useNavigate();
  const [navSearch, setNavSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const username = localStorage.getItem("username") || "";
  const avatarInitial = username ? username[0].toUpperCase() : "U";

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/auth");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = navSearch.trim();
    setMenuOpen(false);
    navigate(query ? `/explore?q=${encodeURIComponent(query)}` : "/explore");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-top-row">
          <div className="navbar-brand-group">
            <button
              type="button"
              className="nav-menu-toggle"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? "✕" : "☰"}
            </button>

            <Link to="/" className="logo-link" onClick={closeMenu}>
              <img src={brandLogo} alt="CodeVault Logo" className="nav-logo" />
              <h3 className="nav-brand">CodeVault</h3>
            </Link>
          </div>

          <div className="navbar-desktop-nav">
            <form onSubmit={handleSearchSubmit} className="nav-search">
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search repositories..."
                className="search-input"
                aria-label="Search repositories"
              />
            </form>
            <nav className="nav-links" aria-label="Primary">
              <Link to="/pulls">Pull requests</Link>
              <Link to="/issues">Issues</Link>
              <Link to="/codespaces">Codespaces</Link>
              <Link to="/marketplace">Marketplace</Link>
              <Link to="/explore">Explore</Link>
            </nav>
          </div>

          <div className="navbar-right">
            <select
              aria-label="Color theme"
              title="Switch color theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="nav-theme-select"
            >
              {themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <Link to="/create" className="nav-icon-link" title="Create repository" aria-label="Create repository" onClick={closeMenu}>
              <svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16" fill="currentColor">
                <path d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z"></path>
              </svg>
            </Link>
            <div className="profile-menu">
              <Link to="/profile" className="profile-link" title={username || "Profile"} onClick={closeMenu}>
                <div className="nav-profile-image">{avatarInitial}</div>
              </Link>
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="navbar-mobile-drawer">
            <form onSubmit={handleSearchSubmit} className="nav-search nav-search--mobile">
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search repositories..."
                className="search-input search-input--mobile"
                aria-label="Search repositories"
              />
            </form>
            <div className="nav-theme-mobile-row">
              <label htmlFor="mobile-theme-select" className="cv-subtitle">Theme</label>
              <select
                id="mobile-theme-select"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="nav-theme-select nav-theme-select--mobile"
              >
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <nav className="nav-links nav-links--mobile" aria-label="Mobile navigation">
              <Link to="/" onClick={closeMenu}>Dashboard</Link>
              <Link to="/repo" onClick={closeMenu}>Repositories</Link>
              <Link to="/pulls" onClick={closeMenu}>Pull requests</Link>
              <Link to="/issues" onClick={closeMenu}>Issues</Link>
              <Link to="/codespaces" onClick={closeMenu}>Codespaces</Link>
              <Link to="/marketplace" onClick={closeMenu}>Marketplace</Link>
              <Link to="/explore" onClick={closeMenu}>Explore</Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
