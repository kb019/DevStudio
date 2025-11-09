import { useState, useEffect } from "react";
import {
  FileCode,
  FolderOpen,
  Sparkles,
  AlertTriangle,
  Info,
  XCircle,
} from "lucide-react";
import Editor from "@monaco-editor/react";
import {
  reviewCode,
  suggestCodeImprovement,
  isClaudeInitialized,
} from "../services/claude";
import { useSettingsStore } from "../stores/settingsStore";
import { useDebugContextStore } from "../stores/debugContextStore";
import { useWorkspaceStore } from "../stores/workspaceStore";
import type { CodeReview, CodeIssue } from "../types";

export default function CodeReviewer() {
  const { repoPath, apiKey } = useSettingsStore();
  const { addOpenFile, addTimelineEvent } = useDebugContextStore();
  const { codeReviewer, setCodeReviewerState } = useWorkspaceStore();
  
  // Initialize from persisted state
  const [selectedFile, setSelectedFile] = useState(codeReviewer.selectedFile);
  const [code, setCode] = useState(codeReviewer.code);
  const [review, setReview] = useState<CodeReview | null>(codeReviewer.review);
  const [isReviewing, setIsReviewing] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<CodeIssue | null>(null);
  const [improvement, setImprovement] = useState(codeReviewer.improvement);
  const [isGenerating, setIsGenerating] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [claudeInitialized, setClaudeInitialized] = useState(
    isClaudeInitialized()
  );

  // Re-check Claude initialization when API key changes
  useEffect(() => {
    setClaudeInitialized(isClaudeInitialized());
  }, [apiKey]);

  // Persist state changes
  useEffect(() => {
    setCodeReviewerState({
      selectedFile,
      code,
      review,
      improvement,
    });
  }, [selectedFile, code, review, improvement, setCodeReviewerState]);

  const loadFiles = async () => {
    if (!repoPath) {
      alert("Please select a repository in Git Manager first");
      return;
    }

    const result = await window.electronAPI.listFiles(repoPath);
    if (result.success && result.data) {
      // Filter for common code files
      const codeFiles = result.data.filter((f) =>
        /\.(js|ts|jsx|tsx|py|java|go|rb|php|cs|cpp|c|h)$/.test(f)
      );
      setFiles(codeFiles);
    }
  };

  const selectFile = async (filePath: string) => {
    setSelectedFile(filePath);
    addOpenFile(filePath); // Add to debug context

    const result = await window.electronAPI.readFile(filePath);
    if (result.success && result.data) {
      setCode(result.data);
      setReview(null);
      setImprovement("");
    }
  };

  const reviewCurrentCode = async () => {
    if (!code || !selectedFile) return;

    setIsReviewing(true);
    try {
      const extension = selectedFile.split(".").pop() || "txt";
      const languageMap: { [key: string]: string } = {
        js: "javascript",
        ts: "typescript",
        jsx: "javascript",
        tsx: "typescript",
        py: "python",
        rb: "ruby",
        java: "java",
        go: "go",
        php: "php",
        cs: "csharp",
        cpp: "cpp",
        c: "c",
      };
      const language = languageMap[extension] || extension;
      const fileName = selectedFile.split("/").pop() || selectedFile;

      const result = await reviewCode(code, language, fileName);
      setReview(result);

      // Add code review issues to timeline
      const criticalIssues = result.issues.filter(
        (i) => i.severity === "error"
      );
      if (criticalIssues.length > 0) {
        addTimelineEvent({
          type: "code",
          timestamp: new Date(),
          title: `Code Review: ${fileName}`,
          description: `Found ${criticalIssues.length} critical issues`,
          severity: "error",
          relatedFiles: [selectedFile],
          metadata: { score: result.score, issues: criticalIssues.length },
        });
      }
    } catch (error: any) {
      alert("Error reviewing code: " + error.message);
    }
    setIsReviewing(false);
  };

  const generateImprovement = async (issue: CodeIssue) => {
    setSelectedIssue(issue);
    setIsGenerating(true);

    try {
      const extension = selectedFile.split(".").pop() || "txt";
      const languageMap: { [key: string]: string } = {
        js: "javascript",
        ts: "typescript",
        jsx: "javascript",
        tsx: "typescript",
        py: "python",
      };
      const language = languageMap[extension] || extension;

      // Get code around the issue
      const lines = code.split("\n");
      const start = Math.max(0, issue.line - 5);
      const end = Math.min(lines.length, issue.line + 5);
      const codeSnippet = lines.slice(start, end).join("\n");

      const result = await suggestCodeImprovement(
        codeSnippet,
        language,
        issue.message
      );
      setImprovement(result);
    } catch (error: any) {
      alert("Error generating improvement: " + error.message);
    }
    setIsGenerating(false);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "error":
        return "text-red-600 bg-red-50";
      case "warning":
        return "text-yellow-600 bg-yellow-50";
      default:
        return "text-blue-600 bg-blue-50";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "error":
        return <XCircle className="w-4 h-4" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const getLanguageFromFile = (filePath: string) => {
    const extension = filePath.split(".").pop() || "txt";
    const languageMap: { [key: string]: string } = {
      js: "javascript",
      jsx: "javascript",
      ts: "typescript",
      tsx: "typescript",
      py: "python",
      rb: "ruby",
      java: "java",
      go: "go",
      php: "php",
      cs: "csharp",
      cpp: "cpp",
      c: "c",
      h: "cpp",
      json: "json",
      html: "html",
      css: "css",
      md: "markdown",
    };
    return languageMap[extension] || "plaintext";
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FileCode className="w-8 h-8 text-indigo-500" />
          <h1 className="text-2xl font-bold">Code Reviewer</h1>
        </div>
        <button
          onClick={loadFiles}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
        >
          <FolderOpen className="w-4 h-4" />
          Load Project Files
        </button>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {/* Left Panel - File List */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h2 className="font-semibold mb-3">Files ({files.length})</h2>
          {files.length === 0 ? (
            <p className="text-gray-500 text-sm">
              Click "Load Project Files" to begin
            </p>
          ) : (
            <div className="space-y-1 max-h-[600px] overflow-auto">
              {files.map((file, i) => (
                <button
                  key={i}
                  onClick={() => selectFile(file)}
                  className={`w-full text-left p-2 rounded text-sm hover:bg-gray-50 transition ${
                    selectedFile === file ? "bg-blue-50 text-blue-600" : ""
                  }`}
                >
                  {file.split("/").pop()}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Middle Panel - Code with Monaco Editor */}
        <div className="col-span-2 bg-white rounded-lg shadow-sm border p-4 flex flex-col">
          {selectedFile ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold">
                  {selectedFile.split("/").pop()}
                </h2>
                <button
                  onClick={reviewCurrentCode}
                  disabled={isReviewing || !claudeInitialized}
                  className="px-3 py-1 bg-indigo-500 text-white rounded text-sm hover:bg-indigo-600 disabled:opacity-50 flex items-center gap-2"
                  title={
                    !claudeInitialized
                      ? "Set Claude API key in Settings"
                      : undefined
                  }
                >
                  <Sparkles className="w-4 h-4" />
                  {isReviewing ? "Reviewing..." : "Review Code"}
                </button>
              </div>

              {!claudeInitialized && (
                <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  ⚠️ Claude not initialized. Set API key in Settings.
                </div>
              )}

              <div className="flex-1 border rounded-lg overflow-hidden">
                <Editor
                  height="600px"
                  language={getLanguageFromFile(selectedFile)}
                  value={code}
                  onChange={(value) => setCode(value || "")}
                  theme="vs-dark"
                  options={{
                    readOnly: false,
                    minimap: { enabled: true },
                    fontSize: 13,
                    lineNumbers: "on",
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    glyphMargin: true,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Select a file to review
            </div>
          )}
        </div>

        {/* Right Panel - Review Results */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h2 className="font-semibold mb-3">Review Results</h2>

          {!review ? (
            <div className="text-center py-8 text-gray-400">
              <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Click "Review Code" to start</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Score */}
              <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
                <div className="text-3xl font-bold text-indigo-600 mb-1">
                  {review.score}/100
                </div>
                <div className="text-sm text-gray-600">Code Quality Score</div>
              </div>

              {/* Summary */}
              <div>
                <h3 className="text-sm font-medium mb-2">Summary</h3>
                <p className="text-sm text-gray-700">{review.summary}</p>
              </div>

              {/* Issues */}
              {review.issues.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">
                    Issues ({review.issues.length})
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-auto">
                    {review.issues.map((issue, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded-lg cursor-pointer hover:shadow-sm transition ${getSeverityColor(
                          issue.severity
                        )}`}
                        onClick={() => generateImprovement(issue)}
                      >
                        <div className="flex items-start gap-2 mb-1">
                          {getSeverityIcon(issue.severity)}
                          <div className="flex-1">
                            <div className="text-xs font-medium">
                              Line {issue.line} · {issue.category}
                            </div>
                            <div className="text-xs mt-1">{issue.message}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Security Issues */}
              {review.securityIssues.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2 text-red-600">
                    🔒 Security Issues
                  </h3>
                  <div className="space-y-1">
                    {review.securityIssues.map((issue, i) => (
                      <div key={i} className="text-xs p-2 bg-red-50 rounded">
                        Line {issue.line}: {issue.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Improvements */}
              {review.improvements.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Suggestions</h3>
                  <ul className="space-y-1">
                    {review.improvements.map((imp, i) => (
                      <li key={i} className="text-xs text-gray-700 flex gap-2">
                        <span className="text-green-500">✓</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Selected Issue Improvement */}
              {selectedIssue && (
                <div className="border-t pt-4">
                  <h3 className="text-sm font-medium mb-2">Suggested Fix</h3>
                  {isGenerating ? (
                    <p className="text-sm text-gray-500">
                      Generating improvement...
                    </p>
                  ) : improvement ? (
                    <div className="text-xs bg-gray-50 p-3 rounded whitespace-pre-wrap font-mono">
                      {improvement}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
