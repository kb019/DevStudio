import { useState, useEffect } from "react";
import {
  Container,
  Play,
  Square,
  Trash2,
  RefreshCw,
  Eye,
  BarChart3,
} from "lucide-react";
import type { DockerContainer, DockerImage, DockerStats } from "../types";
import { analyzeDockerLogs } from "../services/claude";

export default function DockerManager() {
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [images, setImages] = useState<DockerImage[]>([]);
  const [selectedContainer, setSelectedContainer] =
    useState<DockerContainer | null>(null);
  const [logs, setLogs] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [stats, setStats] = useState<DockerStats | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"containers" | "images">(
    "containers"
  );

  const loadContainers = async () => {
    setIsLoading(true);
    const result = await window.electronAPI.dockerListContainers(showAll);
    if (result.success && result.data) {
      setContainers(result.data);
    } else {
      alert("Error loading containers: " + result.error);
    }
    setIsLoading(false);
  };

  const loadImages = async () => {
    const result = await window.electronAPI.dockerListImages();
    if (result.success && result.data) {
      setImages(result.data);
    }
  };

  const startContainer = async (id: string) => {
    const result = await window.electronAPI.dockerStartContainer(id);
    if (result.success) {
      loadContainers();
    } else {
      alert("Error starting container: " + result.error);
    }
  };

  const stopContainer = async (id: string) => {
    const result = await window.electronAPI.dockerStopContainer(id);
    if (result.success) {
      loadContainers();
    } else {
      alert("Error stopping container: " + result.error);
    }
  };

  const removeContainer = async (id: string) => {
    if (!confirm("Are you sure you want to remove this container?")) return;

    const result = await window.electronAPI.dockerRemoveContainer(id);
    if (result.success) {
      loadContainers();
      if (selectedContainer?.Id === id) {
        setSelectedContainer(null);
      }
    } else {
      alert("Error removing container: " + result.error);
    }
  };

  const viewLogs = async (container: DockerContainer) => {
    setSelectedContainer(container);
    const result = await window.electronAPI.dockerContainerLogs(container.Id);
    if (result.success && result.data) {
      setLogs(result.data);
    }
  };

  const analyzeLogs = async () => {
    if (!logs) return;

    setIsLoading(true);
    try {
      const result = await analyzeDockerLogs(logs);
      setAnalysis(result);
    } catch (error: any) {
      alert("Error analyzing logs: " + error.message);
    }
    setIsLoading(false);
  };

  const viewStats = async (container: DockerContainer) => {
    setSelectedContainer(container);
    const result = await window.electronAPI.dockerContainerStats(container.Id);
    if (result.success && result.data) {
      setStats(result.data);
    }
  };

  useEffect(() => {
    loadContainers();
    loadImages();
  }, [showAll]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const calculateCPUPercent = (stats: DockerStats) => {
    const cpuDelta = stats.cpu_stats.cpu_usage.total_usage;
    const systemDelta = stats.cpu_stats.system_cpu_usage;
    if (systemDelta > 0) {
      return ((cpuDelta / systemDelta) * 100).toFixed(2);
    }
    return "0.00";
  };

  const calculateMemoryPercent = (stats: DockerStats) => {
    return (
      (stats.memory_stats.usage / stats.memory_stats.limit) *
      100
    ).toFixed(2);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Container className="w-8 h-8 text-blue-500" />
          <h1 className="text-2xl font-bold">Docker Manager</h1>
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="w-4 h-4"
            />
            Show all containers
          </label>
          <button
            onClick={loadContainers}
            disabled={isLoading}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <RefreshCw
              className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 border-b">
        <button
          onClick={() => setActiveTab("containers")}
          className={`px-4 py-2 font-medium transition ${
            activeTab === "containers"
              ? "border-b-2 border-blue-500 text-blue-600"
              : "text-gray-600"
          }`}
        >
          Containers ({containers.length})
        </button>
        <button
          onClick={() => setActiveTab("images")}
          className={`px-4 py-2 font-medium transition ${
            activeTab === "images"
              ? "border-b-2 border-blue-500 text-blue-600"
              : "text-gray-600"
          }`}
        >
          Images ({images.length})
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Left Panel - List */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          {activeTab === "containers" ? (
            <>
              <h2 className="font-semibold mb-3">Containers</h2>
              {containers.length === 0 ? (
                <p className="text-gray-500 text-sm">No containers found</p>
              ) : (
                <div className="space-y-2">
                  {containers.map((container) => (
                    <div
                      key={container.Id}
                      className={`p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition ${
                        selectedContainer?.Id === container.Id
                          ? "bg-blue-50 border-blue-300"
                          : ""
                      }`}
                      onClick={() => setSelectedContainer(container)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium text-sm">
                            {container.Names[0]?.replace("/", "")}
                          </div>
                          <div className="text-xs text-gray-500">
                            {container.Image}
                          </div>
                        </div>
                        <span
                          className={`text-xs px-2 py-1 rounded ${
                            container.State === "running"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {container.State}
                        </span>
                      </div>

                      <div className="flex gap-1">
                        {container.State === "running" ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              stopContainer(container.Id);
                            }}
                            className="p-1 hover:bg-red-100 rounded transition"
                            title="Stop"
                          >
                            <Square className="w-4 h-4 text-red-600" />
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startContainer(container.Id);
                            }}
                            className="p-1 hover:bg-green-100 rounded transition"
                            title="Start"
                          >
                            <Play className="w-4 h-4 text-green-600" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            viewLogs(container);
                          }}
                          className="p-1 hover:bg-blue-100 rounded transition"
                          title="View Logs"
                        >
                          <Eye className="w-4 h-4 text-blue-600" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            viewStats(container);
                          }}
                          className="p-1 hover:bg-purple-100 rounded transition"
                          title="View Stats"
                        >
                          <BarChart3 className="w-4 h-4 text-purple-600" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeContainer(container.Id);
                          }}
                          className="p-1 hover:bg-red-100 rounded transition"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className="font-semibold mb-3">Images</h2>
              {images.length === 0 ? (
                <p className="text-gray-500 text-sm">No images found</p>
              ) : (
                <div className="space-y-2">
                  {images.map((image) => (
                    <div key={image.Id} className="p-3 border rounded-lg">
                      <div className="font-medium text-sm">
                        {image.RepoTags?.[0] || "Untagged"}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Size: {formatBytes(image.Size)}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(image.Created * 1000).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Panel - Details */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          {selectedContainer ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">
                  {selectedContainer.Names[0]?.replace("/", "")}
                </h2>
                <button
                  onClick={() => setSelectedContainer(null)}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Close
                </button>
              </div>

              {stats && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-sm mb-2">Resource Usage</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">CPU:</span>
                      <span className="font-medium">
                        {calculateCPUPercent(stats)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Memory:</span>
                      <span className="font-medium">
                        {formatBytes(stats.memory_stats.usage)} /{" "}
                        {formatBytes(stats.memory_stats.limit)}(
                        {calculateMemoryPercent(stats)}%)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {logs && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-sm">Logs</h3>
                    <button
                      onClick={analyzeLogs}
                      disabled={isLoading}
                      className="text-xs px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                    >
                      {isLoading ? "Analyzing..." : "Analyze with AI"}
                    </button>
                  </div>

                  <div className="bg-gray-900 rounded-lg p-3 mb-3 max-h-64 overflow-auto">
                    <pre className="text-xs text-gray-100 whitespace-pre-wrap font-mono">
                      {logs}
                    </pre>
                  </div>

                  {analysis && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <h4 className="font-medium text-sm text-blue-900 mb-2">
                        AI Analysis
                      </h4>
                      <p className="text-sm text-blue-800 whitespace-pre-wrap">
                        {analysis}
                      </p>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Select a container to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
