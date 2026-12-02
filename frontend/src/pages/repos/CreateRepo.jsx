import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";

const CreateRepo = () => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [visibility, setVisibility] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const res = await api.post("/repo/create", {
                name: name.trim(),
                description: description.trim(),
                visibility,
                content: [],
            });
            const createdId = res.data?.repositoryID;
            navigate(createdId ? `/repo/${createdId}` : "/");
        } catch (err) {
            console.error("Error creating repository", err);
            setError(err.response?.data?.error || err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container cv-container--narrow">
                    <div className="cv-surface-card">
                        <div className="cv-page-header" style={{ marginBottom: "16px" }}>
                            <h2 className="cv-page-title" style={{ fontSize: "var(--text-xl)" }}>
                                Create a new repository
                            </h2>
                        </div>
                        <p className="cv-subtitle" style={{ marginBottom: "22px" }}>
                            A repository contains all project files, including the revision history, issues, and pull requests.
                        </p>

                        <form onSubmit={handleSubmit} className="cv-stack">
                            <div>
                                <label className="cv-label">
                                    Repository name <span style={{ color: "var(--accent-danger)" }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="my-awesome-project"
                                    className="cv-input"
                                    style={{ maxWidth: "420px" }}
                                    required
                                />
                            </div>

                            <div>
                                <label className="cv-label">
                                    Description <span style={{ color: "var(--text-muted)", fontWeight: "normal" }}>(optional)</span>
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Short description of your repository"
                                    className="cv-input"
                                />
                            </div>

                            <div className="cv-stack" style={{ borderTop: "1px solid var(--border-default)", paddingTop: "18px" }}>
                                <label className="cv-row" style={{ alignItems: "flex-start", cursor: "pointer" }}>
                                    <input type="radio" name="visibility" checked={visibility} onChange={() => setVisibility(true)} style={{ marginTop: "4px" }} />
                                    <div>
                                        <h4 style={{ color: "var(--text-primary)", margin: "0 0 4px 0" }}>Public</h4>
                                        <p className="cv-subtitle">Anyone on the internet can see this repository.</p>
                                    </div>
                                </label>

                                <label className="cv-row" style={{ alignItems: "flex-start", cursor: "pointer" }}>
                                    <input type="radio" name="visibility" checked={!visibility} onChange={() => setVisibility(false)} style={{ marginTop: "4px" }} />
                                    <div>
                                        <h4 style={{ color: "var(--text-primary)", margin: "0 0 4px 0" }}>Private</h4>
                                        <p className="cv-subtitle">Only you can see and manage this repository.</p>
                                    </div>
                                </label>
                            </div>

                            {error && <div className="cv-alert-error">{error}</div>}

                            <div style={{ borderTop: "1px solid var(--border-default)", paddingTop: "18px" }}>
                                <button type="submit" disabled={loading} className="cv-btn cv-btn--primary">
                                    {loading ? "Creating..." : "Create repository"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
};

export default CreateRepo;
