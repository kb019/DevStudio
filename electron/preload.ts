import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  getEnvApiKey: () => ipcRenderer.invoke("get-env-api-key"),
  executeCommand: (command: string) =>
    ipcRenderer.invoke("execute-command", command),
  gitStatus: (repoPath: string) => ipcRenderer.invoke("git-status", repoPath),
  gitDiff: (repoPath: string) => ipcRenderer.invoke("git-diff", repoPath),
  gitCommit: (repoPath: string, message: string) =>
    ipcRenderer.invoke("git-commit", repoPath, message),
  gitLog: (repoPath: string, maxCount?: number) =>
    ipcRenderer.invoke("git-log", repoPath, maxCount),
  selectDirectory: () => ipcRenderer.invoke("select-directory"),

  // Docker methods
  dockerListContainers: (all?: boolean) =>
    ipcRenderer.invoke("docker-list-containers", all),
  dockerListImages: () => ipcRenderer.invoke("docker-list-images"),
  dockerStartContainer: (containerId: string) =>
    ipcRenderer.invoke("docker-start-container", containerId),
  dockerStopContainer: (containerId: string) =>
    ipcRenderer.invoke("docker-stop-container", containerId),
  dockerRemoveContainer: (containerId: string) =>
    ipcRenderer.invoke("docker-remove-container", containerId),
  dockerContainerLogs: (containerId: string) =>
    ipcRenderer.invoke("docker-container-logs", containerId),
  dockerContainerStats: (containerId: string) =>
    ipcRenderer.invoke("docker-container-stats", containerId),
  dockerInspectContainer: (containerId: string) =>
    ipcRenderer.invoke("docker-inspect-container", containerId),

  // File system methods
  readFile: (filePath: string) => ipcRenderer.invoke("read-file", filePath),
  readFileTail: (filePath: string, lines?: number) =>
    ipcRenderer.invoke("read-file-tail", filePath, lines),
  watchFile: (filePath: string) => ipcRenderer.invoke("watch-file", filePath),
  stopWatchingFile: () => ipcRenderer.invoke("stop-watching-file"),
  selectFile: () => ipcRenderer.invoke("select-file"),
  onFileChanged: (callback: (line: string) => void) => {
    ipcRenderer.on("file-changed", (_event, line) => callback(line));
  },

  // Code analysis methods
  listFiles: (dirPath: string, extension?: string) =>
    ipcRenderer.invoke("list-files", dirPath, extension),
});

export {};
