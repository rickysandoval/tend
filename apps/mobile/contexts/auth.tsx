/**
 * Auth context for the Tend mobile app.
 *
 * Manages Supabase session lifecycle:
 * - Restores session from SecureStore on mount
 * - Listens to auth state changes
 * - Exposes signIn (Google OAuth), signOut, session, user, isLoading
 *
 * In __DEV__ mode, dev auth is used instead (local API + test token).
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import { makeRedirectUri } from "expo-auth-session";
import { supabase } from "@/lib/supabase";
import { setAuthToken, onUnauthorized } from "@/lib/api-client";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  /** Start Google OAuth sign-in flow */
  signIn: () => Promise<void>;
  /** Sign out and clear session */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  isLoading: true,
  signIn: async () => {},
  signOut: async () => {},
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Keep api-client token in sync with Supabase session.
  // AuthProvider is only mounted in Supabase auth mode — in dev-auth mode
  // the provider is skipped entirely (see _layout.tsx).
  useEffect(() => {
    setAuthToken(session?.access_token ?? null);
  }, [session]);

  // Restore session + subscribe to auth state changes
  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const {
          data: { session: restoredSession },
        } = await supabase.auth.getSession();

        if (mounted) {
          setSession(restoredSession);
        }
      } catch (err) {
        console.error("[auth] Failed to restore session:", err);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Handle 401 responses from the API — attempt session refresh, sign out if stale
  useEffect(() => {
    const unsubscribe = onUnauthorized(async () => {
      try {
        const { data, error } = await supabase.auth.refreshSession();
        if (error || !data.session) {
          // Refresh failed — session is truly expired, sign the user out
          console.warn("[auth] Token expired and refresh failed, signing out");
          await supabase.auth.signOut();
          setSession(null);
        }
        // If refresh succeeded, onAuthStateChange will pick up the new session
      } catch {
        // Last resort — clear everything
        setSession(null);
        setAuthToken(null);
      }
    });
    return unsubscribe;
  }, []);

  // ---- Sign in with Google via Supabase OAuth (PKCE flow) ----
  const signIn = useCallback(async () => {
    try {
      const redirectUrl = makeRedirectUri({ scheme: "tend" });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;
      if (!data?.url) throw new Error("No OAuth URL returned");

      // Open the browser for Google sign-in
      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectUrl
      );

      if (result.type === "success" && result.url) {
        // With PKCE flow, Supabase returns an authorization code (not tokens)
        const url = new URL(result.url);
        const code =
          url.searchParams.get("code") ||
          new URLSearchParams(url.hash?.substring(1)).get("code");

        if (code) {
          // Exchange the code for a session (PKCE verifier is stored internally)
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }
      }
    } catch (err) {
      console.error("[auth] Google sign-in failed:", err);
      throw err;
    }
  }, []);

  // ---- Sign out ----
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("[auth] Sign-out failed:", error);
      throw error;
    }
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      signIn,
      signOut,
    }),
    [session, isLoading, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
