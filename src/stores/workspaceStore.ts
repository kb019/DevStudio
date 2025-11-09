import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LogAnalysis, LogEntry } from "../types";
import type { DebugAnalysis } from "../services/claude";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  analysis?: DebugAnalysis;
}

interface ProactiveIssue {
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  suggestedAction: string;
}

interface WorkspaceState {
  // Log Analyzer State
  logAnalyzer: {
    filePath: string;
    logs: string;
    parsedLogs: LogEntry[];
    analysis: LogAnalysis | null;
    filter: "all" | "error" | "warning";
  };
  
  // SQL Query Builder State
  sqlQueryBuilder: {
    generatedSQL: string;
    selectedSchemaIndex: number;
  };

  // Command Builder State
  commandBuilder: {
    lastCommand: string;
    lastExplanation: string;
  };

  // Debug Assistant State
  debugAssistant: {
    messages: ChatMessage[];
    proactiveIssues: ProactiveIssue[];
    currentAnalysis: DebugAnalysis | null;
  };

  // Code Reviewer State
  codeReviewer: {
    selectedFile: string;
    code: string;
    review: any | null;
    improvement: string;
  };

  // Actions
  setLogAnalyzerState: (state: Partial<WorkspaceState["logAnalyzer"]>) => void;
  setSQLQueryBuilderState: (state: Partial<WorkspaceState["sqlQueryBuilder"]>) => void;
  setCommandBuilderState: (state: Partial<WorkspaceState["commandBuilder"]>) => void;
  setDebugAssistantState: (state: Partial<WorkspaceState["debugAssistant"]>) => void;
  setCodeReviewerState: (state: Partial<WorkspaceState["codeReviewer"]>) => void;
  clearLogAnalyzerState: () => void;
  clearDebugAssistantState: () => void;
  clearCodeReviewerState: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      // Initial states
      logAnalyzer: {
        filePath: "",
        logs: "",
        parsedLogs: [],
        analysis: null,
        filter: "all",
      },
      sqlQueryBuilder: {
        generatedSQL: "",
        selectedSchemaIndex: -1,
      },
      commandBuilder: {
        lastCommand: "",
        lastExplanation: "",
      },
      debugAssistant: {
        messages: [],
        proactiveIssues: [],
        currentAnalysis: null,
      },
      codeReviewer: {
        selectedFile: "",
        code: "",
        review: null,
        improvement: "",
      },

      // Actions
      setLogAnalyzerState: (state) =>
        set((prev) => ({
          logAnalyzer: { ...prev.logAnalyzer, ...state },
        })),
      
      setSQLQueryBuilderState: (state) =>
        set((prev) => ({
          sqlQueryBuilder: { ...prev.sqlQueryBuilder, ...state },
        })),

      setCommandBuilderState: (state) =>
        set((prev) => ({
          commandBuilder: { ...prev.commandBuilder, ...state },
        })),

      setDebugAssistantState: (state) =>
        set((prev) => ({
          debugAssistant: { ...prev.debugAssistant, ...state },
        })),

      setCodeReviewerState: (state) =>
        set((prev) => ({
          codeReviewer: { ...prev.codeReviewer, ...state },
        })),

      clearLogAnalyzerState: () =>
        set({
          logAnalyzer: {
            filePath: "",
            logs: "",
            parsedLogs: [],
            analysis: null,
            filter: "all",
          },
        }),

      clearDebugAssistantState: () =>
        set({
          debugAssistant: {
            messages: [],
            proactiveIssues: [],
            currentAnalysis: null,
          },
        }),

      clearCodeReviewerState: () =>
        set({
          codeReviewer: {
            selectedFile: "",
            code: "",
            review: null,
            improvement: "",
          },
        }),
    }),
    {
      name: "devstudio-workspace",
    }
  )
);
