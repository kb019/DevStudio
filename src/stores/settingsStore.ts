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
      apiKey: "",
      repoPath: "",
      setApiKey: (key) => set({ apiKey: key }),
      setRepoPath: (path) => set({ repoPath: path }),
    }),
    {
      name: "devstudio-settings",
    }
  )
);
