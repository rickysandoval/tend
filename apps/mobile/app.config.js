/**
 * Expo app configuration for Tend.
 *
 * Environment variables (set via eas.json env or shell):
 *  - EXPO_PUBLIC_API_URL        — Production API base URL
 *  - EXPO_PUBLIC_SUPABASE_URL   — Production Supabase URL
 *  - EXPO_PUBLIC_SUPABASE_ANON_KEY — Supabase anon key (safe for client)
 *  - EXPO_PUBLIC_USE_SUPABASE_AUTH — Set to "true" to test Supabase auth in dev
 *
 * In local dev (no env vars set), falls back to localhost defaults.
 */

const IS_DEV = process.env.APP_VARIANT === "development";

/** @type {import('expo/config').ExpoConfig} */
const config = {
  name: IS_DEV ? "Tend (Dev)" : "Tend",
  slug: "tldr",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "tend",
  icon: "./assets/icon.png",
  newArchEnabled: true,
  android: {
    edgeToEdgeEnabled: true,
    package: "com.rickysan.tend",
    softwareKeyboardLayoutMode: "resize",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#ede3d4",
    },
  },
  ios: {
    bundleIdentifier: "com.rickysan.tend",
    supportsTablet: true,
    icon: "./assets/icon.png",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  web: {
    bundler: "metro",
    output: "static",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "@react-native-community/datetimepicker",
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl:
      process.env.EXPO_PUBLIC_API_URL || "http://localhost:3001",
    supabaseUrl:
      process.env.EXPO_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321",
    supabaseAnonKey:
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
    useSupabaseAuth:
      process.env.EXPO_PUBLIC_USE_SUPABASE_AUTH || "",
    eas: {
      projectId: "79556edb-1afe-43c7-9363-856023e0eeea",
    },
  },
};

export default { expo: config };
