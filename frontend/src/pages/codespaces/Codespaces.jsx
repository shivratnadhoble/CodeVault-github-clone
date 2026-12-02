import React, { useState, useEffect } from "react";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";

const currentTimestamp = () => Date.now();

const Codespaces = () => {
    const [codespaces, setCodespaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [now, setNow] = useState(currentTimestamp);
    const [showModal, setShowModal] = useState(false);
    const [repoName, setRepoName] = useState("");
    const [branch, setBranch] = useState("main");
    const [machine, setMachine] = useState("2-core");

    useEffect(() => {
        const fetchCodespaces = async () => {
            setLoading(true);
            try {
                const res = await api.get("/codespaces");
                setCodespaces(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error("Failed to fetch codespaces:", err);
                setError(err.response?.data?.error || "Could not load codespaces.");
            } finally {
                setLoading(false);
            }
        };
        fetchCodespaces();
    }, []);

    useEffect(() => {
        const timer = setInterval(() => setNow(currentTimestamp()), 60000);
        return () => clearInterval(timer);
    }, []);

    const handleCreate = async () => {
        if (!repoName.trim()) return;
        setSaving(true);
        setError("");
        try {
            const res = await api.post("/codespaces", {
                name: repoName.trim(),
                branch,
                machine,
            });
            setNow(currentTimestamp());
            setCodespaces((prev) => [res.data, ...prev]);
            setShowModal(false);
            setRepoName("");
            setBranch("main");
            setMachine("2-core");
        } catch (err) {
            setError(err.response?.data?.error || "Failed to create codespace.");
        } finally {
            setSaving(false);
        }
    };

    const handleStop = async (id) => {
        setError("");
        try {
            const res = await api.patch(`/codespaces/${id}/toggle`);
            setNow(currentTimestamp());
            setCodespaces((prev) => prev.map((cs) => (cs._id === id ? res.data : cs)));
        } catch (err) {
            setError(err.response?.data?.error || "Failed to update codespace.");
        }
    };

    const handleDelete = async (id) => {
        setError("");
        try {
            await api.delete(`/codespaces/${id}`);
            setCodespaces((prev) => prev.filter((cs) => cs._id !== id));
        } catch (err) {
            setError(err.response?.data?.error || "Failed to delete codespace.");
        }
    };

    const getTimeSince = (dateStr) => {
        const diff = Math.max(0, now - new Date(dateStr).getTime());
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return "just now";
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    };

    const machineSpecs = {
        "2-core": { label: "2-core", cpu: "2 cores", ram: "4 GB RAM", storage: "32 GB" },
        "4-core": { label: "4-core", cpu: "4 cores", ram: "8 GB RAM", storage: "32 GB" },
        "8-core": { label: "8-core", cpu: "8 cores", ram: "16 GB RAM", storage: "64 GB" },
        "16-core": { label: "16-core", cpu: "16 cores", ram: "32 GB RAM", storage: "128 GB" },
    };

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-page-header">
                        <h2 className="cv-page-title">Your codespaces</h2>
                        <button onClick={() => setShowModal(true)} className="cv-btn cv-btn--primary">
                            New codespace
                        </button>
                    </div>

                    {error && <div className="cv-alert-error" style={{ marginBottom: "16px" }}>{error}</div>}

                    {loading ? (
                        <p className="cv-subtitle">Loading codespaces...</p>
                    ) : codespaces.length === 0 ? (
                        <div className="cv-empty-box">
                            <div style={{ fontSize: "48px", marginBottom: "16px" }}>💻</div>
                            <h3 className="cv-section-title">Blazing fast cloud developer environments</h3>
                            <p className="cv-subtitle" style={{ maxWidth: "480px", margin: "0 auto 24px auto" }}>
                                Visual Studio Code backed by virtual environments that start in seconds. Create one to get started.
                            </p>
                            <button onClick={() => setShowModal(true)} className="cv-btn cv-btn--primary">
                                Create codespace
                            </button>
                        </div>
                    ) : (
                        <div className="cv-stack">
                            {codespaces.map((cs) => (
                                <div key={cs._id} className="cv-card cv-row-between">
                                    <div className="cv-row" style={{ gap: "14px", flex: "1 1 260px", minWidth: 0 }}>
                                        <div style={{ width: "10px", height: "10px", borderRadius: "50%", flexShrink: 0, backgroundColor: cs.status === "Active" ? "var(--text-success)" : "var(--text-muted)", boxShadow: cs.status === "Active" ? "0 0 6px var(--text-success)" : "none" }}></div>
                                        <div style={{ minWidth: 0 }}>
                                            <div className="cv-row" style={{ marginBottom: "4px" }}>
                                                <span style={{ color: "var(--accent-blue)", fontSize: "var(--text-base)", fontWeight: "600", wordBreak: "break-word" }}>{cs.name}</span>
                                                <span className="cv-badge">{cs.status}</span>
                                            </div>
                                            <div className="cv-row" style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                                                <span>🌿 {cs.branch}</span>
                                                <span>⚙️ {machineSpecs[cs.machine]?.cpu}, {machineSpecs[cs.machine]?.ram}</span>
                                                <span>Last used {getTimeSince(cs.lastUsed || cs.updatedAt)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="cv-row">
                                        <button onClick={() => handleStop(cs._id)} className="cv-btn cv-btn--sm">
                                            {cs.status === "Active" ? "Stop" : "Start"}
                                        </button>
                                        <button onClick={() => handleDelete(cs._id)} className="cv-btn cv-btn--sm cv-btn--danger">
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {showModal && (
                <div className="cv-modal-backdrop" onClick={() => setShowModal(false)}>
                    <div className="cv-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="cv-section-title" style={{ marginBottom: "20px" }}>Create a new codespace</h3>

                        <div className="cv-stack">
                            <div>
                                <label className="cv-label">Repository</label>
                                <input
                                    type="text"
                                    value={repoName}
                                    onChange={(e) => setRepoName(e.target.value)}
                                    placeholder="owner/repository"
                                    className="cv-input"
                                />
                            </div>

                            <div>
                                <label className="cv-label">Branch</label>
                                <select value={branch} onChange={(e) => setBranch(e.target.value)} className="cv-select">
                                    <option value="main">main</option>
                                    <option value="develop">develop</option>
                                    <option value="staging">staging</option>
                                    <option value="feature">feature</option>
                                </select>
                            </div>

                            <div>
                                <label className="cv-label">Machine type</label>
                                <div className="cv-stack" style={{ gap: "8px" }}>
                                    {Object.entries(machineSpecs).map(([key, spec]) => (
                                        <label
                                            key={key}
                                            style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", backgroundColor: machine === key ? "var(--bg-surface)" : "transparent", border: machine === key ? "2px solid var(--accent-blue)" : "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", cursor: "pointer" }}
                                        >
                                            <input type="radio" name="machine" checked={machine === key} onChange={() => setMachine(key)} style={{ accentColor: "var(--accent-blue)" }} />
                                            <div>
                                                <span style={{ color: "var(--text-primary)", fontWeight: "600", fontSize: "var(--text-sm)" }}>{spec.label}</span>
                                                <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)", marginLeft: "8px" }}>{spec.cpu} · {spec.ram} · {spec.storage}</span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="cv-row" style={{ justifyContent: "flex-end", marginTop: "24px", borderTop: "1px solid var(--border-default)", paddingTop: "18px" }}>
                            <button onClick={() => setShowModal(false)} className="cv-btn">
                                Cancel
                            </button>
                            <button
                                onClick={handleCreate}
                                disabled={!repoName.trim() || saving}
                                className="cv-btn cv-btn--primary"
                            >
                                {saving ? "Creating..." : "Create codespace"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Codespaces;
