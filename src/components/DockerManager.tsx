import { useState } from "react";
import {
  Container,
  Plus,
  Trash2,
  Download,
  Copy,
  X,
  Sparkles,
  Wand2,
  Lightbulb,
} from "lucide-react";
import {
  generateDockerService,
  optimizeDockerCompose,
  suggestEnvironmentVariables,
  isClaudeInitialized,
  generateDockerfiles,
} from "../services/claude";
import { useSettingsStore } from "../stores/settingsStore";

interface EnvVar {
  key: string;
  value: string;
}

interface Port {
  host: string;
  container: string;
}

interface Volume {
  host: string;
  container: string;
}

interface Service {
  id: string;
  name: string;
  image: string;
  ports: Port[];
  environment: EnvVar[];
  volumes: Volume[];
  networks: string[];
  restart: string;
  depends_on: string[];
}

export default function DockerManager() {
  const { repoPath } = useSettingsStore();
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [networks, setNetworks] = useState<string[]>(["default"]);
  const [newNetworkName, setNewNetworkName] = useState("");
  
  // AI Features
  const [aiDescription, setAiDescription] = useState("");
  const [isGeneratingService, setIsGeneratingService] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSuggestingEnv, setIsSuggestingEnv] = useState(false);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<any>(null);
  const [showAiPanel, setShowAiPanel] = useState(false);
  
  // Dockerfile Generation
  const [isGeneratingDockerfiles, setIsGeneratingDockerfiles] = useState(false);
  const [generatedDockerfiles, setGeneratedDockerfiles] = useState<Array<{name: string; content: string; description: string}>>([]);
  const [showDockerfilesPanel, setShowDockerfilesPanel] = useState(false);

  const addService = () => {
    const newService: Service = {
      id: Date.now().toString(),
      name: `service_${services.length + 1}`,
      image: "",
      ports: [],
      environment: [],
      volumes: [],
      networks: ["default"],
      restart: "unless-stopped",
      depends_on: [],
    };
    setServices([...services, newService]);
    setSelectedServiceId(newService.id);
  };

  const removeService = (id: string) => {
    setServices(services.filter(s => s.id !== id));
    if (selectedServiceId === id) {
      setSelectedServiceId(null);
    }
  };

  const updateService = (id: string, updates: Partial<Service>) => {
    setServices(services.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const selectedService = services.find(s => s.id === selectedServiceId);

  const addPort = () => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      ports: [...selectedService.ports, { host: "", container: "" }]
    });
  };

  const updatePort = (index: number, field: 'host' | 'container', value: string) => {
    if (!selectedService) return;
    const newPorts = [...selectedService.ports];
    newPorts[index][field] = value;
    updateService(selectedService.id, { ports: newPorts });
  };

  const removePort = (index: number) => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      ports: selectedService.ports.filter((_, i) => i !== index)
    });
  };

  const addEnvVar = () => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      environment: [...selectedService.environment, { key: "", value: "" }]
    });
  };

  const updateEnvVar = (index: number, field: 'key' | 'value', value: string) => {
    if (!selectedService) return;
    const newEnv = [...selectedService.environment];
    newEnv[index][field] = value;
    updateService(selectedService.id, { environment: newEnv });
  };

  const removeEnvVar = (index: number) => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      environment: selectedService.environment.filter((_, i) => i !== index)
    });
  };

  const addVolume = () => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      volumes: [...selectedService.volumes, { host: "", container: "" }]
    });
  };

  const updateVolume = (index: number, field: 'host' | 'container', value: string) => {
    if (!selectedService) return;
    const newVolumes = [...selectedService.volumes];
    newVolumes[index][field] = value;
    updateService(selectedService.id, { volumes: newVolumes });
  };

  const removeVolume = (index: number) => {
    if (!selectedService) return;
    updateService(selectedService.id, {
      volumes: selectedService.volumes.filter((_, i) => i !== index)
    });
  };

  const addNetwork = () => {
    if (newNetworkName && !networks.includes(newNetworkName)) {
      setNetworks([...networks, newNetworkName]);
      setNewNetworkName("");
    }
  };

  // AI Features
  const generateServiceFromAI = async () => {
    if (!aiDescription.trim() || !isClaudeInitialized()) return;
    
    setIsGeneratingService(true);
    try {
      const suggestion = await generateDockerService(aiDescription);
      
      const newService: Service = {
        id: Date.now().toString(),
        name: suggestion.name,
        image: suggestion.image,
        ports: suggestion.ports || [],
        environment: suggestion.environment || [],
        volumes: suggestion.volumes || [],
        networks: suggestion.networks || ["default"],
        restart: suggestion.restart || "unless-stopped",
        depends_on: suggestion.depends_on || [],
      };
      
      setServices([...services, newService]);
      setSelectedServiceId(newService.id);
      setAiDescription("");
      alert(`✨ Service created!\n\n${suggestion.reasoning}`);
    } catch (error: any) {
      alert("Failed to generate service: " + error.message);
    } finally {
      setIsGeneratingService(false);
    }
  };

  const optimizeConfiguration = async () => {
    if (services.length === 0 || !isClaudeInitialized()) return;
    
    setIsOptimizing(true);
    try {
      const yaml = getYamlString();
      const result = await optimizeDockerCompose(yaml);
      setOptimizationSuggestions(result);
      setShowAiPanel(true);
    } catch (error: any) {
      alert("Failed to optimize: " + error.message);
    } finally {
      setIsOptimizing(false);
    }
  };

  const suggestEnvVars = async () => {
    if (!selectedService || !selectedService.image || !isClaudeInitialized()) return;
    
    setIsSuggestingEnv(true);
    try {
      const suggestions = await suggestEnvironmentVariables(
        selectedService.name,
        selectedService.image
      );
      
      const newEnvVars = suggestions.map(s => ({
        key: s.key,
        value: s.value
      }));
      
      updateService(selectedService.id, {
        environment: [...selectedService.environment, ...newEnvVars]
      });
      
      const descriptions = suggestions.map(s => `${s.key}: ${s.description}`).join('\n');
      alert(`✨ Added ${suggestions.length} environment variables!\n\n${descriptions}`);
    } catch (error: any) {
      alert("Failed to suggest env vars: " + error.message);
    } finally {
      setIsSuggestingEnv(false);
    }
  };

  const generateDockerfilesFromRepo = async () => {
    if (!repoPath || !isClaudeInitialized()) {
      alert("Please select a repository in Git Manager and set Claude API key in Settings");
      return;
    }

    setIsGeneratingDockerfiles(true);
    try {
      const result = await generateDockerfiles(repoPath);
      setGeneratedDockerfiles(result.files);
      setShowDockerfilesPanel(true);
      
      const projectTypeMsg = 
        result.projectType === "fullstack" ? "🔥 Fullstack" :
        result.projectType === "frontend" ? "🎨 Frontend Only" :
        result.projectType === "backend" ? "⚙️ Backend Only" : "❓ Unknown";
      
      alert(`${projectTypeMsg} project detected!\n\nGenerated ${result.files.length} file(s)${result.composeIncluded ? ' including docker-compose.yml' : ''}`);
    } catch (error: any) {
      alert("Failed to generate Dockerfiles: " + error.message);
    } finally {
      setIsGeneratingDockerfiles(false);
    }
  };

  const downloadDockerfile = (name: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name.includes('/') ? name.split('/').pop()! : name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyDockerfile = (content: string) => {
    navigator.clipboard.writeText(content);
    alert('Copied to clipboard!');
  };



  const generateDockerCompose = () => {
    const compose: any = {
      version: '3.8',
      services: {},
    };

    services.forEach(service => {
      const serviceConfig: any = {
        image: service.image || 'nginx:latest',
      };

      if (service.ports.length > 0) {
        serviceConfig.ports = service.ports
          .filter(p => p.host && p.container)
          .map(p => `${p.host}:${p.container}`);
      }

      if (service.environment.length > 0) {
        serviceConfig.environment = {};
        service.environment
          .filter(e => e.key)
          .forEach(e => {
            serviceConfig.environment[e.key] = e.value;
          });
      }

      if (service.volumes.length > 0) {
        serviceConfig.volumes = service.volumes
          .filter(v => v.host && v.container)
          .map(v => `${v.host}:${v.container}`);
      }

      if (service.networks.length > 0) {
        serviceConfig.networks = service.networks;
      }

      if (service.restart) {
        serviceConfig.restart = service.restart;
      }

      if (service.depends_on.length > 0) {
        serviceConfig.depends_on = service.depends_on;
      }

      compose.services[service.name] = serviceConfig;
    });

    if (networks.length > 1 || !networks.includes('default')) {
      compose.networks = {};
      networks.forEach(network => {
        if (network !== 'default') {
          compose.networks[network] = { driver: 'bridge' };
        }
      });
    }

    return compose;
  };

  const getYamlString = () => {
    const compose = generateDockerCompose();
    
    const toYaml = (obj: any, indent = 0): string => {
      const spaces = '  '.repeat(indent);
      let yaml = '';

      for (const [key, value] of Object.entries(obj)) {
        if (value === null || value === undefined) continue;

        if (Array.isArray(value)) {
          if (value.length === 0) continue;
          yaml += `${spaces}${key}:\n`;
          value.forEach(item => {
            if (typeof item === 'object') {
              yaml += `${spaces}  - ${toYaml(item, indent + 2).trim()}\n`;
            } else {
              yaml += `${spaces}  - ${item}\n`;
            }
          });
        } else if (typeof value === 'object') {
          yaml += `${spaces}${key}:\n`;
          yaml += toYaml(value, indent + 1);
        } else {
          yaml += `${spaces}${key}: ${value}\n`;
        }
      }

      return yaml;
    };

    return toYaml(compose);
  };

  const downloadCompose = () => {
    const yaml = getYamlString();
    const blob = new Blob([yaml], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'docker-compose.yml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    const yaml = getYamlString();
    navigator.clipboard.writeText(yaml);
    alert('Copied to clipboard!');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Container className="w-8 h-8 text-blue-500" />
          <h1 className="text-2xl font-bold">Docker Compose Builder</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={generateDockerfilesFromRepo}
            disabled={!repoPath || isGeneratingDockerfiles || !isClaudeInitialized()}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            title={!isClaudeInitialized() ? "Set Claude API key in Settings" : !repoPath ? "Select repo in Git Manager" : "Generate Dockerfile(s) from repo"}
          >
            <Sparkles className="w-4 h-4" />
            {isGeneratingDockerfiles ? "Generating..." : "Generate Dockerfiles"}
          </button>
          <button
            onClick={optimizeConfiguration}
            disabled={services.length === 0 || isOptimizing || !isClaudeInitialized()}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
            title={!isClaudeInitialized() ? "Set Claude API key in Settings" : "AI-powered optimization tips"}
          >
            <Lightbulb className="w-4 h-4" />
            {isOptimizing ? "..." : "AI Optimize"}
          </button>
          <button
            onClick={copyToClipboard}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
            disabled={services.length === 0}
          >
            <Copy className="w-4 h-4" />
            Copy
          </button>
          <button
            onClick={downloadCompose}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            disabled={services.length === 0}
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </div>

      {/* AI Service Generator */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200 rounded-xl p-5 mb-5">
        <div className="flex items-center gap-3 mb-3">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <h3 className="font-bold text-purple-900">AI Service Generator</h3>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={aiDescription}
            onChange={(e) => setAiDescription(e.target.value)}
            placeholder="Describe the service you need (e.g., 'PostgreSQL with Redis cache')"
            className="flex-1 px-4 py-2 border-2 border-purple-300 rounded-lg focus:border-purple-500 outline-none"
            onKeyPress={(e) => e.key === 'Enter' && generateServiceFromAI()}
            disabled={!isClaudeInitialized()}
          />
          <button
            onClick={generateServiceFromAI}
            disabled={!aiDescription.trim() || isGeneratingService || !isClaudeInitialized()}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition disabled:opacity-50 font-semibold"
          >
            <Wand2 className="w-4 h-4" />
            {isGeneratingService ? "..." : "Generate"}
          </button>
        </div>
        {!isClaudeInitialized() && (
          <p className="text-xs text-purple-700 mt-2">⚠️ Set Claude API key in Settings to use AI</p>
        )}
      </div>

      {/* Optimization Panel */}
      {showAiPanel && optimizationSuggestions && (
        <div className="bg-white border-2 border-blue-300 rounded-xl p-5 mb-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              AI Optimization Suggestions
            </h3>
            <button onClick={() => setShowAiPanel(false)} className="p-1 hover:bg-gray-100 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-4">{optimizationSuggestions.summary}</p>
          <div className="space-y-2">
            {optimizationSuggestions.suggestions.map((sug: any, idx: number) => (
              <div key={idx} className={`p-3 rounded-lg border-l-4 ${
                sug.priority === "high" ? "bg-red-50 border-red-500" :
                sug.priority === "medium" ? "bg-yellow-50 border-yellow-500" :
                "bg-blue-50 border-blue-500"
              }`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm">{sug.service}</span>
                  <span className="px-2 py-0.5 bg-white rounded text-xs">{sug.category}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    sug.priority === "high" ? "bg-red-200 text-red-900" :
                    sug.priority === "medium" ? "bg-yellow-200 text-yellow-900" :
                    "bg-blue-200 text-blue-900"
                  }`}>{sug.priority}</span>
                </div>
                <p className="text-sm text-gray-700 mb-1"><strong>Issue:</strong> {sug.issue}</p>
                <p className="text-sm text-gray-600"><strong>Fix:</strong> {sug.recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generated Dockerfiles Panel */}
      {showDockerfilesPanel && generatedDockerfiles.length > 0 && (
        <div className="bg-white border-2 border-green-300 rounded-xl p-5 mb-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-green-600" />
              Generated Dockerfiles
            </h3>
            <button onClick={() => setShowDockerfilesPanel(false)} className="p-1 hover:bg-gray-100 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-4">
            {generatedDockerfiles.map((file, idx) => (
              <div key={idx} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 flex items-center justify-between border-b">
                  <div>
                    <span className="font-semibold text-sm">{file.name}</span>
                    <p className="text-xs text-gray-600 mt-0.5">{file.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyDockerfile(file.content)}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                    <button
                      onClick={() => downloadDockerfile(file.name, file.content)}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-500 text-white hover:bg-blue-600 rounded"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </button>
                  </div>
                </div>
                <div className="bg-gray-900 p-3 max-h-64 overflow-auto">
                  <pre className="text-xs text-green-400 font-mono whitespace-pre">{file.content}</pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6 flex-1 overflow-hidden">
        {/* Left Panel - Services List */}
        <div className="bg-white rounded-lg shadow-sm border p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Services</h2>
            <button
              onClick={addService}
              className="p-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 overflow-auto flex-1">
            {services.length === 0 ? (
              <p className="text-gray-500 text-sm text-center mt-8">
                Click + to add a service
              </p>
            ) : (
              services.map(service => (
                <div
                  key={service.id}
                  className={`p-3 border rounded-lg cursor-pointer transition ${
                    selectedServiceId === service.id
                      ? "bg-blue-50 border-blue-300"
                      : "hover:bg-gray-50"
                  }`}
                  onClick={() => setSelectedServiceId(service.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">
                        {service.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {service.image || "No image set"}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeService(service.id);
                      }}
                      className="p-1 hover:bg-red-100 rounded transition"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Networks Section */}
          <div className="mt-4 pt-4 border-t">
            <h3 className="font-semibold text-sm mb-2">Networks</h3>
            <div className="space-y-2 mb-2">
              {networks.map(network => (
                <div key={network} className="text-sm px-2 py-1 bg-gray-100 rounded">
                  {network}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newNetworkName}
                onChange={(e) => setNewNetworkName(e.target.value)}
                placeholder="Network name"
                className="flex-1 px-2 py-1 text-sm border rounded"
                onKeyPress={(e) => e.key === 'Enter' && addNetwork()}
              />
              <button
                onClick={addNetwork}
                className="p-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Middle Panel - Service Configuration */}
        <div className="bg-white rounded-lg shadow-sm border p-4 overflow-auto">
          {selectedService ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Service Name</label>
                <input
                  type="text"
                  value={selectedService.name}
                  onChange={(e) => updateService(selectedService.id, { name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Image</label>
                <input
                  type="text"
                  value={selectedService.image}
                  onChange={(e) => updateService(selectedService.id, { image: e.target.value })}
                  placeholder="e.g., nginx:latest"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Restart Policy</label>
                <select
                  value={selectedService.restart}
                  onChange={(e) => updateService(selectedService.id, { restart: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="no">no</option>
                  <option value="always">always</option>
                  <option value="unless-stopped">unless-stopped</option>
                  <option value="on-failure">on-failure</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Ports</label>
                  <button onClick={addPort} className="text-blue-500 hover:text-blue-700">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {selectedService.ports.map((port, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={port.host}
                        onChange={(e) => updatePort(index, 'host', e.target.value)}
                        placeholder="Host port"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <span className="py-1">:</span>
                      <input
                        type="text"
                        value={port.container}
                        onChange={(e) => updatePort(index, 'container', e.target.value)}
                        placeholder="Container port"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <button
                        onClick={() => removePort(index)}
                        className="p-1 hover:bg-red-100 rounded"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Environment Variables</label>
                  <div className="flex gap-2">
                    <button
                      onClick={suggestEnvVars}
                      disabled={!selectedService.image || isSuggestingEnv || !isClaudeInitialized()}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200 disabled:opacity-50"
                      title={!isClaudeInitialized() ? "Set Claude API key in Settings" : "AI suggest variables"}
                    >
                      <Sparkles className="w-3 h-3" />
                      {isSuggestingEnv ? "..." : "AI Suggest"}
                    </button>
                    <button onClick={addEnvVar} className="text-blue-500 hover:text-blue-700">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {selectedService.environment.map((env, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={env.key}
                        onChange={(e) => updateEnvVar(index, 'key', e.target.value)}
                        placeholder="KEY"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <span className="py-1">=</span>
                      <input
                        type="text"
                        value={env.value}
                        onChange={(e) => updateEnvVar(index, 'value', e.target.value)}
                        placeholder="value"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <button
                        onClick={() => removeEnvVar(index)}
                        className="p-1 hover:bg-red-100 rounded"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Volumes</label>
                  <button onClick={addVolume} className="text-blue-500 hover:text-blue-700">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {selectedService.volumes.map((volume, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={volume.host}
                        onChange={(e) => updateVolume(index, 'host', e.target.value)}
                        placeholder="./host/path"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <span className="py-1">:</span>
                      <input
                        type="text"
                        value={volume.container}
                        onChange={(e) => updateVolume(index, 'container', e.target.value)}
                        placeholder="/container/path"
                        className="flex-1 px-2 py-1 text-sm border rounded"
                      />
                      <button
                        onClick={() => removeVolume(index)}
                        className="p-1 hover:bg-red-100 rounded"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Networks</label>
                <div className="space-y-1">
                  {networks.map(network => (
                    <label key={network} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedService.networks.includes(network)}
                        onChange={(e) => {
                          const newNetworks = e.target.checked
                            ? [...selectedService.networks, network]
                            : selectedService.networks.filter(n => n !== network);
                          updateService(selectedService.id, { networks: newNetworks });
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{network}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Depends On</label>
                <div className="space-y-1">
                  {services.filter(s => s.id !== selectedService.id).length === 0 ? (
                    <p className="text-xs text-gray-500 italic">
                      Add more services to create dependencies
                    </p>
                  ) : (
                    services
                      .filter(s => s.id !== selectedService.id)
                      .map(service => (
                        <label key={service.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedService.depends_on.includes(service.name)}
                            onChange={(e) => {
                              const newDeps = e.target.checked
                                ? [...selectedService.depends_on, service.name]
                                : selectedService.depends_on.filter(n => n !== service.name);
                              updateService(selectedService.id, { depends_on: newDeps });
                            }}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">{service.name}</span>
                        </label>
                      ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Select a service to configure
            </div>
          )}
        </div>

        {/* Right Panel - YAML Preview */}
        <div className="bg-white rounded-lg shadow-sm border p-4 flex flex-col">
          <h2 className="font-semibold mb-3">docker-compose.yml</h2>
          <div className="flex-1 bg-gray-900 rounded-lg p-4 overflow-auto">
            <pre className="text-xs text-gray-100 font-mono whitespace-pre">
              {services.length > 0 ? getYamlString() : "# Add services to generate docker-compose.yml"}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
