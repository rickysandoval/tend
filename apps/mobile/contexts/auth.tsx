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
import { Platform } from "react-native";
import type { Session, User } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { makeRedirectUri } from "expo-auth-session";
import { supabase } from "@/lib/supabase";
import { setAuthToken, onUnauthorized } from "@/lib/api-client";

// Required for web — closes the auth popup when the redirect comes back.
WebBrowser.maybeCompleteAuthSession();

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  /** Start Google OAuth sign-in flow */
  signIn: () => Promise<void>;
  /** Email/password sign-in fallback */
  signInWithPassword: (email: string, password: string) => Promise<void>;
  /** Email/password registration — throws on error, resolves when confirmation email is sent */
  signUp: (email: string, password: string) => Promise<void>;
  /** Sign out and clear session */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  isLoading: true,
  signIn: async () => {},
  signInWithPassword: async () => {},
  signUp: async () => {},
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

  // Helper: update both the api-client token and React state in one call.
  // Setting the token BEFORE setSession ensures it's available by the time
  // the re-render mounts tab screens and their queries fire.
  function updateSession(s: Session | null) {
    setAuthToken(s?.access_token ?? null);
    setSession(s);
  }

  // Restore session + subscribe to auth state changes
  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const {
          data: { session: restoredSession },
        } = await supabase.auth.getSession();

        if (mounted) {
          updateSession(restoredSession);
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
        updateSession(newSession);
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
          updateSession(null);
        }
        // If refresh succeeded, onAuthStateChange will pick up the new session
      } catch {
        // Last resort — clear everything
        updateSession(null);
      }
    });
    return unsubscribe;
  }, []);

  // ---- Extract auth code from a URL and exchange it for a session ----
  const exchangeCodeFromUrl = useCallback(async (urlString: string) => {
    try {
      const url = new URL(urlString);
      const code =
        url.searchParams.get("code") ||
        new URLSearchParams(url.hash?.substring(1)).get("code");

      if (code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          console.error("[auth] Code exchange failed:", exchangeError);
        }
      }
    } catch (err) {
      console.error("[auth] Failed to extract/exchange code:", err);
    }
  }, []);

  // On native, listen for deep links as a fallback in case
  // openAuthSessionAsync doesn't capture the redirect.
  useEffect(() => {
    if (Platform.OS === "web") return;

    const subscription = Linking.addEventListener("url", (event) => {
      if (event.url.includes("code=")) {
        exchangeCodeFromUrl(event.url);
      }
    });

    return () => subscription.remove();
  }, [exchangeCodeFromUrl]);

  // ---- Sign in with Google via Supabase OAuth (PKCE flow) ----
  const signIn = useCallback(async () => {
    try {
      // On native use custom scheme, on web use current origin.
      const redirectUrl = makeRedirectUri({ native: "tend://" });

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
        await exchangeCodeFromUrl(result.url);
      }
      // On native, if result.type is "dismiss", the deep link listener
      // above will handle the code exchange as a fallback.
    } catch (err) {
      console.error("[auth] Google sign-in failed:", err);
      throw err;
    }
  }, [exchangeCodeFromUrl]);

  // ---- Email/password fallback (temporary auth path) ----
  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    if (!normalizedEmail || !normalizedPassword) {
      throw new Error("Email and password are required");
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: normalizedPassword,
    });

    if (error) {
      console.error("[auth] Email/password sign-in failed:", error);
      throw error;
    }

    if (data.session) {
      updateSession(data.session);
    }
  }, []);

  // ---- Sign up with email/password ----
  const signUp = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    if (!normalizedEmail || !normalizedPassword) {
      throw new Error("Email and password are required");
    }

    const { error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: normalizedPassword,
    });

    if (error) {
      console.error("[auth] Sign-up failed:", error);
      throw error;
    }
    // Email confirmation is enabled — no session yet. Caller handles the UI.
  }, []);

  // ---- Sign out ----
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("[auth] Sign-out failed:", error);
      throw error;
    }
    updateSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      signIn,
      signInWithPassword,
      signUp,
      signOut,
    }),
    [session, isLoading, signIn, signInWithPassword, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
