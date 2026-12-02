import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";

const Repo = () => {
    const [repositories, setRepositories] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRepositories = async () => {
            setLoading(true);
            try {
                const userId = localStorage.getItem("userId");
                if (!userId) {
                    setRepositories([]);
                    return;
                }
                const response = await api.get(`/repo/user/${userId}`);
                setRepositories(response.data.repositories || []);
            } catch (err) {
                console.error("Error while fetching repositories:", err);
                setRepositories([]);
            } finally {
                setLoading(false);
            }
        };

        fetchRepositories();
    }, []);

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-page-header">
                        <h2 className="cv-page-title">Repositories</h2>
                        <Link to="/create" className="cv-btn cv-btn--primary">
                            New repository
                        </Link>
                    </div>

                    {loading ? (
                        <p className="cv-subtitle">Loading repositories...</p>
                    ) : repositories.length === 0 ? (
                        <div className="cv-empty-box">
                            <h3 className="cv-section-title">No repositories found</h3>
                            <p className="cv-subtitle" style={{ marginBottom: "18px" }}>
                                Create a repository to store code, track issues, and open pull requests.
                            </p>
                            <Link to="/create" className="cv-btn cv-btn--primary">Create repository</Link>
                        </div>
                    ) : (
                        <div className="cv-grid">
                            {repositories.map((repo) => (
                                <Link
                                    key={repo._id}
                                    to={`/repo/${repo._id}`}
                                    className="cv-surface-card cv-card--interactive"
                                    style={{ textDecoration: "none", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}
                                >
                                    <div className="cv-row-between">
                                        <h3 style={{ margin: 0, color: "var(--accent-blue)", fontSize: "var(--text-lg)", fontWeight: "600", wordBreak: "break-word" }}>
                                            {repo.name}
                                        </h3>
                                        <span className="cv-badge">
                                            {repo.visibility !== false ? "Public" : "Private"}
                                        </span>
                                    </div>
                                    <p className="cv-subtitle">
                                        {repo.description || "No description provided."}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Repo;
