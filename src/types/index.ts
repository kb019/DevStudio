// Existing types...
export interface GitStatus {
  current: string;
  files: Array<{
    path: string;
    index: string;
    working_dir: string;
  }>;
  staged: string[];
  modified: string[];
  not_added: string[];
}

export interface CommandResult {
  success: boolean;
  output?: string;
  error?: string;
}

// New Docker types
export interface DockerContainer {
  Id: string;
  Names: string[];
  Image: string;
  State: string;
  Status: string;
  Ports: Array<{
    PrivatePort: number;
    PublicPort?: number;
    Type: string;
  }>;
  Created: number;
}

export interface DockerImage {
  Id: string;
  RepoTags: string[];
  Created: number;
  Size: number;
}

export interface DockerStats {
  cpu_stats: {
    cpu_usage: {
      total_usage: number;
    };
    system_cpu_usage: number;
  };
  memory_stats: {
    usage: number;
    limit: number;
  };
}

// Log Analysis types
export interface LogEntry {
  timestamp?: string;
  level?: string;
  message: string;
  raw: string;
}

export interface LogAnalysis {
  summary: string;
  errorCount: number;
  warningCount: number;
  insights: string[];
  recommendations: string[];
}

// Code Review types
export interface CodeIssue {
  line: number;
  severity: "error" | "warning" | "info";
  category: string;
  message: string;
  suggestion?: string;
}

export interface CodeReview {
  summary: string;
  score: number;
  issues: CodeIssue[];
  improvements: string[];
  securityIssues: CodeIssue[];
  performanceIssues: CodeIssue[];
}

export interface ElectronAPI {
  getEnvApiKey: () => Promise<string>;
  executeCommand: (command: string) => Promise<CommandResult>;
  gitStatus: (
    repoPath: string
  ) => Promise<{ success: boolean; data?: GitStatus; error?: string }>;
  gitDiff: (
    repoPath: string
  ) => Promise<{ success: boolean; data?: string; error?: string }>;
  gitCommit: (
    repoPath: string,
    message: string
  ) => Promise<{ success: boolean; error?: string }>;
  gitLog: (
    repoPath: string,
    maxCount?: number
  ) => Promise<{ success: boolean; data?: any; error?: string }>;
  selectDirectory: () => Promise<string>;

  // Docker
  dockerListContainers: (
    all?: boolean
  ) => Promise<{ success: boolean; data?: DockerContainer[]; error?: string }>;
  dockerListImages: () => Promise<{
    success: boolean;
    data?: DockerImage[];
    error?: string;
  }>;
  dockerStartContainer: (
    containerId: string
  ) => Promise<{ success: boolean; error?: string }>;
  dockerStopContainer: (
    containerId: string
  ) => Promise<{ success: boolean; error?: string }>;
  dockerRemoveContainer: (
    containerId: string
  ) => Promise<{ success: boolean; error?: string }>;
  dockerContainerLogs: (
    containerId: string
  ) => Promise<{ success: boolean; data?: string; error?: string }>;
  dockerContainerStats: (
    containerId: string
  ) => Promise<{ success: boolean; data?: DockerStats; error?: string }>;
  dockerInspectContainer: (
    containerId: string
  ) => Promise<{ success: boolean; data?: any; error?: string }>;

  // File System
  readFile: (
    filePath: string
  ) => Promise<{ success: boolean; data?: string; error?: string }>;
  readFileTail: (
    filePath: string,
    lines?: number
  ) => Promise<{ success: boolean; data?: string; error?: string }>;
  watchFile: (
    filePath: string
  ) => Promise<{ success: boolean; error?: string }>;
  stopWatchingFile: () => Promise<{ success: boolean }>;
  selectFile: () => Promise<string>;
  onFileChanged: (callback: (line: string) => void) => void;

  // Code Analysis
  listFiles: (
    dirPath: string,
    extension?: string
  ) => Promise<{ success: boolean; data?: string[]; error?: string }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
