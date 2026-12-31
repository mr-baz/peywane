import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = () => {
    localStorage.removeItem("jwtToken");
    localStorage.removeItem("user");
    setUser(null);
  };

  const isAuthenticated = () => {
    return Boolean(user && localStorage.getItem("jwtToken"));
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser && localStorage.getItem("jwtToken")) {
      setUser(JSON.parse(storedUser));
    } else {
      localStorage.removeItem("user");
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
