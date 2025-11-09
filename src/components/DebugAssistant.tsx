import { useState, useEffect, useRef } from "react";
import {
  Brain,
  Send,
  Sparkles,
  Clock,
  AlertTriangle,
  CheckCircle,
  Info,
  Zap,
  GitCommit,
  FileText,
  Container,
  Code,
} from "lucide-react";
import {
  correlateDebugIssues,
  answerDebugQuestion,
  detectProactiveIssues,
  generateQuickFix,
  isClaudeInitialized,
  type DebugContext,
  type DebugAnalysis,
} from "../services/claude";
import { useDebugContextStore } from "../stores/debugContextStore";
import { useWorkspaceStore } from "../stores/workspaceStore";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  analysis?: DebugAnalysis;
}

interface ProactiveIssue {
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  suggestedAction: string;
}

export default function DebugAssistant() {
  const debugContext = useDebugContextStore();
  const { debugAssistant, setDebugAssistantState } = useWorkspaceStore();
  
  // Initialize from persisted state
  const [messages, setMessages] = useState<ChatMessage[]>(debugAssistant.messages);
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [proactiveIssues, setProactiveIssues] = useState<ProactiveIssue[]>(debugAssistant.proactiveIssues);
  const [currentAnalysis, setCurrentAnalysis] = useState<DebugAnalysis | null>(
    debugAssistant.currentAnalysis
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Persist state changes
  useEffect(() => {
    setDebugAssistantState({
      messages,
      proactiveIssues,
      currentAnalysis,
    });
  }, [messages, proactiveIssues, currentAnalysis, setDebugAssistantState]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const claudeInitialized = isClaudeInitialized();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Proactively detect issues when context changes
  useEffect(() => {
    if (!claudeInitialized) return;

    const detectIssues = async () => {
      const context = buildDebugContext();
      if (!context.logs && !context.gitHistory) return;

      try {
        const issues = await detectProactiveIssues(context);
        setProactiveIssues(issues);
      } catch (error) {
        console.error("Failed to detect proactive issues:", error);
      }
    };

    // Debounce detection
    const timer = setTimeout(detectIssues, 2000);
    return () => clearTimeout(timer);
  }, [
    debugContext.recentLogs,
    debugContext.recentCommits,
    debugContext.dockerContainers,
    claudeInitialized,
  ]);

  const buildDebugContext = (): DebugContext => {
    return {
      logs: debugContext.recentLogs.join("\n").slice(-5000), // Last 5000 chars
      code: debugContext.openFiles[0] || undefined, // Use first open file as current
      gitHistory: debugContext.recentCommits
        .map(
          (c) =>
            `${c.hash.slice(0, 7)} - ${
              c.message
            } (${c.timestamp.toISOString()})`
        )
        .join("\n"),
      dockerStats:
        debugContext.dockerContainers.length > 0
          ? `Containers: ${debugContext.dockerContainers
              .map((c) => `${c.name} (${c.state})`)
              .join(", ")}`
          : undefined,
      errorMessage: debugContext.activeIssue || undefined,
    };
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !claudeInitialized) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsProcessing(true);

    try {
      const context = buildDebugContext();
      const answer = await answerDebugQuestion(input, context);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: answer,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `Error: ${error.message}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!claudeInitialized) return;

    setIsAnalyzing(true);
    try {
      const context = buildDebugContext();

      // Validate we have meaningful context (not just empty strings)
      const hasLogs = context.logs && context.logs.trim().length > 0;
      const hasGitHistory =
        context.gitHistory && context.gitHistory.trim().length > 0;
      const hasCode = context.code && context.code.trim().length > 0;
      const hasDocker =
        context.dockerStats && context.dockerStats.trim().length > 0;

      if (!hasLogs && !hasGitHistory && !hasCode && !hasDocker) {
        const warningMessage: ChatMessage = {
          id: Date.now().toString(),
          role: "assistant",
          content:
            'I don\'t have enough context to analyze. Please:\n\n1. Open the Log Analyzer and load some logs\n2. Use Git Manager to see recent commits\n3. Open a code file in Code Reviewer\n4. Check Docker Manager for container stats\n\n**Or ask me a specific question about your project!** For example:\n- "What does this project do?"\n- "Explain the architecture"\n- "How does the semantic search feature work?"\n- "What are the main components?"',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, warningMessage]);
        return;
      }

      const analysis = await correlateDebugIssues(context);
      setCurrentAnalysis(analysis);

      // Add analysis to chat
      const analysisMessage: ChatMessage = {
        id: Date.now().toString(),
        role: "assistant",
        content: `I've analyzed your debugging context.\n\n**Root Cause:** ${
          analysis.rootCause
        }\n\n**Affected Components:** ${analysis.affectedComponents.join(
          ", "
        )}\n\nSee the suggested fixes below.`,
        timestamp: new Date(),
        analysis,
      };
      setMessages((prev) => [...prev, analysisMessage]);
    } catch (error: any) {
      const errorMessage: ChatMessage = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Sorry, I encountered an error while analyzing: ${error.message}\n\nTips:\n- Make sure you have context loaded (logs, git commits, code files)\n- Try asking a specific question instead of full analysis\n- Simplify the context by focusing on one tool at a time`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleQuickFix = async (issue: ProactiveIssue) => {
    if (!claudeInitialized) return;

    setIsProcessing(true);
    try {
      const context = buildDebugContext();
      const fix = await generateQuickFix(issue.description, context);

      const fixMessage: ChatMessage = {
        id: Date.now().toString(),
        role: "assistant",
        content: `**Quick Fix for: ${issue.title}**\n\n${
          fix.explanation
        }\n\n**Steps:**\n${fix.steps
          .map((s, i) => `${i + 1}. ${s}`)
          .join("\n")}\n\n${
          fix.commands
            ? `**Commands:**\n\`\`\`\n${fix.commands.join("\n")}\n\`\`\`\n`
            : ""
        }${
          fix.codeChanges
            ? `**Code Changes:**\n${fix.codeChanges
                .map((c) => `- ${c.file}: ${c.change}`)
                .join("\n")}`
            : ""
        }`,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, fixMessage]);
    } catch (error: any) {
      alert("Failed to generate fix: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "border-red-500 bg-red-50 text-red-700";
      case "warning":
        return "border-yellow-500 bg-yellow-50 text-yellow-700";
      default:
        return "border-blue-500 bg-blue-50 text-blue-700";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <AlertTriangle className="w-5 h-5" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "logs":
        return <FileText className="w-4 h-4" />;
      case "git":
        return <GitCommit className="w-4 h-4" />;
      case "docker":
        return <Container className="w-4 h-4" />;
      case "code":
        return <Code className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-full flex">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-500" />
            <div>
              <h1 className="text-2xl font-bold">AI Debug Assistant</h1>
              <p className="text-sm text-gray-500">
                Ask me anything about your logs, code, git history, and docker
                containers
              </p>
            </div>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !claudeInitialized}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            {isAnalyzing ? "Analyzing..." : "Full Analysis"}
          </button>
        </div>

        {!claudeInitialized && (
          <div className="m-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700">
            ⚠️ Claude not initialized. Set your API key in Settings.
          </div>
        )}

        {/* Chat Messages */}
        <div className="flex-1 overflow-auto p-4 space-y-4 bg-gray-50">
          {messages.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <Brain className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p className="text-lg font-medium mb-2">
                Start a debugging conversation
              </p>
              <p className="text-sm">
                Ask me about errors in your logs, recent code changes, or Docker
                container issues
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
                <button
                  onClick={() =>
                    setInput("Why did my application crash at 3:42 PM?")
                  }
                  className="p-3 bg-white border rounded-lg hover:bg-gray-50 text-sm"
                >
                  <span className="text-purple-500">💡</span> Why did my app
                  crash?
                </button>
                <button
                  onClick={() =>
                    setInput("What's causing the memory leak in my container?")
                  }
                  className="p-3 bg-white border rounded-lg hover:bg-gray-50 text-sm"
                >
                  <span className="text-purple-500">💡</span> Find memory leaks
                </button>
                <button
                  onClick={() =>
                    setInput(
                      "Which recent commit introduced the database errors?"
                    )
                  }
                  className="p-3 bg-white border rounded-lg hover:bg-gray-50 text-sm"
                >
                  <span className="text-purple-500">💡</span> Trace commit
                  issues
                </button>
                <button
                  onClick={() => setInput("Analyze errors in the last hour")}
                  className="p-3 bg-white border rounded-lg hover:bg-gray-50 text-sm"
                >
                  <span className="text-purple-500">💡</span> Recent error
                  analysis
                </button>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-3xl ${
                  msg.role === "user"
                    ? "bg-purple-500 text-white"
                    : "bg-white border"
                } rounded-lg p-4 shadow-sm`}
              >
                <div className="flex items-start gap-2 mb-2">
                  {msg.role === "assistant" && (
                    <Brain className="w-5 h-5 text-purple-500 mt-1" />
                  )}
                  <div className="flex-1">
                    <div className="text-sm opacity-70 mb-1">
                      {msg.role === "user" ? "You" : "AI Assistant"}
                    </div>
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {/* Show analysis if available */}
                    {msg.analysis && (
                      <div className="mt-4 space-y-3 border-t pt-3">
                        <div>
                          <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                            <Zap className="w-4 h-4" />
                            Suggested Fixes:
                          </h4>
                          <div className="space-y-2">
                            {msg.analysis.suggestedFixes.map((fix, i) => (
                              <div
                                key={i}
                                className="p-2 bg-green-50 border border-green-200 rounded text-sm"
                              >
                                <div className="font-medium">
                                  {fix.description}
                                </div>
                                <div className="text-gray-600 text-xs mt-1">
                                  {fix.action}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  Risk: {fix.risk}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-xs opacity-60 text-right">
                  {msg.timestamp.toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-white border rounded-lg p-4 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500"></div>
                  <span className="text-sm">AI is thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-white border-t p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder="Ask me about your debugging context..."
              className="flex-1 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
              disabled={!claudeInitialized}
            />
            <button
              onClick={handleSendMessage}
              disabled={isProcessing || !input.trim() || !claudeInitialized}
              className="px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Context & Proactive Issues */}
      <div className="w-96 bg-white border-l flex flex-col">
        {/* Context Panel */}
        <div className="p-4 border-b">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Info className="w-4 h-4" />
            Current Context
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
              <FileText className="w-4 h-4 text-green-500" />
              <span>Logs: {debugContext.recentLogs.length} entries</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
              <GitCommit className="w-4 h-4 text-blue-500" />
              <span>
                Git: {debugContext.recentCommits.length} recent commits
              </span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
              <Container className="w-4 h-4 text-purple-500" />
              <span>
                Docker: {debugContext.dockerContainers.length} containers
              </span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
              <Code className="w-4 h-4 text-orange-500" />
              <span>Code: {debugContext.openFiles.length} files</span>
            </div>
          </div>
        </div>

        {/* Proactive Issues */}
        <div className="flex-1 overflow-auto p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-500" />
            Proactive Insights
          </h3>

          {proactiveIssues.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
              <p className="text-xs">No issues detected</p>
              <p className="text-xs text-gray-400 mt-1">
                AI is monitoring your context
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {proactiveIssues.map((issue, i) => (
                <div
                  key={i}
                  className={`border-l-4 rounded p-3 ${getSeverityColor(
                    issue.severity
                  )}`}
                >
                  <div className="flex items-start gap-2 mb-2">
                    {getSeverityIcon(issue.severity)}
                    <div className="flex-1">
                      <div className="font-semibold text-sm">{issue.title}</div>
                      <div className="text-xs mt-1 opacity-90">
                        {issue.description}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleQuickFix(issue)}
                    disabled={isProcessing}
                    className="mt-2 w-full px-3 py-1.5 bg-white/50 hover:bg-white/80 rounded text-xs font-medium transition disabled:opacity-50"
                  >
                    <Zap className="w-3 h-3 inline mr-1" />
                    Quick Fix
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Timeline View */}
        {currentAnalysis && currentAnalysis.timeline.length > 0 && (
          <div className="border-t p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Event Timeline
            </h3>
            <div className="space-y-2 max-h-64 overflow-auto">
              {currentAnalysis.timeline.map((event, i) => (
                <div key={i} className="flex gap-2 text-xs">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        event.impact === "high"
                          ? "bg-red-500"
                          : event.impact === "medium"
                          ? "bg-yellow-500"
                          : "bg-blue-500"
                      }`}
                    />
                    {i < currentAnalysis.timeline.length - 1 && (
                      <div className="w-0.5 h-full bg-gray-300 my-1" />
                    )}
                  </div>
                  <div className="flex-1 pb-3">
                    <div className="flex items-center gap-2 mb-1">
                      {getSourceIcon(event.source)}
                      <span className="font-medium">{event.timestamp}</span>
                    </div>
                    <div className="text-gray-600">{event.event}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
