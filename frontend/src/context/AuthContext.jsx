import { createContext, useCallback, useContext, useState } from 'react';
const AuthContext = createContext(null);
const empty = { customer: null, token: null, role: null };
const key = 'swiftparcel.auth';

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key)) || empty;
    } catch {
      return empty;
    }
  });

  function login({ customer, token, role }) {
    const session = { customer, token, role };
    sessionStorage.setItem(key, JSON.stringify(session));
    setAuth(session);
  }

  const logout = useCallback(() => {
    sessionStorage.removeItem(key);
    setAuth(empty);
  }, []);

  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
