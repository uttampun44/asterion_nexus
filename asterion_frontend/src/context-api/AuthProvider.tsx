import React, { createContext, useContext, useState } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  token: string | null;
  user: AuthUser | null;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
}

export interface AuthUser {
  id: number | null;
  name: string;
  role: string | null;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('token')
  );
  const [user, setUser] = useState<AuthUser | null>(() => {
    const name = localStorage.getItem('userName');
    if (!name) return null;

    return {
      id: Number(localStorage.getItem('userId')) || null,
      name,
      role: localStorage.getItem('userRole'),
    };
  });

  const isAuthenticated = !!token;

  const login = (newToken: string, newUser: AuthUser) => {
    localStorage.setItem('token', newToken);
    if (newUser.id) {
      localStorage.setItem('userId', String(newUser.id));
    } else {
      localStorage.removeItem('userId');
    }
    localStorage.setItem('userName', newUser.name);
    if (newUser.role) {
      localStorage.setItem('userRole', newUser.role);
    } else {
      localStorage.removeItem('userRole');
    }
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};