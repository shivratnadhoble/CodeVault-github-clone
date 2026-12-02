import React, { useEffect } from "react";
import { Navigate, useLocation, useNavigate, useRoutes } from "react-router-dom";

// Pages List
import Dashboard from "../pages/dashboard/Dashboard";
import Profile from "../pages/profile/Profile";
import Login from "../pages/auth/Login";
import Signup from "../pages/auth/Signup";
import CreateRepo from "../pages/repos/CreateRepo";
import RepoList from "../pages/repos/RepoList";
import RepoDetail from "../pages/repos/RepoDetail";

import PullRequests from "../pages/pulls/PullRequests";
import Issues from "../pages/issues/Issues";
import Codespaces from "../pages/codespaces/Codespaces";
import Marketplace from "../pages/marketplace/Marketplace";
import Explore from "../pages/explore/Explore";

// Auth Context
import { useAuth } from "../context/useAuth";

const ProjectRoutes = () => {
  const { currentUser, setCurrentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const userIdFromStorage = localStorage.getItem("userId");
    const tokenFromStorage = localStorage.getItem("token");
    const isAuthenticated = Boolean(userIdFromStorage && tokenFromStorage);

    if (isAuthenticated && !currentUser) {
      setCurrentUser(userIdFromStorage);
    }

    const publicRoutes = ["/auth", "/signup"];
    if (!isAuthenticated && !publicRoutes.includes(location.pathname)) {
      navigate("/auth", { replace: true });
    }

    if (isAuthenticated && publicRoutes.includes(location.pathname)) {
      navigate("/", { replace: true });
    }
  }, [currentUser, location.pathname, navigate, setCurrentUser]);

  const element = useRoutes([
    { path: "/", element: <Dashboard /> },
    { path: "/auth", element: <Login /> },
    { path: "/signup", element: <Signup /> },
    { path: "/profile", element: <Profile /> },
    { path: "/profile/:id", element: <Profile /> },
    { path: "/create", element: <CreateRepo /> },
    { path: "/repo", element: <RepoList /> },
    { path: "/repo/:id", element: <RepoDetail /> },
    { path: "/pulls", element: <PullRequests /> },
    { path: "/issues", element: <Issues /> },
    { path: "/codespaces", element: <Codespaces /> },
    { path: "/marketplace", element: <Marketplace /> },
    { path: "/explore", element: <Explore /> },
    { path: "*", element: <Navigate to="/" replace /> },
  ]);

  return element;
};

export default ProjectRoutes;
