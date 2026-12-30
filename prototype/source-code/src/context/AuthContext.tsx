import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { StaffRole } from '../../shared/types.ts';
import { api, ApiError } from '../lib/api.ts';
import {
  auth,
  onAuthStateChanged,
  signInWithGooglePopup,
  signOutStaff,
  type User,
} from '../lib/firebaseAuth.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  staffLoading: boolean;
  staffRole: StaffRole | null;
  staffEmail: string | null;
  accessDenied: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  authReady: false,
  staffLoading: false,
  staffRole: null,
  staffEmail: null,
  accessDenied: false,
  authError: null,
  signIn: async () => {},
  signOut: async () => {},
  getIdToken: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [staffEmail, setStaffEmail] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const checkStaffAccess = useCallback(async (user: User | null) => {
    if (!user) {
      setStaffRole(null);
      setStaffEmail(null);
      setAccessDenied(false);
      setAuthError(null);
      setStaffLoading(false);
      return;
    }

    setStaffLoading(true);
    setAuthError(null);
    try {
      const token = await user.getIdToken();
      const me = await api.getStaffMe(token);
      setStaffRole(me.role);
      setStaffEmail(me.email);
      setAccessDenied(false);
    } catch (err) {
      setStaffRole(null);
      setStaffEmail(user.email ?? null);
      if (err instanceof ApiError && err.status === 403) {
        setAccessDenied(true);
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to verify staff access.');
      }
    } finally {
      setStaffLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void checkStaffAccess(user);
    });
    return () => unsub();
  }, [checkStaffAccess]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutStaff();
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        staffLoading,
        staffRole,
        staffEmail,
        accessDenied,
        authError,
        signIn,
        signOut,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
