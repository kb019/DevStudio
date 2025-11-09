import { useState } from "react";
import { Settings as SettingsIcon, Key, Save } from "lucide-react";
import { useSettingsStore } from "../stores/settingsStore";
import { initializeClaude } from "../services/claude";

export default function Settings() {
  const { apiKey, setApiKey } = useSettingsStore();
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setApiKey(tempApiKey);
    if (tempApiKey) {
      initializeClaude(tempApiKey);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md">
          <SettingsIcon className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 text-sm mt-1">
            Configure your development environment
          </p>
        </div>
      </div>

      <div className="card p-6 mb-6 animate-fade-in">
        <div className="mb-6">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <Key className="w-4 h-4 text-primary-600" />
            </div>
            Claude API Key
          </label>
          <input
            type="password"
            value={tempApiKey}
            onChange={(e) => setTempApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="input font-mono text-sm shadow-sm"
          />
          <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
            <p className="text-xs text-blue-800 flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">ℹ️</span>
              <span>
                Get your API key from{" "}
                <a
                  href="https://console.anthropic.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 underline font-medium"
                >
                  console.anthropic.com
                </a>
                . Your key is stored locally and never shared.
              </span>
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          className={`btn ${
            saved ? "btn-success" : "btn-primary"
          } transition-all`}
        >
          <Save className="w-4 h-4" />
          {saved ? "✓ Saved Successfully!" : "Save Settings"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-success-100 rounded-lg flex items-center justify-center">
              <span className="text-success-600 text-lg">🤖</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">AI Features</h3>
              <p className="text-xs text-gray-500">Powered by Claude</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-warning-100 rounded-lg flex items-center justify-center">
              <span className="text-warning-600 text-lg">⚡</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Local Processing</h3>
              <p className="text-xs text-gray-500">Ollama embeddings</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
