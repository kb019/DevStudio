import { create } from "zustand";

export interface TimelineEvent {
  id: string;
  timestamp: Date;
  type: "git" | "log" | "code" | "docker" | "error";
  title: string;
  description: string;
  severity: "info" | "warning" | "error" | "critical";
  metadata?: Record<string, any>;
  relatedFiles?: string[];
  relatedCommits?: string[];
}

export interface DebugContext {
  // Current debugging session
  activeIssue: string | null;

  // Timeline of events
  timeline: TimelineEvent[];

  // Context from different tools
  recentLogs: string[];
  recentCommits: Array<{ hash: string; message: string; timestamp: Date }>;
  openFiles: string[];
  dockerContainers: Array<{ id: string; name: string; state: string }>;

  // AI analysis cache
  analysisCache: Map<string, any>;

  // Suggestions from AI
  suggestions: Array<{
    id: string;
    message: string;
    action: () => void;
    priority: "low" | "medium" | "high";
  }>;
}

interface DebugContextState extends DebugContext {
  // Actions
  setActiveIssue: (issue: string | null) => void;
  addTimelineEvent: (event: Omit<TimelineEvent, "id">) => void;
  clearTimeline: () => void;
  addRecentLog: (log: string) => void;
  addRecentCommit: (commit: {
    hash: string;
    message: string;
    timestamp: Date;
  }) => void;
  addOpenFile: (file: string) => void;
  updateDockerContainers: (
    containers: Array<{ id: string; name: string; state: string }>
  ) => void;
  cacheAnalysis: (key: string, data: any) => void;
  getAnalysis: (key: string) => any;
  addSuggestion: (
    suggestion: Omit<DebugContextState["suggestions"][0], "id">
  ) => void;
  clearSuggestions: () => void;
  reset: () => void;
}

export const useDebugContextStore = create<DebugContextState>((set, get) => ({
  activeIssue: null,
  timeline: [],
  recentLogs: [],
  recentCommits: [],
  openFiles: [],
  dockerContainers: [],
  analysisCache: new Map(),
  suggestions: [],

  setActiveIssue: (issue) => set({ activeIssue: issue }),

  addTimelineEvent: (event) => {
    const newEvent: TimelineEvent = {
      ...event,
      id: `${Date.now()}-${Math.random()}`,
    };
    set((state) => ({
      timeline: [...state.timeline, newEvent].sort(
        (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
      ),
    }));
  },

  clearTimeline: () => set({ timeline: [] }),

  addRecentLog: (log) =>
    set((state) => ({
      recentLogs: [log, ...state.recentLogs].slice(0, 100), // Keep last 100
    })),

  addRecentCommit: (commit) =>
    set((state) => ({
      recentCommits: [commit, ...state.recentCommits].slice(0, 20), // Keep last 20
    })),

  addOpenFile: (file) =>
    set((state) => ({
      openFiles: Array.from(new Set([file, ...state.openFiles])).slice(0, 10),
    })),

  updateDockerContainers: (containers) => set({ dockerContainers: containers }),

  cacheAnalysis: (key, data) => {
    const cache = get().analysisCache;
    cache.set(key, data);
    set({ analysisCache: new Map(cache) });
  },

  getAnalysis: (key) => get().analysisCache.get(key),

  addSuggestion: (suggestion) => {
    const newSuggestion = {
      ...suggestion,
      id: `suggestion-${Date.now()}-${Math.random()}`,
    };
    set((state) => ({
      suggestions: [newSuggestion, ...state.suggestions],
    }));
  },

  clearSuggestions: () => set({ suggestions: [] }),

  reset: () =>
    set({
      activeIssue: null,
      timeline: [],
      recentLogs: [],
      recentCommits: [],
      openFiles: [],
      dockerContainers: [],
      analysisCache: new Map(),
      suggestions: [],
    }),
}));
