import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import "./dashboard.css";
import Navbar from "../../components/layout/Navbar";
import { api } from "../../services/api";
import { getSocket } from "../../services/socket";

const Dashboard = () => {
  const [repositories, setRepositories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestedRepositories, setSuggestedRepositories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userId = localStorage.getItem("userId");

    const fetchAll = async () => {
      setLoading(true);
      try {
        const [userReposRes, allReposRes] = await Promise.allSettled([
          userId ? api.get(`/repo/user/${userId}`) : Promise.resolve({ data: { repositories: [] } }),
          api.get("/repo/all"),
        ]);

        if (userReposRes.status === "fulfilled") {
          setRepositories(userReposRes.value.data.repositories || []);
        } else {
          setRepositories([]);
        }

        if (allReposRes.status === "fulfilled") {
          const all = allReposRes.value.data;
          setSuggestedRepositories(Array.isArray(all) ? all : []);
        } else {
          setSuggestedRepositories([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchAll();

    const socket = getSocket();
    const onRepoCreated = () => {
      fetchAll();
    };
    socket.on("repoCreated", onRepoCreated);
    return () => {
      socket.off("repoCreated", onRepoCreated);
    };
  }, []);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return repositories;
    return repositories.filter((repo) =>
      repo.name.toLowerCase().includes(query)
    );
  }, [searchQuery, repositories]);

  return (
    <>
      <Navbar />
      <section id="dashboard">
        <aside className="dashboard-suggested">
          <h3>Suggested Repositories</h3>
          <div className="cv-stack">
            {suggestedRepositories.length === 0 ? (
              <p className="empty-hint">No public repositories yet.</p>
            ) : (
              suggestedRepositories.map((repo) => (
                <Link to={`/repo/${repo._id}`} key={repo._id} className="repo-link-card">
                  <div className="suggested-repo">
                    <h4>{repo.name}</h4>
                    <p>{repo.description || "No description provided."}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </aside>
        <main>
          <div className="main-header">
            <h2>Your Repositories</h2>
            <Link to="/create" className="new-repo-btn">New</Link>
          </div>
          <div id="search">
            <input
              type="text"
              value={searchQuery}
              placeholder="Find a repository..."
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {loading ? (
            <p className="empty-hint">Loading repositories...</p>
          ) : searchResults.length === 0 ? (
            <p className="empty-hint">
              {repositories.length === 0
                ? "You have no repositories yet. Click New to create one."
                : "No repositories match your search."}
            </p>
          ) : (
            <div className="dashboard-repo-list">
              {searchResults.map((repo) => (
                <Link to={`/repo/${repo._id}`} key={repo._id} className="repo-link-card">
                  <div className="suggested-repo">
                    <div className="repo-title-row">
                      <h4>{repo.name}</h4>
                      <span className="visibility-badge">
                        {repo.visibility !== false ? "Public" : "Private"}
                      </span>
                    </div>
                    <p>{repo.description || "No description provided."}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
        <aside className="dashboard-events">
          <h3>Upcoming Events</h3>
          <ul>
            <li>
              <p>Tech Conference - Dec 15</p>
            </li>
            <li>
              <p>Developer Meetup - Dec 25</p>
            </li>
            <li>
              <p>React Summit - Jan 5</p>
            </li>
          </ul>
        </aside>
      </section>
    </>
  );
};

export default Dashboard;
