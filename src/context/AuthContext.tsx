import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/core/lib/supabase';
import { UniProfile } from '@/core/types/database.types';
import { authService, SignUpPayload } from '@/services/auth.service';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UniProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    payload: SignUpPayload
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UniProfile,
        | 'full_name'
        | 'university'
        | 'career'
        | 'semester'
        | 'grading_scale'
        | 'passing_grade'
      >
    >
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UniProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadUserProfile = async (currentUser: User) => {
    try {
      const meta = currentUser.user_metadata || {};
      const loaded = await authService.ensureProfile(currentUser.id, {
        full_name:
          meta.full_name || currentUser.email?.split('@')[0] || 'Estudiante',
        university: meta.university || 'Universidad',
        career: meta.career || 'Ingeniería',
        semester: meta.semester || '2026-2',
      });
      setProfile(loaded);
    } catch (err) {
      console.error('Error loading student profile:', err);
    }
  };

  useEffect(() => {
    let mounted = true;

    authService
      .getCurrentSession()
      .then(async (initialSession) => {
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user) {
          await loadUserProfile(initialSession.user);
        }
      })
      .catch((err) => {
        console.error('Session initialization error:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        loadUserProfile(newSession.user);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { session: newSession, user: signedUser } = await authService.signIn(
      email,
      password
    );
    setSession(newSession);
    setUser(signedUser);
    if (signedUser) {
      await loadUserProfile(signedUser);
    }
  };

  const signUp = async (
    payload: SignUpPayload
  ): Promise<{ needsEmailConfirmation: boolean }> => {
    const { session: newSession, user: createdUser } =
      await authService.signUp(payload);

    if (newSession && createdUser) {
      setSession(newSession);
      setUser(createdUser);
      await loadUserProfile(createdUser);
      return { needsEmailConfirmation: false };
    }

    return { needsEmailConfirmation: true };
  };

  const signOut = async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (
    updates: Partial<
      Pick<
        UniProfile,
        | 'full_name'
        | 'university'
        | 'career'
        | 'semester'
        | 'grading_scale'
        | 'passing_grade'
      >
    >
  ) => {
    if (!user) return;
    const updated = await authService.updateProfile(user.id, updates);
    setProfile(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return ctx;
}
