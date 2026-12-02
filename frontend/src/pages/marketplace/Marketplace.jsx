import React, { useMemo, useState } from "react";
import Navbar from "../../components/layout/Navbar";

const INTEGRATIONS = [
    {
        name: "TeamChat Notify",
        description: "Send repository commit, issue, and pull request notifications straight to your team channels.",
        category: "Chat",
        color: "#58a6ff",
        glyph: "💬",
    },
    {
        name: "CloudDeploy",
        description: "Zero-config previews and automated production deployments triggered on every branch push.",
        category: "Deployment",
        color: "#3fb950",
        glyph: "🚀",
    },
    {
        name: "PipelineRunner",
        description: "Run parallel build, lint, and automated test workflows cleanly on every pull request.",
        category: "Continuous Integration",
        color: "#d29922",
        glyph: "⚙️",
    },
    {
        name: "TraceWatch",
        description: "Real-time error tracking and release health monitoring linked directly to your commits.",
        category: "Monitoring",
        color: "#f85149",
        glyph: "📡",
    },
    {
        name: "CoverageLens",
        description: "Inspect test coverage diffs, complexity trends, and static quality checks inside pull requests.",
        category: "Code Quality",
        color: "#a371f7",
        glyph: "🔍",
    },
    {
        name: "SprintBoard",
        description: "Keep issues, milestones, and sprint tasks synchronized with your repository branches.",
        category: "Project Management",
        color: "#79c0ff",
        glyph: "📋",
    },
];

const Marketplace = () => {
    const [search, setSearch] = useState("");

    const filteredPackages = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return INTEGRATIONS;
        return INTEGRATIONS.filter(
            (pkg) =>
                pkg.name.toLowerCase().includes(query) ||
                pkg.category.toLowerCase().includes(query) ||
                pkg.description.toLowerCase().includes(query)
        );
    }, [search]);

    return (
        <>
            <Navbar />
            <div className="cv-page">
                <div className="cv-container">
                    <div className="cv-stack" style={{ alignItems: "center", textAlign: "center", paddingBlock: "clamp(16px, 3vw, 48px)" }}>
                        <h1 className="cv-page-title">Extend CodeVault</h1>
                        <p className="cv-subtitle" style={{ fontSize: "var(--text-base)", maxWidth: "680px" }}>
                            Discover workflow integrations, automation runners, and developer tools built for your repositories.
                        </p>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search for apps and actions"
                            className="cv-input"
                            style={{ maxWidth: "460px", padding: "12px 16px" }}
                        />
                    </div>

                    <h3 className="cv-section-title" style={{ borderBottom: "1px solid var(--border-default)", paddingBottom: "10px", marginBottom: "20px" }}>
                        Recommended for you ({filteredPackages.length})
                    </h3>

                    {filteredPackages.length === 0 ? (
                        <div className="cv-empty-box">
                            <p className="cv-subtitle">No matching marketplace apps found.</p>
                        </div>
                    ) : (
                        <div className="cv-grid">
                            {filteredPackages.map((pkg) => (
                                <div key={pkg.name} className="cv-card cv-card--interactive" style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                                    <div style={{ width: "56px", height: "56px", flexShrink: 0, backgroundColor: "var(--bg-surface)", border: `1px solid ${pkg.color}`, borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "26px" }}>
                                        <span aria-hidden="true">{pkg.glyph}</span>
                                    </div>
                                    <div style={{ textAlign: "left", minWidth: 0 }}>
                                        <h4 style={{ color: "var(--accent-blue)", fontSize: "var(--text-base)", margin: "0 0 4px 0", fontWeight: "600" }}>{pkg.name}</h4>
                                        <p style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)", margin: "0 0 8px 0" }}>{pkg.category}</p>
                                        <p className="cv-subtitle">{pkg.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Marketplace;
