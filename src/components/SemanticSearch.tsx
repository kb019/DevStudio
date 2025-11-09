import { useState, useEffect } from "react";
import { Search, Sparkles, RefreshCw, Database, FileCode } from "lucide-react";
import Editor from "@monaco-editor/react";
import { useSettingsStore } from "../stores/settingsStore";
import {
  initializeEmbeddings,
  isEmbeddingsInitialized,
  loadEmbeddingsDB,
  saveEmbeddingsDB,
  updateEmbeddings,
  searchSimilarCode,
  type EmbeddingDatabase,
  type EmbeddedFile,
} from "../services/embeddings";

export default function SemanticSearch() {
  const { repoPath, apiKey } = useSettingsStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    Array<{ file: EmbeddedFile; similarity: number }>
  >([]);
  const [selectedFile, setSelectedFile] = useState<EmbeddedFile | null>(null);
  const [db, setDb] = useState<EmbeddingDatabase | null>(null);
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexProgress, setIndexProgress] = useState({ current: 0, total: 0 });
  const [isSearching, setIsSearching] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Initialize embeddings when API key changes
  useEffect(() => {
    if (apiKey) {
      initializeEmbeddings(apiKey);
      setInitialized(isEmbeddingsInitialized());

      // Load existing DB
      const existingDB = loadEmbeddingsDB();
      if (existingDB) {
        setDb(existingDB);
      }
    }
  }, [apiKey]);

  const indexWorkspace = async () => {
    if (!repoPath) {
      alert("Please select a repository in Git Manager first");
      return;
    }

    setIsIndexing(true);
    setIndexProgress({ current: 0, total: 0 });

    try {
      // Get all code files
      const result = await window.electronAPI.listFiles(repoPath);
      if (!result.success || !result.data) {
        throw new Error("Failed to list files");
      }

      // Filter for code files
      const codeFiles = result.data.filter((f) =>
        /\.(js|ts|jsx|tsx|py|java|go|rb|php|cs|cpp|c|h|json|md)$/.test(f)
      );

      // Read file contents
      const filesWithContent = [];
      for (const filePath of codeFiles) {
        const fileResult = await window.electronAPI.readFile(filePath);
        if (fileResult.success && fileResult.data) {
          const extension = filePath.split(".").pop() || "txt";
          filesWithContent.push({
            path: filePath,
            content: fileResult.data,
            language: extension,
          });
        }
      }

      setIndexProgress({ current: 0, total: filesWithContent.length });

      // Update embeddings (incremental)
      const newDB = await updateEmbeddings(
        filesWithContent,
        (current, total) => {
          setIndexProgress({ current, total });
        }
      );

      // Save to localStorage
      saveEmbeddingsDB(newDB);
      setDb(newDB);

      alert(
        `Indexed ${newDB.files.length} files! Semantic search is now available.`
      );
    } catch (error: any) {
      alert("Indexing failed: " + error.message);
    } finally {
      setIsIndexing(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim() || !db) return;

    setIsSearching(true);
    try {
      const searchResults = await searchSimilarCode(query, db, 10);
      setResults(searchResults);
    } catch (error: any) {
      alert("Search failed: " + error.message);
    } finally {
      setIsSearching(false);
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
      md: "markdown",
    };
    return languageMap[extension] || "plaintext";
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-purple-500" />
          <div>
            <h1 className="text-2xl font-bold">Semantic Code Search</h1>
            <p className="text-sm text-gray-500">
              AI-powered code search using vector embeddings
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={indexWorkspace}
            disabled={isIndexing || !initialized || !repoPath}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2"
            title={!initialized ? "Set Claude API key in Settings" : undefined}
          >
            <RefreshCw
              className={`w-4 h-4 ${isIndexing ? "animate-spin" : ""}`}
            />
            {isIndexing
              ? `Indexing... (${indexProgress.current}/${indexProgress.total})`
              : "Index Workspace"}
          </button>
        </div>
      </div>

      {/* Database Status */}
      {db && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 flex items-center gap-3">
          <Database className="w-5 h-5 text-green-600" />
          <div className="flex-1">
            <div className="text-sm font-medium text-green-900">
              {db.files.length} files indexed
            </div>
            <div className="text-xs text-green-700">
              Last updated: {new Date(db.lastUpdated).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {!initialized && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4 text-center">
          <p className="text-yellow-800 mb-2">⚠️ Claude API not initialized</p>
          <p className="text-sm text-yellow-700">
            Set your API key in Settings to use semantic search
          </p>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Describe the code you're looking for... (e.g., 'function that handles user authentication')"
              className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={isSearching || !query.trim() || !db}
            className="px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            {isSearching ? "Searching..." : "Search"}
          </button>
        </div>

        <div className="mt-2 text-xs text-gray-500">
          💡 Tip: Use natural language to describe what you're looking for.
          Examples: "error handling code", "database query functions", "React
          components for authentication"
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left Panel - Search Results */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h2 className="font-semibold mb-3">Results ({results.length})</h2>

          {results.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <FileCode className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No results yet</p>
              {db && (
                <p className="text-xs mt-1">Try searching for something!</p>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-auto">
              {results.map((result, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedFile(result.file)}
                  className={`w-full text-left p-3 rounded-lg border transition ${
                    selectedFile?.path === result.file.path
                      ? "bg-purple-50 border-purple-300"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="text-sm font-medium truncate flex-1">
                      {result.file.path.split("/").pop()}
                    </div>
                    <div className="text-xs font-bold text-purple-600 ml-2">
                      {Math.round(result.similarity * 100)}%
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {result.file.path}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {result.file.language} · {result.file.size} bytes
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel - File Preview */}
        <div className="col-span-2 bg-white rounded-lg shadow-sm border p-4">
          {selectedFile ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-semibold">
                    {selectedFile.path.split("/").pop()}
                  </h2>
                  <p className="text-xs text-gray-500">{selectedFile.path}</p>
                </div>
                <div className="text-sm text-gray-600">
                  {selectedFile.language}
                </div>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <Editor
                  height="600px"
                  language={getLanguageFromFile(selectedFile.path)}
                  value={selectedFile.content}
                  theme="vs-dark"
                  options={{
                    readOnly: true,
                    minimap: { enabled: true },
                    fontSize: 13,
                    lineNumbers: "on",
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <FileCode className="w-16 h-16 mx-auto mb-3 opacity-30" />
                <p>Select a file to preview</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
