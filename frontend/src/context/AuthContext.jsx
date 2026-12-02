import React, { useState } from "react";
import { AuthContext } from "./useAuth";
import { disconnectSocket } from "../services/socket";

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem("userId"));

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    disconnectSocket();
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    setCurrentUser,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
