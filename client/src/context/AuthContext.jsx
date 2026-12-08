import { createContext, useCallback, useContext, useEffect, useState } from "react";
import apiClient from "../api/client";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("qubenix_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem("qubenix_token");
    localStorage.removeItem("qubenix_user");
    setUser(null);
  }, []);

  const syncUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem("qubenix_user", JSON.stringify(nextUser));
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem("qubenix_token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await apiClient.get("/auth/me");
      const currentUser = data?.data?.user || null;
      syncUser(currentUser);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession, syncUser]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      toast.error("Session expired. Please sign in again.");
    };
    window.addEventListener("qubenix:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("qubenix:unauthorized", handleUnauthorized);
  }, [clearSession]);

  const login = async (email, password) => {
    const { data } = await apiClient.post("/auth/login", { email, password });
    const { token, user: loggedInUser } = data.data;
    localStorage.setItem("qubenix_token", token);
    syncUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Ignore network errors on logout and clear local session anyway
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser: fetchCurrentUser,
        setUser: syncUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
