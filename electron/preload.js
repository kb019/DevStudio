import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("electronAPI", {
    executeCommand: function (command) {
        return ipcRenderer.invoke("execute-command", command);
    },
    gitStatus: function (repoPath) { return ipcRenderer.invoke("git-status", repoPath); },
    gitDiff: function (repoPath) { return ipcRenderer.invoke("git-diff", repoPath); },
    gitCommit: function (repoPath, message) {
        return ipcRenderer.invoke("git-commit", repoPath, message);
    },
    gitLog: function (repoPath, maxCount) {
        return ipcRenderer.invoke("git-log", repoPath, maxCount);
    },
    selectDirectory: function () { return ipcRenderer.invoke("select-directory"); },
});
