import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  apiKey: string;
  repoPath: string;
  setApiKey: (key: string) => void;
  setRepoPath: (path: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey:
        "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",
      repoPath: "",
      setApiKey: (key) => set({ apiKey: key }),
      setRepoPath: (path) => set({ repoPath: path }),
    }),
    {
      name: "devstudio-settings",
    }
  )
);
