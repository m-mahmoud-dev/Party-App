import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, getAuthToken, removeAuthToken, setAuthToken } from '../api/client';

export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  numero_adhesion?: string;
  statut?: string;
  federation?: string | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  sessionVersion: number;
  login: (token: string, userData: User) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  sessionVersion: 0,
  login: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionVersion, setSessionVersion] = useState(0);

  const mapProfileToUser = (profile: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    statut: string;
    role?: { nom: string };
    membre?: { numero_adhesion?: string; federation?: string | null };
  }): User => ({
    id: profile.id,
    nom: profile.nom,
    prenom: profile.prenom,
    email: profile.email,
    role: profile.role?.nom ?? 'MEMBRE',
    numero_adhesion: profile.membre?.numero_adhesion,
    statut: profile.statut,
    federation: profile.membre?.federation ?? null,
  });

  useEffect(() => {
    let isActive = true;

    const loadSession = async () => {
      try {
        const token = await getAuthToken();
        if (!token) {
          if (isActive) {
            setUser(null);
          }
          return;
        }

        const profile = await apiClient<{
          id: number;
          nom: string;
          prenom: string;
          email: string;
          statut: string;
          role?: { nom: string };
          membre?: { numero_adhesion?: string; federation?: string | null };
        }>('/profile');

        if (isActive) {
          setUser(mapProfileToUser(profile));
        }
      } catch (e) {
        console.error(e);
        await removeAuthToken();
        if (isActive) {
          setUser(null);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    loadSession();

    return () => {
      isActive = false;
    };
  }, []);

  const login = async (token: string, userData: User) => {
    await setAuthToken(token);
    setUser(userData);
    setSessionVersion((current) => current + 1);
    setIsLoading(false);
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await apiClient<{ message: string }>('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error(error);
    } finally {
      setUser(null);
      await removeAuthToken();
    }
    setSessionVersion((current) => current + 1);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, sessionVersion, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
