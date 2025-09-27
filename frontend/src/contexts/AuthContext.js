import { createContext, useState, useCallback, useEffect, useMemo } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [authUser, setAuthUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const isAuthenticated = useMemo(() => !!authUser, [authUser]);

  const makeRequest = useCallback(
    async (url, options = {}) => {
      setIsLoading(true);
      try {
        const headers = {
          "Content-Type": "application/json",
          ...options.headers,
        };

        if (authUser?.token) {
          headers["Authorization"] = `Bearer ${authUser.token}`;
        }

        const response = await fetch(url, {
          credentials: "include",
          ...options,
          headers,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || errorData.error || "Request failed");
        }

        return await response.json();
      } catch (err) {
        console.error("API request error:", err);
        setError(err.message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [authUser?.token]
  );

  const login = useCallback(
    async (email, password) => {
      try {
        const response = await makeRequest("http://localhost:5000/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });

        // ✅ Correct response structure
        const { user, token } = response;

        // Store in localStorage
        localStorage.setItem("authToken", token);
        localStorage.setItem("userData", JSON.stringify(user));

        setAuthUser({
          ...user,
          token,
        });

        return true;
      } catch (error) {
        setError(error.message);
        return false;
      }
    },
    [makeRequest]
  );

  const register = useCallback(
    async (email, password, fullName) => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await makeRequest("http://localhost:5000/register", {
          method: "POST",
          body: JSON.stringify({ email, password, fullName }),
        });

        setAuthUser({
          email: data.email,
          fullName: data.fullName,
        });
        return true;
      } catch (error) {
        setError(error.message);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [makeRequest]
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await makeRequest("http://localhost:5000/logout", {
        method: "POST",
      });
      localStorage.removeItem("authToken");
      localStorage.removeItem("userData");
      setAuthUser(null);
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [makeRequest]);

  // ✅ Restore from localStorage on app reload
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const userData = localStorage.getItem("userData");

    if (token && userData) {
      setAuthUser({
        ...JSON.parse(userData),
        token,
      });
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      authUser,
      isLoading,
      error,
      isAuthenticated,
      login,
      register,
      logout,
      setError,
      setAuthUser,
    }),
    [authUser, isLoading, error, isAuthenticated, login, register, logout]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};
