import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";
import { getSocket } from "../../services/socket";

const COLLECTIONS = [
    { title: "Machine Learning", description: "Repositories that are pioneering the field of artificial intelligence.", icon: "🧠" },
    { title: "Learn to Code", description: "Awesome resources for jumping into development.", icon: "📚" },
    { title: "Web Gaming", description: "Engines and tools for building games on the web.", icon: "🎮" }
];

const Explore = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get("q") || "";
    const [repos, setRepos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        const fetchPublicRepos = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/repo/all?page=${page}&limit=10`);
                const data = res.data;
                if (Array.isArray(data)) {
                    setRepos(data);
                    setTotal(data.length);
                    setTotalPages(1);
                } else {
                    setRepos(data.items || []);
                    setTotal(data.total || 0);
                    setTotalPages(data.totalPages || 1);
                }
            } catch (err) {
                console.error("Failed to fetch public repos:", err);
                setRepos([]);
            } finally {
                setLoading(false);
            }
        };
        fetchPublicRepos();

        const socket = getSocket();
        const onRepoCreated = () => fetchPublicRepos();
        socket.on("repoCreated", onRepoCreated);
        return () => {
            socket.off("repoCreated", onRepoCreated);
        };
    }, [page]);

    const filteredRepos = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return repos;
        return repos.filter(
            (repo) =>
                repo.name?.toLowerCase().includes(term) ||
                repo.description?.toLowerCase().includes(term) ||
                repo.owner?.username?.toLowerCase().includes(term)
        );
    }, [query, repos]);

    const handleFilterChange = (val) => {
        if (val.trim()) {
            setSearchParams({ q: val });
        } else {
            setSearchParams({});
        }
    };

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-page-header">
                        <h1 className="cv-page-title">Explore</h1>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => handleFilterChange(e.target.value)}
                            placeholder="Filter repositories..."
                            className="cv-input"
                            style={{ maxWidth: "340px" }}
                        />
                    </div>

                    <div className="cv-split-layout">
                        <div>
                            <h2 className="cv-section-title">
                                Public Repositories ({filteredRepos.length}{total > filteredRepos.length ? ` of ${total}` : ""})
                            </h2>

                            {loading ? (
                                <p className="cv-subtitle">Loading repositories...</p>
                            ) : filteredRepos.length === 0 ? (
                                <div className="cv-empty-box">
                                    <p className="cv-subtitle">
                                        No repositories found{query ? ` matching "${query}"` : ""}.
                                    </p>
                                </div>
                            ) : (
                                <div className="cv-grid">
                                    {filteredRepos.map((repo) => (
                                        <Link
                                            key={repo._id}
                                            to={`/repo/${repo._id}`}
                                            className="cv-card cv-card--interactive"
                                            style={{ textDecoration: "none", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}
                                        >
                                            <div>
                                                <h3 style={{ margin: "0 0 8px 0", color: "var(--accent-blue)", fontSize: "var(--text-lg)", fontWeight: "600", wordBreak: "break-word" }}>
                                                    {repo.owner?.username ? `${repo.owner.username} / ` : ""}
                                                    {repo.name}
                                                </h3>
                                                <p className="cv-subtitle">
                                                    {repo.description || "No description provided."}
                                                </p>
                                            </div>
                                            <div className="cv-row" style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                                                <span>Issues: {repo.issues?.length || 0}</span>
                                                <span className="cv-badge">{repo.visibility !== false ? "Public" : "Private"}</span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {totalPages > 1 && (
                                <div className="cv-row" style={{ justifyContent: "center", marginTop: "24px" }}>
                                    <button
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={page <= 1}
                                        className="cv-btn"
                                    >
                                        Previous
                                    </button>
                                    <span className="cv-subtitle">
                                        Page {page} of {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={page >= totalPages}
                                        className="cv-btn"
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>

                        <aside className="cv-stack">
                            <h2 className="cv-section-title" style={{ borderBottom: "1px solid var(--border-default)", paddingBottom: "10px", marginBottom: 0 }}>
                                Collections
                            </h2>
                            {COLLECTIONS.map((coll) => (
                                <div key={coll.title} className="cv-card">
                                    <div className="cv-row" style={{ marginBottom: "8px" }}>
                                        <span style={{ fontSize: "24px" }}>{coll.icon}</span>
                                        <h3 style={{ margin: 0, color: "var(--text-primary)", fontSize: "var(--text-base)", fontWeight: "600" }}>
                                            {coll.title}
                                        </h3>
                                    </div>
                                    <p className="cv-subtitle">{coll.description}</p>
                                </div>
                            ))}
                        </aside>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Explore;
