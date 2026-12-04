import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("pizzacraft_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("pizzacraft_token"));
  const [pendingOrderItems, setPendingOrderItems] = useState([]);

  function loginSession(nextToken, nextUser) {
    localStorage.setItem("pizzacraft_token", nextToken);
    localStorage.setItem("pizzacraft_user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }

  function logoutSession() {
    localStorage.removeItem("pizzacraft_token");
    localStorage.removeItem("pizzacraft_user");
    setToken(null);
    setUser(null);
    setPendingOrderItems([]);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loginSession,
        logoutSession,
        pendingOrderItems,
        setPendingOrderItems,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
