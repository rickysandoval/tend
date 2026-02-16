/**
 * Resolve localhost URLs to the dev machine's LAN host when running in Expo Go
 * on a physical device. On device, "localhost" is the device itself, so API and
 * Supabase must use the machine's IP (same host as the Metro bundler).
 *
 * Only used in __DEV__. Web keeps using localhost.
 */

import Constants from "expo-constants";

const LOCALHOST_PATTERN = /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?/;

function getDevMachineHost(): string | null {
  if (!__DEV__) return null;
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri || typeof hostUri !== "string") return null;
  const match = hostUri.match(/(?:.*:\/\/)?([^:/]+)/);
  return match ? match[1] : null;
}

/**
 * If baseUrl is http(s)://localhost or 127.0.0.1 with optional port, and we're
 * in dev with a known dev host (e.g. from Expo Go on device), return the same
 * URL with the host replaced by the dev machine's host. Otherwise return baseUrl.
 */
export function resolveLocalhostUrl(baseUrl: string): string {
  const devHost = getDevMachineHost();
  if (!devHost || devHost === "localhost" || devHost === "127.0.0.1") {
    return baseUrl;
  }
  const match = baseUrl.match(LOCALHOST_PATTERN);
  if (!match) return baseUrl;
  const [, protocol, , port = ""] = match;
  return `${protocol}${devHost}${port}`;
}
