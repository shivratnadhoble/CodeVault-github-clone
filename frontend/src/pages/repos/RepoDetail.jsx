import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";
import { getSocket } from "../../services/socket";

const STATUS_CLASS = {
    open: "cv-badge cv-badge--open",
    merged: "cv-badge cv-badge--merged",
    closed: "cv-badge cv-badge--closed",
};

const RepoDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const currentUserId = localStorage.getItem("userId");

    const [repository, setRepository] = useState(null);
    const [issues, setIssues] = useState([]);
    const [pullRequests, setPullRequests] = useState([]);
    const [starred, setStarred] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeSection, setActiveSection] = useState("code");

    const [newContent, setNewContent] = useState("");
    const [editDesc, setEditDesc] = useState("");
    const [savingRepo, setSavingRepo] = useState(false);

    const [issueTitle, setIssueTitle] = useState("");
    const [issueDescription, setIssueDescription] = useState("");
    const [creatingIssue, setCreatingIssue] = useState(false);

    const [prTitle, setPrTitle] = useState("");
    const [prDescription, setPrDescription] = useState("");
    const [prSourceBranch, setPrSourceBranch] = useState("feature");
    const [prTargetBranch, setPrTargetBranch] = useState("main");
    const [creatingPr, setCreatingPr] = useState(false);

    useEffect(() => {
        let active = true;

        async function loadData() {
            try {
                const [repoRes, issuesRes, prsRes, profileRes] = await Promise.allSettled([
                    api.get(`/repo/${id}`),
                    api.get(`/issue/all/${id}`),
                    api.get(`/pulls/repo/${id}`),
                    currentUserId ? api.get(`/userProfile?userId=${currentUserId}`) : Promise.resolve(null),
                ]);

                if (!active) return;

                if (repoRes.status === "rejected") {
                    setError(repoRes.reason?.response?.data?.error || "Failed to load repository.");
                    setRepository(null);
                    return;
                }

                const repoData = repoRes.value.data;
                setRepository(repoData);
                setEditDesc(repoData.description || "");
                setError("");

                if (issuesRes.status === "fulfilled") {
                    setIssues(Array.isArray(issuesRes.value.data) ? issuesRes.value.data : []);
                }
                if (prsRes.status === "fulfilled") {
                    setPullRequests(Array.isArray(prsRes.value.data) ? prsRes.value.data : []);
                }
                if (profileRes.status === "fulfilled" && profileRes.value?.data?.starRepos) {
                    const isStarred = profileRes.value.data.starRepos.some(
                        (s) => (typeof s === "string" ? s : s._id) === id
                    );
                    setStarred(isStarred);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadData();
        return () => {
            active = false;
        };
    }, [id, currentUserId]);

    useEffect(() => {
        const socket = getSocket();
        socket.emit("joinRoom", `repo:${id}`);

        const onRepoUpdated = (updatedRepo) => {
            if (updatedRepo?._id === id) {
                setRepository((prev) => ({ ...prev, ...updatedRepo, owner: prev?.owner }));
            }
        };
        const onIssueCreated = (newIssue) => {
            if (newIssue?.repository === id) {
                setIssues((prev) =>
                    prev.some((i) => i._id === newIssue._id) ? prev : [newIssue, ...prev]
                );
            }
        };
        const onIssueUpdated = (updatedIssue) => {
            setIssues((prev) =>
                prev.map((item) => (item._id === updatedIssue._id ? updatedIssue : item))
            );
        };
        const onPrCreated = (newPr) => {
            setPullRequests((prev) =>
                prev.some((p) => p._id === newPr._id) ? prev : [newPr, ...prev]
            );
        };
        const onPrUpdated = (updatedPr) => {
            setPullRequests((prev) =>
                prev.map((item) => (item._id === updatedPr._id ? updatedPr : item))
            );
        };

        socket.on("repoUpdated", onRepoUpdated);
        socket.on("issueCreated", onIssueCreated);
        socket.on("issueUpdated", onIssueUpdated);
        socket.on("prCreated", onPrCreated);
        socket.on("prUpdated", onPrUpdated);

        return () => {
            socket.off("repoUpdated", onRepoUpdated);
            socket.off("issueCreated", onIssueCreated);
            socket.off("issueUpdated", onIssueUpdated);
            socket.off("prCreated", onPrCreated);
            socket.off("prUpdated", onPrUpdated);
        };
    }, [id]);

    const isOwner = Boolean(
        repository &&
            currentUserId &&
            (repository.owner?._id || repository.owner) === currentUserId
    );

    const handleToggleStar = async () => {
        try {
            const res = await api.post(`/repo/star/${id}`);
            setStarred(Boolean(res.data.starred));
        } catch (err) {
            setError(err.response?.data?.message || "Could not update star.");
        }
    };

    const handleToggleVisibility = async () => {
        try {
            const res = await api.patch(`/repo/toggle/${id}`);
            setRepository((prev) => ({ ...prev, ...res.data.repository, owner: prev?.owner }));
        } catch (err) {
            setError(err.response?.data?.error || "Could not toggle visibility.");
        }
    };

    const handleUpdateRepo = async (e) => {
        e.preventDefault();
        setSavingRepo(true);
        setError("");
        try {
            const payload = { description: editDesc };
            if (newContent.trim()) {
                payload.content = newContent.trim();
            }
            const res = await api.put(`/repo/update/${id}`, payload);
            setRepository((prev) => ({
                ...prev,
                ...res.data.repository,
                owner: prev?.owner,
            }));
            setNewContent("");
        } catch (err) {
            setError(err.response?.data?.error || "Failed to update repository.");
        } finally {
            setSavingRepo(false);
        }
    };

    const handleDeleteRepo = async () => {
        if (!window.confirm("Delete this repository and all of its issues and pull requests?")) return;
        try {
            await api.delete(`/repo/delete/${id}`);
            navigate("/repo");
        } catch (err) {
            setError(err.response?.data?.error || "Failed to delete repository.");
        }
    };

    const handleCreateIssue = async (e) => {
        e.preventDefault();
        if (!issueTitle.trim() || !issueDescription.trim()) return;
        setCreatingIssue(true);
        setError("");
        try {
            const res = await api.post(`/issue/create/${id}`, {
                title: issueTitle.trim(),
                description: issueDescription.trim(),
            });
            setIssues((prev) =>
                prev.some((i) => i._id === res.data._id) ? prev : [res.data, ...prev]
            );
            setIssueTitle("");
            setIssueDescription("");
        } catch (err) {
            setError(err.response?.data?.error || "Failed to create issue.");
        } finally {
            setCreatingIssue(false);
        }
    };

    const handleToggleIssueStatus = async (issue) => {
        const nextStatus = issue.status === "open" ? "closed" : "open";
        try {
            const res = await api.put(`/issue/update/${issue._id}`, { status: nextStatus });
            const updated = res.data.issue || { ...issue, status: nextStatus };
            setIssues((prev) => prev.map((item) => (item._id === issue._id ? updated : item)));
        } catch (err) {
            setError(err.response?.data?.error || "Failed to update issue.");
        }
    };

    const handleDeleteIssue = async (issueId) => {
        try {
            await api.delete(`/issue/delete/${issueId}`);
            setIssues((prev) => prev.filter((item) => item._id !== issueId));
        } catch (err) {
            setError(err.response?.data?.error || "Failed to delete issue.");
        }
    };

    const handleCreatePr = async (e) => {
        e.preventDefault();
        if (!prTitle.trim()) return;
        setCreatingPr(true);
        setError("");
        try {
            const res = await api.post(`/pulls/create/${id}`, {
                title: prTitle.trim(),
                description: prDescription.trim(),
                sourceBranch: prSourceBranch.trim(),
                targetBranch: prTargetBranch.trim(),
            });
            setPullRequests((prev) =>
                prev.some((p) => p._id === res.data._id) ? prev : [res.data, ...prev]
            );
            setPrTitle("");
            setPrDescription("");
        } catch (err) {
            setError(err.response?.data?.error || "Failed to create pull request.");
        } finally {
            setCreatingPr(false);
        }
    };

    const handleUpdatePrStatus = async (prId, status) => {
        setError("");
        try {
            const res = await api.put(`/pulls/update/${prId}`, { status });
            const updated = res.data.pullRequest;
            if (updated) {
                setPullRequests((prev) => prev.map((item) => (item._id === prId ? updated : item)));
            }
        } catch (err) {
            setError(err.response?.data?.error || "Failed to update pull request.");
        }
    };

    const handleDeletePr = async (prId) => {
        setError("");
        try {
            await api.delete(`/pulls/delete/${prId}`);
            setPullRequests((prev) => prev.filter((item) => item._id !== prId));
        } catch (err) {
            setError(err.response?.data?.error || "Failed to delete pull request.");
        }
    };

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    {loading ? (
                        <p className="cv-subtitle">Loading repository...</p>
                    ) : !repository ? (
                        <div className="cv-surface-card">
                            <h3 style={{ color: "var(--accent-danger)", marginTop: 0 }}>{error || "Repository not found"}</h3>
                            <Link to="/">Back to dashboard</Link>
                        </div>
                    ) : (
                        <div className="cv-stack">
                            {error && <div className="cv-alert-error">{error}</div>}

                            <div className="cv-page-header" style={{ marginBottom: 0 }}>
                                <div style={{ minWidth: 0 }}>
                                    <div className="cv-row">
                                        {repository.owner?._id && (
                                            <Link to={`/profile/${repository.owner._id}`} style={{ fontSize: "var(--text-lg)" }}>
                                                {repository.owner.username}
                                            </Link>
                                        )}
                                        <span style={{ color: "var(--text-muted)", fontSize: "var(--text-lg)" }}>/</span>
                                        <h1 className="cv-page-title" style={{ fontSize: "var(--text-xl)", wordBreak: "break-word" }}>
                                            {repository.name}
                                        </h1>
                                        <span className="cv-badge">
                                            {repository.visibility !== false ? "Public" : "Private"}
                                        </span>
                                    </div>
                                    <p className="cv-subtitle" style={{ marginTop: "8px" }}>
                                        {repository.description || "No description provided."}
                                    </p>
                                </div>

                                <div className="cv-row">
                                    <button
                                        onClick={handleToggleStar}
                                        className="cv-btn"
                                        style={{ color: starred ? "#d97706" : "var(--text-secondary)" }}
                                    >
                                        {starred ? "★ Starred" : "☆ Star"}
                                    </button>
                                    {isOwner && (
                                        <>
                                            <button onClick={handleToggleVisibility} className="cv-btn">
                                                Make {repository.visibility !== false ? "Private" : "Public"}
                                            </button>
                                            <button onClick={handleDeleteRepo} className="cv-btn cv-btn--danger">
                                                Delete
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="cv-tabs" role="tablist" aria-label="Repository sections">
                                {[
                                    { key: "code", label: `Code (${repository.content?.length || 0})` },
                                    { key: "issues", label: `Issues (${issues.length})` },
                                    { key: "pulls", label: `Pull Requests (${pullRequests.length})` },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={activeSection === tab.key}
                                        onClick={() => setActiveSection(tab.key)}
                                        className={`cv-tab ${activeSection === tab.key ? "active" : ""}`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {activeSection === "code" && (
                                <div className="cv-surface-card cv-stack">
                                    <h3 className="cv-section-title" style={{ marginBottom: 0 }}>Repository Content</h3>
                                    {!repository.content || repository.content.length === 0 ? (
                                        <p className="cv-subtitle">No files or snippets added yet.</p>
                                    ) : (
                                        <div className="cv-stack">
                                            {repository.content.map((entry, idx) => (
                                                <div key={idx} className="cv-code-entry">
                                                    {entry}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {isOwner && (
                                        <form onSubmit={handleUpdateRepo} className="cv-stack" style={{ marginTop: "8px", paddingTop: "16px", borderTop: "1px solid var(--border-default)" }}>
                                            <div>
                                                <label className="cv-label">Description</label>
                                                <input
                                                    type="text"
                                                    value={editDesc}
                                                    onChange={(e) => setEditDesc(e.target.value)}
                                                    className="cv-input"
                                                />
                                            </div>
                                            <div>
                                                <label className="cv-label">Add File / Content Entry</label>
                                                <textarea
                                                    rows={3}
                                                    value={newContent}
                                                    onChange={(e) => setNewContent(e.target.value)}
                                                    placeholder="e.g. README.md: Initial setup instructions..."
                                                    className="cv-textarea"
                                                />
                                            </div>
                                            <div>
                                                <button type="submit" disabled={savingRepo} className="cv-btn cv-btn--primary">
                                                    {savingRepo ? "Saving..." : "Update Repository"}
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            )}

                            {activeSection === "issues" && (
                                <div className="cv-surface-card cv-stack">
                                    <h3 className="cv-section-title" style={{ marginBottom: 0 }}>Issues</h3>

                                    <form onSubmit={handleCreateIssue} className="cv-stack" style={{ paddingBottom: "16px", borderBottom: "1px solid var(--border-default)" }}>
                                        <input
                                            type="text"
                                            value={issueTitle}
                                            onChange={(e) => setIssueTitle(e.target.value)}
                                            placeholder="Issue title"
                                            className="cv-input"
                                            required
                                        />
                                        <textarea
                                            rows={2}
                                            value={issueDescription}
                                            onChange={(e) => setIssueDescription(e.target.value)}
                                            placeholder="Describe the issue..."
                                            className="cv-textarea"
                                            required
                                        />
                                        <div>
                                            <button type="submit" disabled={creatingIssue} className="cv-btn cv-btn--primary">
                                                {creatingIssue ? "Submitting..." : "Submit new issue"}
                                            </button>
                                        </div>
                                    </form>

                                    {issues.length === 0 ? (
                                        <p className="cv-subtitle">No issues yet for this repository.</p>
                                    ) : (
                                        <div className="cv-stack">
                                            {issues.map((issue) => {
                                                const canModifyIssue =
                                                    isOwner ||
                                                    (issue.author?._id || issue.author) === currentUserId;
                                                return (
                                                    <div key={issue._id} className="cv-card cv-row-between">
                                                        <div style={{ minWidth: 0, flex: "1 1 260px" }}>
                                                            <div className="cv-row" style={{ marginBottom: "6px" }}>
                                                                <span className={STATUS_CLASS[issue.status] || "cv-badge"}>
                                                                    {issue.status}
                                                                </span>
                                                                <strong style={{ color: "var(--text-primary)" }}>{issue.title}</strong>
                                                            </div>
                                                            <p className="cv-subtitle">{issue.description}</p>
                                                        </div>
                                                        {canModifyIssue && (
                                                            <div className="cv-row">
                                                                <button onClick={() => handleToggleIssueStatus(issue)} className="cv-btn cv-btn--sm">
                                                                    {issue.status === "open" ? "Close" : "Reopen"}
                                                                </button>
                                                                <button onClick={() => handleDeleteIssue(issue._id)} className="cv-btn cv-btn--sm cv-btn--danger">
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeSection === "pulls" && (
                                <div className="cv-surface-card cv-stack">
                                    <h3 className="cv-section-title" style={{ marginBottom: 0 }}>Pull Requests</h3>

                                    <form onSubmit={handleCreatePr} className="cv-stack" style={{ paddingBottom: "16px", borderBottom: "1px solid var(--border-default)" }}>
                                        <input
                                            type="text"
                                            value={prTitle}
                                            onChange={(e) => setPrTitle(e.target.value)}
                                            placeholder="Pull request title"
                                            className="cv-input"
                                            required
                                        />
                                        <div className="cv-row">
                                            <input
                                                type="text"
                                                value={prSourceBranch}
                                                onChange={(e) => setPrSourceBranch(e.target.value)}
                                                placeholder="Source branch (e.g. feature)"
                                                className="cv-input"
                                                style={{ flex: "1 1 180px" }}
                                                required
                                            />
                                            <input
                                                type="text"
                                                value={prTargetBranch}
                                                onChange={(e) => setPrTargetBranch(e.target.value)}
                                                placeholder="Target branch (e.g. main)"
                                                className="cv-input"
                                                style={{ flex: "1 1 180px" }}
                                                required
                                            />
                                        </div>
                                        <textarea
                                            rows={2}
                                            value={prDescription}
                                            onChange={(e) => setPrDescription(e.target.value)}
                                            placeholder="Describe your changes..."
                                            className="cv-textarea"
                                        />
                                        <div>
                                            <button type="submit" disabled={creatingPr} className="cv-btn cv-btn--primary">
                                                {creatingPr ? "Opening PR..." : "Create pull request"}
                                            </button>
                                        </div>
                                    </form>

                                    {pullRequests.length === 0 ? (
                                        <p className="cv-subtitle">No pull requests yet for this repository.</p>
                                    ) : (
                                        <div className="cv-stack">
                                            {pullRequests.map((pr) => {
                                                const canModifyPr =
                                                    isOwner ||
                                                    (pr.author?._id || pr.author) === currentUserId;
                                                return (
                                                    <div key={pr._id} className="cv-card cv-row-between">
                                                        <div style={{ minWidth: 0, flex: "1 1 260px" }}>
                                                            <div className="cv-row" style={{ marginBottom: "6px" }}>
                                                                <span className={STATUS_CLASS[pr.status] || "cv-badge"}>
                                                                    {pr.status}
                                                                </span>
                                                                <strong style={{ color: "var(--text-primary)" }}>{pr.title}</strong>
                                                                <span className="cv-badge cv-badge--branch">
                                                                    {pr.sourceBranch} → {pr.targetBranch}
                                                                </span>
                                                            </div>
                                                            <p className="cv-subtitle">
                                                                {pr.description || "No description provided."}
                                                            </p>
                                                        </div>
                                                        {canModifyPr && (
                                                            <div className="cv-row">
                                                                {isOwner && pr.status === "open" && (
                                                                    <button onClick={() => handleUpdatePrStatus(pr._id, "merged")} className="cv-btn cv-btn--sm cv-btn--merge">
                                                                        Merge
                                                                    </button>
                                                                )}
                                                                {pr.status !== "merged" && (
                                                                    <button onClick={() => handleUpdatePrStatus(pr._id, pr.status === "open" ? "closed" : "open")} className="cv-btn cv-btn--sm">
                                                                        {pr.status === "open" ? "Close" : "Reopen"}
                                                                    </button>
                                                                )}
                                                                <button onClick={() => handleDeletePr(pr._id)} className="cv-btn cv-btn--sm cv-btn--danger">
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default RepoDetail;
