import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";

const STATUS_CLASS = {
    open: "cv-badge cv-badge--open",
    closed: "cv-badge cv-badge--closed",
};

const Issues = () => {
    const [issues, setIssues] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchIssues = async () => {
            setLoading(true);
            try {
                const res = await api.get("/issue/user");
                setIssues(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error("Failed to fetch issues:", err);
                setIssues([]);
            } finally {
                setLoading(false);
            }
        };
        fetchIssues();
    }, []);

    const filteredIssues = issues.filter((issue) =>
        filter === "all" ? true : issue.status === filter
    );

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-page-header">
                        <h2 className="cv-page-title">Issues</h2>
                        <div className="cv-row">
                            {["all", "open", "closed"].map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setFilter(tab)}
                                    className={`cv-tab ${filter === tab ? "active" : ""}`}
                                    style={{ textTransform: "capitalize" }}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <p className="cv-subtitle">Loading issues...</p>
                    ) : filteredIssues.length === 0 ? (
                        <div className="cv-empty-box">
                            <h3 className="cv-section-title">No {filter === "all" ? "" : filter} issues</h3>
                            <p className="cv-subtitle">
                                Open a repository from your dashboard to create or track issues.
                            </p>
                        </div>
                    ) : (
                        <div className="cv-stack">
                            {filteredIssues.map((issue) => (
                                <div key={issue._id} className="cv-surface-card cv-row-between">
                                    <div style={{ minWidth: 0, flex: "1 1 260px" }}>
                                        <div className="cv-row" style={{ marginBottom: "6px" }}>
                                            <span className={STATUS_CLASS[issue.status] || "cv-badge"}>
                                                {issue.status}
                                            </span>
                                            <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{issue.title}</span>
                                        </div>
                                        <p className="cv-subtitle">{issue.description}</p>
                                    </div>
                                    {issue.repository?._id && (
                                        <Link to={`/repo/${issue.repository._id}`} style={{ fontSize: "var(--text-sm)", whiteSpace: "nowrap" }}>
                                            {issue.repository.name || "View repository"} →
                                        </Link>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Issues;
