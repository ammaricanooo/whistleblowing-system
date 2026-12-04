"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  getFirebaseAuth,
  getGoogleProvider,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { ensureUserProfile, getUserProfile } from "@/lib/wbs-service";
import type { UserProfile } from "@/types/wbs";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  isStaff: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  ensureAnonymousAuth: () => Promise<User>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);

  const loadProfile = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      return;
    }
    if (firebaseUser.isAnonymous) {
      setProfile({
        uid: firebaseUser.uid,
        email: null,
        displayName: "Pelapor Anonim",
        role: "pelapor",
        createdAt: new Date().toISOString(),
      });
      return;
    }
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        setProfile(existing);
      } else {
        const created = await ensureUserProfile(firebaseUser);
        setProfile(created);
      }
    } catch {
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? null,
        displayName: firebaseUser.displayName ?? "Pelapor",
        role: "pelapor",
        createdAt: new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    if (!configured) {
      return;
    }
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await loadProfile(nextUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [configured, loadProfile]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await ensureUserProfile(cred.user);
  }, []);

  const registerEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const auth = getFirebaseAuth();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      const created = await ensureUserProfile(cred.user);
      setProfile(created);
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    const cred = await signInWithPopup(auth, getGoogleProvider());
    const created = await ensureUserProfile(cred.user);
    setProfile(created);
  }, []);

  const ensureAnonymousAuth = useCallback(async (): Promise<User> => {
    const auth = getFirebaseAuth();
    if (auth.currentUser) {
      return auth.currentUser;
    }
    const cred = await signInAnonymously(auth);
    return cred.user;
  }, []);

  const signOut = useCallback(async () => {
    if (!configured) return;
    const auth = getFirebaseAuth();
    await firebaseSignOut(auth);
    setProfile(null);
  }, [configured]);

  const refreshProfile = useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const isStaff =
    profile?.role === "admin" || profile?.role === "verifikator";

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured,
        isStaff,
        signInEmail,
        registerEmail,
        signInWithGoogle,
        ensureAnonymousAuth,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
