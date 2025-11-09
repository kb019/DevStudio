import { useState, useEffect } from "react";
import { Terminal, Wand2, Copy, Play } from "lucide-react";
import {
  naturalLanguageToCommand,
  explainCommand,
  isClaudeInitialized,
} from "../services/claude";
import { useSettingsStore } from "../stores/settingsStore";

export default function CommandBuilder() {
  const [description, setDescription] = useState("");
  const [command, setCommand] = useState("");
  const [explanation, setExplanation] = useState("");
  const [output, setOutput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const { apiKey } = useSettingsStore();
  const [claudeInitialized, setClaudeInitialized] = useState<boolean>(
    isClaudeInitialized()
  );

  useEffect(() => {
    // Re-check initialization whenever the API key changes in settings
    setClaudeInitialized(isClaudeInitialized());
  }, [apiKey]);

  const [isExplaining, setIsExplaining] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const generateCommand = async () => {
    if (!description.trim()) return;

    setIsGenerating(true);
    try {
      const cmd = await naturalLanguageToCommand(description);
      setCommand(cmd);
      setExplanation("");
      setOutput("");
    } catch (error: any) {
      alert("Failed to generate command: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const explainCmd = async () => {
    if (!command.trim()) return;

    setIsExplaining(true);
    try {
      const exp = await explainCommand(command);
      setExplanation(exp);
    } catch (error: any) {
      alert("Failed to explain command: " + error.message);
    } finally {
      setIsExplaining(false);
    }
  };

  const executeCommand = async () => {
    if (!command.trim()) return;

    setIsExecuting(true);
    try {
      const result = await window.electronAPI.executeCommand(command);
      setOutput(result.success ? result.output || "" : result.error || "");
    } catch (error: any) {
      setOutput("Error: " + error.message);
    } finally {
      setIsExecuting(false);
    }
  };

  const copyCommand = () => {
    navigator.clipboard.writeText(command);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Terminal className="w-8 h-8 text-purple-500" />
        <h1 className="text-2xl font-bold">Command Builder</h1>
      </div>

      {/* Natural Language Input */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <label className="block text-sm font-medium mb-2">
          What do you want to do?
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., find all JavaScript files larger than 1MB"
            className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-purple-500"
            onKeyPress={(e) => e.key === "Enter" && generateCommand()}
          />
          <button
            onClick={generateCommand}
            disabled={isGenerating || !description.trim() || !claudeInitialized}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2 transition"
            title={
              !claudeInitialized
                ? "Set your Claude API key in Settings to enable generation"
                : undefined
            }
          >
            <Wand2 className="w-4 h-4" />
            {isGenerating ? "Generating..." : "Generate"}
          </button>
        </div>
      </div>
      {!claudeInitialized && (
        <div className="mt-2 text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 p-2 rounded">
          ⚠️ Claude is not initialized. Set your Claude API key in Settings to
          enable command generation.
        </div>
      )}

      {/* Generated Command */}
      {command && (
        <>
          <div className="bg-white rounded-lg shadow-sm border p-4 mb-4">
            <label className="block text-sm font-medium mb-2">
              Generated Command
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                className="flex-1 p-3 border rounded-lg font-mono text-sm bg-gray-50"
              />
              <button
                onClick={copyCommand}
                className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                title="Copy"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                onClick={explainCmd}
                disabled={isExplaining}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50"
              >
                {isExplaining ? "Explaining..." : "Explain"}
              </button>
              <button
                onClick={executeCommand}
                disabled={isExecuting}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-50 flex items-center gap-2"
              >
                <Play className="w-4 h-4" />
                {isExecuting ? "Running..." : "Run"}
              </button>
            </div>
          </div>

          {/* Explanation */}
          {explanation && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <h3 className="font-semibold text-blue-900 mb-2">Explanation</h3>
              <p className="text-blue-800 whitespace-pre-wrap">{explanation}</p>
            </div>
          )}

          {/* Output */}
          {output && (
            <div className="bg-gray-900 rounded-lg p-4 text-gray-100 font-mono text-sm">
              <h3 className="text-white font-semibold mb-2">Output</h3>
              <pre className="whitespace-pre-wrap">{output}</pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
