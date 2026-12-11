import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

function readSavedUser() {
  if (!sessionStorage.getItem("token")) return null;

  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser);

  function signIn(token, account) {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("user", JSON.stringify(account));
    setUser(account);
  }

  function signOut() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return auth;
}