import { useState, useEffect } from "react";
import { GitBranch, RefreshCw, Sparkles, FolderOpen } from "lucide-react";
import { generateCommitMessage } from "../services/claude";
import { useSettingsStore } from "../stores/settingsStore";
import { useDebugContextStore } from "../stores/debugContextStore";
import type { GitStatus } from "../types";

export default function GitManager() {
  const { repoPath, setRepoPath } = useSettingsStore();
  const { addRecentCommit, addTimelineEvent } = useDebugContextStore();
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [commitMessage, setCommitMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const selectRepo = async () => {
    const path = await window.electronAPI.selectDirectory();
    if (path) {
      setRepoPath(path);
      loadStatus(path);
    }
  };

  const loadStatus = async (path?: string) => {
    const targetPath = path || repoPath;
    if (!targetPath) return;

    setIsLoading(true);
    const result = await window.electronAPI.gitStatus(targetPath);
    if (result.success && result.data) {
      setStatus(result.data);
    } else {
      alert("Error: " + result.error);
    }
    setIsLoading(false);
  };

  const generateMessage = async () => {
    if (!repoPath) return;

    setIsGenerating(true);
    try {
      const diffResult = await window.electronAPI.gitDiff(repoPath);
      if (diffResult.success && diffResult.data) {
        const message = await generateCommitMessage(
          diffResult.data,
          status?.staged || []
        );
        setCommitMessage(message);
      }
    } catch (error: any) {
      alert("Failed to generate message: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const commit = async () => {
    if (!commitMessage.trim() || !repoPath) return;

    try {
      const result = await window.electronAPI.gitCommit(
        repoPath,
        commitMessage
      );
      if (result.success) {
        // Add to debug context
        addRecentCommit({
          hash: "pending", // We don't have the hash yet
          message: commitMessage,
          timestamp: new Date(),
        });

        addTimelineEvent({
          type: "git",
          timestamp: new Date(),
          title: "Git Commit",
          description: commitMessage,
          severity: "info",
          metadata: { files: status?.staged || [] },
        });

        setCommitMessage("");
        await loadStatus();
        alert("Committed successfully!");
      } else {
        alert("Commit failed: " + result.error);
      }
    } catch (error: any) {
      alert("Commit failed: " + error.message);
    }
  };

  useEffect(() => {
    if (repoPath) {
      loadStatus();
    }
  }, []);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <GitBranch className="w-8 h-8 text-blue-500" />
          <div>
            <h1 className="text-2xl font-bold">Git Manager</h1>
            {status && (
              <p className="text-sm text-gray-500">Branch: {status.current}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={selectRepo}
            className="p-2 hover:bg-gray-100 rounded-lg transition flex items-center gap-2"
          >
            <FolderOpen className="w-5 h-5" />
            <span className="text-sm">Select Repo</span>
          </button>
          <button
            onClick={() => loadStatus()}
            disabled={!repoPath || isLoading}
            className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {!repoPath && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <p className="text-blue-800 mb-4">No repository selected</p>
          <button
            onClick={selectRepo}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Select Repository
          </button>
        </div>
      )}

      {repoPath && (
        <>
          {/* Repo Path */}
          <div className="bg-gray-50 border rounded-lg p-3 mb-4 text-sm text-gray-600">
            📁 {repoPath}
          </div>

          {/* Changed Files */}
          <div className="bg-white rounded-lg shadow-sm border p-4 mb-4">
            <h2 className="font-semibold mb-3">Changed Files</h2>
            {!status || status.files.length === 0 ? (
              <p className="text-gray-500 text-sm">No changes</p>
            ) : (
              <div className="space-y-2">
                {status.files.map((file, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded"
                  >
                    <span className="text-sm font-mono flex-1">
                      {file.path}
                    </span>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        file.index === "M" || file.working_dir === "M"
                          ? "bg-yellow-100 text-yellow-800"
                          : file.index === "A"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {file.index || file.working_dir}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Commit Message */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Commit Message</h2>
              <button
                onClick={generateMessage}
                disabled={isGenerating || !status?.staged.length}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? "Generating..." : "AI Generate"}
              </button>
            </div>

            <textarea
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Enter commit message..."
              className="w-full p-3 border rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={4}
            />

            <div className="flex gap-2 mt-3">
              <button
                onClick={commit}
                disabled={!commitMessage.trim()}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Commit
              </button>
              <button
                onClick={() => setCommitMessage("")}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
              >
                Clear
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
