import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";

const STATUS_CLASS = {
    open: "cv-badge cv-badge--open",
    merged: "cv-badge cv-badge--merged",
    closed: "cv-badge cv-badge--closed",
};

const PullRequests = () => {
    const [pullRequests, setPullRequests] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPullRequests = async () => {
            setLoading(true);
            try {
                const res = await api.get("/pulls/user");
                setPullRequests(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error("Failed to fetch pull requests:", err);
                setPullRequests([]);
            } finally {
                setLoading(false);
            }
        };
        fetchPullRequests();
    }, []);

    const filteredPRs = pullRequests.filter((pr) =>
        filter === "all" ? true : pr.status === filter
    );

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-page-header">
                        <h2 className="cv-page-title">Pull Requests</h2>
                        <div className="cv-row">
                            {["all", "open", "merged", "closed"].map((tab) => (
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
                        <p className="cv-subtitle">Loading pull requests...</p>
                    ) : filteredPRs.length === 0 ? (
                        <div className="cv-empty-box">
                            <h3 className="cv-section-title">
                                No {filter === "all" ? "" : filter} Pull Requests found
                            </h3>
                            <p className="cv-subtitle">
                                Open a repository from your dashboard to create or review pull requests.
                            </p>
                        </div>
                    ) : (
                        <div className="cv-stack">
                            {filteredPRs.map((pr) => (
                                <div key={pr._id} className="cv-surface-card cv-row-between">
                                    <div style={{ minWidth: 0, flex: "1 1 280px" }}>
                                        <div className="cv-row" style={{ marginBottom: "6px" }}>
                                            <span className={STATUS_CLASS[pr.status] || "cv-badge"}>
                                                {pr.status}
                                            </span>
                                            <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{pr.title}</span>
                                            <span className="cv-badge cv-badge--branch">
                                                {pr.sourceBranch} → {pr.targetBranch}
                                            </span>
                                        </div>
                                        <p className="cv-subtitle">
                                            {pr.description || "No description provided."}
                                            {pr.author?.username ? ` · Opened by ${pr.author.username}` : ""}
                                        </p>
                                    </div>
                                    {pr.repository?._id && (
                                        <Link to={`/repo/${pr.repository._id}`} style={{ fontSize: "var(--text-sm)", whiteSpace: "nowrap" }}>
                                            {pr.repository.name || "View repository"} →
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

export default PullRequests;
