import { useState } from "react";
import {
  FileText,
  Upload,
  Play,
  Square,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { analyzeLogs } from "../services/claude";
import { useDebugContextStore } from "../stores/debugContextStore";
import type { LogAnalysis, LogEntry } from "../types";

export default function LogAnalyzer() {
  const [filePath, setFilePath] = useState("");
  const [logs, setLogs] = useState("");
  const [parsedLogs, setParsedLogs] = useState<LogEntry[]>([]);
  const [analysis, setAnalysis] = useState<LogAnalysis | null>(null);
  const [isWatching, setIsWatching] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveLog, setLiveLog] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "error" | "warning">("all");

  const { addRecentLog, addTimelineEvent } = useDebugContextStore();

  const selectFile = async () => {
    const path = await window.electronAPI.selectFile();
    if (path) {
      setFilePath(path);
      await loadFile(path);
    }
  };

  const loadFile = async (path: string) => {
    const result = await window.electronAPI.readFileTail(path, 200);
    if (result.success && result.data) {
      setLogs(result.data);
      parseLogs(result.data);
    } else {
      alert("Error reading file: " + result.error);
    }
  };

  const parseLogs = (logContent: string) => {
    const lines = logContent.split("\n").filter((line) => line.trim());
    const entries: LogEntry[] = lines.map((line) => ({
      raw: line,
      message: line,
      level: detectLevel(line),
    }));
    setParsedLogs(entries);

    // Add logs to debug context
    entries.forEach((entry) => {
      addRecentLog(entry.message);

      // Add error/warning timeline events
      if (entry.level === "ERROR" || entry.level === "FATAL") {
        addTimelineEvent({
          type: "error",
          timestamp: new Date(),
          title: `Log Error: ${filePath}`,
          description: entry.message.substring(0, 100),
          severity: "error",
          relatedFiles: filePath ? [filePath] : undefined,
        });
      } else if (entry.level === "WARN") {
        addTimelineEvent({
          type: "log",
          timestamp: new Date(),
          title: `Log Warning: ${filePath}`,
          description: entry.message.substring(0, 100),
          severity: "warning",
          relatedFiles: filePath ? [filePath] : undefined,
        });
      }
    });
  };

  const detectLevel = (line: string): string => {
    const upperLine = line.toUpperCase();
    if (upperLine.includes("ERROR") || upperLine.includes("FATAL"))
      return "ERROR";
    if (upperLine.includes("WARN")) return "WARN";
    if (upperLine.includes("INFO")) return "INFO";
    if (upperLine.includes("DEBUG")) return "DEBUG";
    return "INFO";
  };

  const startWatching = async () => {
    if (!filePath) return;

    const result = await window.electronAPI.watchFile(filePath);
    if (result.success) {
      setIsWatching(true);
      setLiveLog([]);

      window.electronAPI.onFileChanged((line: string) => {
        setLiveLog((prev) => [...prev, line]);
      });
    }
  };

  const stopWatching = async () => {
    await window.electronAPI.stopWatchingFile();
    setIsWatching(false);
  };

  const analyzeCurrentLogs = async () => {
    if (!logs) return;

    setIsAnalyzing(true);
    try {
      const result = await analyzeLogs(logs, filePath);
      setAnalysis(result);
    } catch (error: any) {
      alert("Error analyzing logs: " + error.message);
    }
    setIsAnalyzing(false);
  };

  const filteredLogs = parsedLogs.filter((log) => {
    if (filter === "all") return true;
    if (filter === "error")
      return log.level === "ERROR" || log.level === "FATAL";
    if (filter === "warning") return log.level === "WARN";
    return true;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-orange-500" />
          <h1 className="text-2xl font-bold">Log Analyzer</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={selectFile}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Select Log File
          </button>
          {filePath && !isWatching && (
            <button
              onClick={startWatching}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Watch Live
            </button>
          )}
          {isWatching && (
            <button
              onClick={stopWatching}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2"
            >
              <Square className="w-4 h-4" />
              Stop Watching
            </button>
          )}
        </div>
      </div>

      {/* File Path */}
      {filePath && (
        <div className="bg-gray-50 border rounded-lg p-3 mb-4 text-sm text-gray-600 flex items-center justify-between">
          <span>📄 {filePath}</span>
          {isWatching && (
            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
              Live
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Left Panel - Logs */}
        <div className="col-span-2 bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex gap-2">
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1 text-sm rounded ${
                  filter === "all" ? "bg-blue-500 text-white" : "bg-gray-100"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter("error")}
                className={`px-3 py-1 text-sm rounded ${
                  filter === "error" ? "bg-red-500 text-white" : "bg-gray-100"
                }`}
              >
                Errors
              </button>
              <button
                onClick={() => setFilter("warning")}
                className={`px-3 py-1 text-sm rounded ${
                  filter === "warning"
                    ? "bg-yellow-500 text-white"
                    : "bg-gray-100"
                }`}
              >
                Warnings
              </button>
            </div>
            <button
              onClick={analyzeCurrentLogs}
              disabled={isAnalyzing || !logs}
              className="px-3 py-1 bg-purple-500 text-white rounded text-sm hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {isAnalyzing ? "Analyzing..." : "Analyze"}
            </button>
          </div>

          {/* Live Logs */}
          {isWatching && liveLog.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium mb-2 text-green-600">
                Live Updates
              </h3>
              <div className="bg-gray-900 rounded-lg p-3 max-h-32 overflow-auto">
                {liveLog.slice(-10).map((line, i) => (
                  <div
                    key={i}
                    className="text-xs text-green-400 font-mono animate-pulse"
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Log Entries */}
          <div className="space-y-1 max-h-96 overflow-auto">
            {filteredLogs.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">
                {filePath
                  ? "No logs match the filter"
                  : "Select a log file to begin"}
              </p>
            ) : (
              filteredLogs.map((log, i) => (
                <div
                  key={i}
                  className={`p-2 rounded text-sm font-mono ${
                    log.level === "ERROR" || log.level === "FATAL"
                      ? "bg-red-50 text-red-900"
                      : log.level === "WARN"
                      ? "bg-yellow-50 text-yellow-900"
                      : "bg-gray-50 text-gray-800"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {(log.level === "ERROR" || log.level === "FATAL") && (
                      <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                    )}
                    <span className="flex-1 break-all">{log.message}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel - Analysis */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h2 className="font-semibold mb-3">AI Analysis</h2>

          {!analysis ? (
            <div className="text-center py-8 text-gray-400">
              <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Click "Analyze" to get AI insights</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary */}
              <div>
                <h3 className="text-sm font-medium mb-2">Summary</h3>
                <p className="text-sm text-gray-700">{analysis.summary}</p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {analysis.errorCount}
                  </div>
                  <div className="text-xs text-red-700">Errors</div>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {analysis.warningCount}
                  </div>
                  <div className="text-xs text-yellow-700">Warnings</div>
                </div>
              </div>

              {/* Insights */}
              {analysis.insights.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Key Insights</h3>
                  <ul className="space-y-2">
                    {analysis.insights.map((insight, i) => (
                      <li key={i} className="text-sm text-gray-700 flex gap-2">
                        <span className="text-blue-500">•</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendations */}
              {analysis.recommendations.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Recommendations</h3>
                  <ul className="space-y-2">
                    {analysis.recommendations.map((rec, i) => (
                      <li key={i} className="text-sm text-gray-700 flex gap-2">
                        <span className="text-green-500">✓</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
