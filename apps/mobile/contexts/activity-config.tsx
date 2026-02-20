/**
 * Shared context for the thread-activity visualization config.
 *
 * The saved config is what the real visualization screens read.
 * The tune screen uses a local draft and only writes here on explicit save.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

import {
  DEFAULT_CONFIG,
  type ThreadActivityConfig,
} from "@/lib/thread-activity-weights";

const STORAGE_KEY = "tldr:vizConfig";

async function loadFromStorage(): Promise<ThreadActivityConfig | null> {
  try {
    let raw: string | null = null;
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      raw = localStorage.getItem(STORAGE_KEY);
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_KEY);
    }
    if (raw == null) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && "halfLifeDays" in parsed) {
      return { ...DEFAULT_CONFIG, ...parsed } as ThreadActivityConfig;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeToStorage(config: ThreadActivityConfig): Promise<void> {
  try {
    const value = JSON.stringify(config);
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, value);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, value);
    }
  } catch {
    // best-effort
  }
}

interface ActivityConfigContextValue {
  /** The persisted config that visualizations should use. Falls back to DEFAULT_CONFIG until storage loads. */
  config: ThreadActivityConfig;
  /** Persist a new config. Updates the context value and writes to storage. */
  save: (config: ThreadActivityConfig) => void;
  /** True once the initial load from storage has completed. */
  isLoaded: boolean;
}

const ActivityConfigContext = createContext<ActivityConfigContextValue>({
  config: DEFAULT_CONFIG,
  save: () => {},
  isLoaded: false,
});

export function ActivityConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ThreadActivityConfig>({ ...DEFAULT_CONFIG });
  const [isLoaded, setIsLoaded] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    loadFromStorage().then((saved) => {
      if (!mounted.current) return;
      if (saved) setConfig(saved);
      setIsLoaded(true);
    });
    return () => {
      mounted.current = false;
    };
  }, []);

  const save = useCallback((next: ThreadActivityConfig) => {
    setConfig(next);
    writeToStorage(next);
  }, []);

  return (
    <ActivityConfigContext.Provider value={{ config, save, isLoaded }}>
      {children}
    </ActivityConfigContext.Provider>
  );
}

export function useActivityConfig() {
  return useContext(ActivityConfigContext);
}
