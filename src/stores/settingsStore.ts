import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  apiKey: string;
  repoPath: string;
  setApiKey: (key: string) => void;
  setRepoPath: (path: string) => void;
  loadApiKeyFromEnv: () => Promise<void>;
}

// Load API key from .env file via Electron
const loadEnvApiKey = async (): Promise<string> => {
  if (window.electronAPI?.getEnvApiKey) {
    return await window.electronAPI.getEnvApiKey();
  }
  return "";
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      apiKey: "",
      repoPath: "",
      setApiKey: (key) => set({ apiKey: key }),
      setRepoPath: (path) => set({ repoPath: path }),
      loadApiKeyFromEnv: async () => {
        const envKey = await loadEnvApiKey();
        if (envKey && !get().apiKey) {
          set({ apiKey: envKey });
        }
      },
    }),
    {
      name: "devstudio-settings",
    }
  )
);
