import { useState, useEffect } from "react";
import {
  GitBranch,
  Terminal,
  Settings as SettingsIcon,
  Container,
  FileText,
  FileCode,
  Brain,
  Search,
  Database,
} from "lucide-react";
import GitManager from "./components/GitManager";
import CommandBuilder from "./components/CommandBuilder";
import Settings from "./components/Settings";
import DockerManager from "./components/DockerManager";
import LogAnalyzer from "./components/LogAnalyzer";
import CodeReviewer from "./components/CodeReviewer";
import DebugAssistant from "./components/DebugAssistant";
import SemanticSearch from "./components/SemanticSearch";
import SQLQueryBuilder from "./components/SQLQueryBuilder";
import { useSettingsStore } from "./stores/settingsStore";
import { initializeClaude, isClaudeInitialized } from "./services/claude";

type View =
  | "git"
  | "command"
  | "docker"
  | "logs"
  | "review"
  | "debug"
  | "search"
  | "sql"
  | "settings";

export default function App() {
  const [currentView, setCurrentView] = useState<View>("git");
  const { apiKey } = useSettingsStore();
  const [showApiWarning, setShowApiWarning] = useState(false);

  useEffect(() => {
    if (apiKey) {
      initializeClaude(apiKey);
    }
  }, [apiKey]);

  useEffect(() => {
    setShowApiWarning(!isClaudeInitialized());
  }, [currentView]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r shadow-sm flex flex-col">
        <div className="p-4 border-b">
          <h1 className="text-xl font-bold">DevStudio</h1>
          <p className="text-xs text-gray-500">AI-Powered Dev Tools</p>
        </div>

        {showApiWarning && (
          <div className="m-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-xs">
            ⚠️ Please set your Claude API key in Settings
          </div>
        )}

        <nav className="p-2 flex-1">
          <button
            onClick={() => setCurrentView("git")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "git"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <GitBranch className="w-5 h-5" />
            Git Manager
          </button>

          <button
            onClick={() => setCurrentView("command")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "command"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <Terminal className="w-5 h-5" />
            Command Builder
          </button>

          <button
            onClick={() => setCurrentView("docker")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "docker"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <Container className="w-5 h-5" />
            Docker Manager
          </button>

          <button
            onClick={() => setCurrentView("logs")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "logs"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <FileText className="w-5 h-5" />
            Log Analyzer
          </button>

          <button
            onClick={() => setCurrentView("review")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "review"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <FileCode className="w-5 h-5" />
            Code Reviewer
          </button>

          <button
            onClick={() => setCurrentView("debug")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "debug"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <Brain className="w-5 h-5" />
            AI Debug Assistant
          </button>

          <button
            onClick={() => setCurrentView("search")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "search"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <Search className="w-5 h-5" />
            Semantic Search
          </button>

          <button
            onClick={() => setCurrentView("sql")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition ${
              currentView === "sql"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <Database className="w-5 h-5" />
            SQL Query Builder
          </button>
        </nav>

        <div className="p-2 border-t">
          <button
            onClick={() => setCurrentView("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              currentView === "settings"
                ? "bg-blue-50 text-blue-600"
                : "hover:bg-gray-50"
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
            Settings
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {currentView === "git" && <GitManager />}
        {currentView === "command" && <CommandBuilder />}
        {currentView === "docker" && <DockerManager />}
        {currentView === "logs" && <LogAnalyzer />}
        {currentView === "review" && <CodeReviewer />}
        {currentView === "debug" && <DebugAssistant />}
        {currentView === "search" && <SemanticSearch />}
        {currentView === "sql" && <SQLQueryBuilder />}
        {currentView === "settings" && <Settings />}
      </div>
    </div>
  );
}
