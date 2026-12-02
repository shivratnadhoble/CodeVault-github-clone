import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./profile.css";
import Navbar from "../../components/layout/Navbar";
import { BookIcon, RepoIcon, StarIcon, GearIcon } from "@primer/octicons-react";
import HeatMapProfile from "../../components/profile/HeatMap";
import { api } from "../../services/api";
import { useAuth } from "../../context/useAuth";

const Profile = () => {
  const { id: routeUserId } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const loggedInUserId = localStorage.getItem("userId");
  const profileUserId = routeUserId || loggedInUserId;
  const isOwnProfile = Boolean(loggedInUserId && profileUserId === loggedInUserId);

  const [userDetails, setUserDetails] = useState({
    username: "Loading...",
    email: "",
    followers: [],
    followedUsers: [],
    starRepos: [],
  });
  const [userRepos, setUserRepos] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [isFollowing, setIsFollowing] = useState(false);

  // Settings form state
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");
  const [settingsErr, setSettingsErr] = useState("");

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!profileUserId) return;
      try {
        const [profileRes, reposRes] = await Promise.allSettled([
          api.get(`/userProfile?userId=${profileUserId}`),
          api.get(`/repo/user/${profileUserId}`),
        ]);

        if (profileRes.status === "fulfilled") {
          const data = profileRes.value.data;
          setUserDetails(data);
          setEditUsername(data.username || "");
          setEditEmail(data.email || "");
          const followersList = data.followers || [];
          setIsFollowing(
            Boolean(
              loggedInUserId &&
                followersList.some((f) => (typeof f === "string" ? f : f._id) === loggedInUserId)
            )
          );
        }

        if (reposRes.status === "fulfilled") {
          setUserRepos(reposRes.value.data.repositories || []);
        }
      } catch (err) {
        console.error("Cannot fetch user details:", err);
      }
    };
    fetchProfileData();
  }, [profileUserId, loggedInUserId]);

  const handleToggleFollow = async () => {
    if (!profileUserId || isOwnProfile) return;
    try {
      const res = await api.post(`/user/follow/${profileUserId}`);
      setIsFollowing(Boolean(res.data.following));
      setUserDetails((prev) => {
        const currentFollowers = prev.followers || [];
        const updatedFollowers = res.data.following
          ? [...currentFollowers, loggedInUserId]
          : currentFollowers.filter((f) => (typeof f === "string" ? f : f._id) !== loggedInUserId);
        return { ...prev, followers: updatedFollowers };
      });
    } catch (err) {
      console.error("Failed to toggle follow:", err);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg("");
    setSettingsErr("");
    try {
      const payload = {
        username: editUsername.trim(),
        email: editEmail.trim(),
      };
      if (editPassword) {
        payload.password = editPassword;
      }
      const res = await api.put("/updateProfile", payload);
      setUserDetails((prev) => ({ ...prev, ...res.data }));
      if (res.data.username) {
        localStorage.setItem("username", res.data.username);
      }
      setEditPassword("");
      setSettingsMsg("Profile updated successfully.");
    } catch (err) {
      setSettingsErr(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all your repositories? This cannot be undone.")) {
      return;
    }
    try {
      await api.delete("/deleteProfile");
      logout();
      navigate("/auth");
    } catch (err) {
      setSettingsErr(err.response?.data?.message || "Failed to delete account.");
    }
  };

  const starredList = Array.isArray(userDetails.starRepos) ? userDetails.starRepos : [];

  return (
    <>
      <Navbar />
      <div className="profile-tabs-bar">
        <nav className="profile-tabs" aria-label="Profile navigation">
        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <BookIcon size={16} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "repos" ? "active" : ""}`}
          onClick={() => setActiveTab("repos")}
        >
          <RepoIcon size={16} />
          <span>Repositories ({userRepos.length})</span>
        </button>

        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "starred" ? "active" : ""}`}
          onClick={() => setActiveTab("starred")}
        >
          <StarIcon size={16} />
          <span>Starred Repositories ({starredList.length})</span>
        </button>

        {isOwnProfile && (
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <GearIcon size={16} />
            <span>Settings</span>
          </button>
        )}
        </nav>
      </div>

      <div className="profile-page-wrapper">
        <div className="user-profile-section">
          <div className="profile-image">
            {(userDetails.username?.[0] || "U").toUpperCase()}
          </div>

          <div className="name">
            <h3>{userDetails.username}</h3>
          </div>

          {!isOwnProfile && (
            <button className="follow-btn" onClick={handleToggleFollow}>
              {isFollowing ? "Unfollow" : "Follow"}
            </button>
          )}

          <div className="follower">
            <p>{userDetails.followers?.length || 0} Followers</p>
            <p>{userDetails.followedUsers?.length || 0} Following</p>
          </div>
        </div>

        <div className="heat-map-section">
          {activeTab === "overview" && <HeatMapProfile repositories={userRepos} />}

          {activeTab === "repos" && (
            <div className="repo-card-wrapper">
              {userRepos.length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No repositories yet.</p>
              ) : (
                userRepos.map((repo) => (
                  <Link key={repo._id} to={`/repo/${repo._id}`} className="repo">
                    <div className="repo-name">{repo.name}</div>
                    <div className="description">{repo.description || "No description provided."}</div>
                  </Link>
                ))
              )}
            </div>
          )}

          {activeTab === "starred" && (
            <div className="repo-card-wrapper">
              {starredList.length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No starred repositories yet.</p>
              ) : (
                starredList.map((repo) => {
                  const repoId = typeof repo === "string" ? repo : repo._id;
                  const repoName = typeof repo === "string" ? repo : repo.name;
                  const repoDesc = typeof repo === "string" ? "" : repo.description;
                  return (
                    <Link key={repoId} to={`/repo/${repoId}`} className="repo">
                      <div className="repo-name">{repoName}</div>
                      <div className="description">{repoDesc || "Starred repository"}</div>
                    </Link>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "settings" && isOwnProfile && (
            <div className="profile-settings-card">
              <h3>Profile Settings</h3>
              <form onSubmit={handleSaveSettings} className="profile-settings-form">
                <div>
                  <label>Username</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Email</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>New Password (leave blank to keep current)</label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    minLength={8}
                    placeholder="At least 8 characters"
                  />
                </div>
                {settingsMsg && <div className="settings-success">{settingsMsg}</div>}
                {settingsErr && <div className="settings-error">{settingsErr}</div>}
                <button type="submit" disabled={savingSettings} className="save-settings-btn">
                  {savingSettings ? "Saving..." : "Save changes"}
                </button>
              </form>

              <div className="danger-zone">
                <h4>Danger Zone</h4>
                <p>Deleting your account permanently removes your profile, repositories, issues, and codespaces.</p>
                <button type="button" onClick={handleDeleteAccount} className="delete-account-btn">
                  Delete Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Profile;
