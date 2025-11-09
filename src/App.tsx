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
  const { apiKey, loadApiKeyFromEnv } = useSettingsStore();
  const [showApiWarning, setShowApiWarning] = useState(false);

  // Load API key from .env file on startup
  useEffect(() => {
    loadApiKeyFromEnv();
  }, [loadApiKeyFromEnv]);

  useEffect(() => {
    if (apiKey) {
      initializeClaude(apiKey);
    }
  }, [apiKey]);

  useEffect(() => {
    setShowApiWarning(!isClaudeInitialized());
  }, [currentView]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 shadow-lg flex flex-col">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-primary-600 to-primary-700">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <span className="text-lg">⚡</span>
            </div>
            DevStudio
          </h1>
          <p className="text-xs text-primary-100 mt-1">AI-Powered Dev Tools</p>
        </div>

        {showApiWarning && (
          <div className="m-3 p-3 bg-warning-50 border border-warning-200 rounded-lg text-xs animate-slide-in">
            <div className="flex items-start gap-2">
              <span className="text-warning-600">⚠️</span>
              <div>
                <div className="font-medium text-warning-800">
                  API Key Required
                </div>
                <div className="text-warning-700 mt-0.5">
                  Set your Claude API key in Settings
                </div>
              </div>
            </div>
          </div>
        )}

        <nav className="p-3 flex-1 overflow-y-auto">
          <button
            onClick={() => setCurrentView("git")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "git"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <GitBranch
              className={`w-5 h-5 ${
                currentView === "git" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Git Manager</span>
          </button>

          <button
            onClick={() => setCurrentView("command")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "command"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <Terminal
              className={`w-5 h-5 ${
                currentView === "command" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Command Builder</span>
          </button>

          <button
            onClick={() => setCurrentView("docker")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "docker"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <Container
              className={`w-5 h-5 ${
                currentView === "docker" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Docker Manager</span>
          </button>

          <button
            onClick={() => setCurrentView("logs")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "logs"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <FileText
              className={`w-5 h-5 ${
                currentView === "logs" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Log Analyzer</span>
          </button>

          <button
            onClick={() => setCurrentView("review")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "review"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <FileCode
              className={`w-5 h-5 ${
                currentView === "review" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Code Reviewer</span>
          </button>

          <button
            onClick={() => setCurrentView("debug")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "debug"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <Brain
              className={`w-5 h-5 ${
                currentView === "debug" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">AI Debug Assistant</span>
          </button>

          <button
            onClick={() => setCurrentView("search")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "search"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <Search
              className={`w-5 h-5 ${
                currentView === "search" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">Semantic Search</span>
          </button>

          <button
            onClick={() => setCurrentView("sql")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1.5 transition-all duration-200 ${
              currentView === "sql"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            <Database
              className={`w-5 h-5 ${
                currentView === "sql" ? "text-primary-600" : "text-gray-400"
              }`}
            />
            <span className="font-medium">SQL Query Builder</span>
          </button>
        </nav>

        <div className="p-3 border-t border-gray-200 bg-gray-50">
          <button
            onClick={() => setCurrentView("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              currentView === "settings"
                ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-200"
                : "hover:bg-white text-gray-700 border border-transparent"
            }`}
          >
            <SettingsIcon
              className={`w-5 h-5 ${
                currentView === "settings"
                  ? "text-primary-600"
                  : "text-gray-400"
              }`}
            />
            <span className="font-medium">Settings</span>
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
