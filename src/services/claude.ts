import Anthropic from "@anthropic-ai/sdk";
import { CodeReview, LogAnalysis, LogEntry } from "../types";

let client: Anthropic | null = null;

export function initializeClaude(apiKey: string) {
  client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true, // Safe in Electron: API key is stored locally, not exposed to web
  });
}

export function isClaudeInitialized(): boolean {
  return client !== null;
}

export async function generateCommitMessage(
  diff: string,
  files: string[]
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Generate a conventional commit message for these changes:

Staged files:
${files.join("\n")}

Diff:
${diff}

Rules:
- Use format: type(scope): description
- Types: feat, fix, docs, style, refactor, test, chore
- Be specific and concise
- Use imperative mood

Return ONLY the commit message, nothing else.`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

export async function naturalLanguageToCommand(
  description: string
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: `Convert this natural language request to a shell command:

"${description}"

Return ONLY the command, no explanations or markdown.`,
      },
    ],
  });

  return message.content[0].type === "text"
    ? message.content[0].text.trim()
    : "";
}

export async function explainCommand(command: string): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Explain this command in simple terms:

${command}

Cover:
1. What it does
2. Each part of the command
3. When to use it
4. Any warnings`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

// Existing functions...

// Docker Analysis
export async function analyzeDockerLogs(logs: string): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Analyze these Docker container logs and provide insights:

${logs}

Identify:
1. Any errors or warnings
2. Performance issues
3. Security concerns
4. Unusual patterns
5. Recommendations for improvement

Be concise and actionable.`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

// ============================================================
// DOCKER COMPOSE AI FEATURES
// ============================================================

export interface DockerServiceSuggestion {
  name: string;
  image: string;
  ports?: Array<{ host: string; container: string }>;
  environment?: Array<{ key: string; value: string }>;
  volumes?: Array<{ host: string; container: string }>;
  networks?: string[];
  restart?: string;
  depends_on?: string[];
  reasoning: string;
}

/**
 * Generate a complete service configuration from natural language
 */
export async function generateDockerService(
  description: string
): Promise<DockerServiceSuggestion> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Generate a Docker Compose service configuration for: "${description}"

You MUST respond with ONLY a valid JSON object. Start with { and end with }.

JSON format:
{
  "name": "service_name",
  "image": "docker-image:tag",
  "ports": [{"host": "8080", "container": "80"}],
  "environment": [{"key": "NODE_ENV", "value": "production"}],
  "volumes": [{"host": "./data", "container": "/app/data"}],
  "networks": ["default"],
  "restart": "unless-stopped",
  "depends_on": ["other_service"],
  "reasoning": "Brief explanation of configuration choices"
}

Use best practices:
- Choose appropriate official images
- Set recommended environment variables
- Configure essential volumes for data persistence
- Use standard port mappings
- Apply proper restart policies

CRITICAL: Your entire response must be valid JSON. No markdown, no explanations outside the JSON.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleanedResponse);
}

/**
 * Optimize existing docker-compose.yml configuration
 */
export async function optimizeDockerCompose(
  yamlContent: string
): Promise<{
  suggestions: Array<{
    service: string;
    category: "performance" | "security" | "reliability" | "best-practice";
    issue: string;
    recommendation: string;
    priority: "high" | "medium" | "low";
  }>;
  summary: string;
}> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3072,
    messages: [
      {
        role: "user",
        content: `Analyze this docker-compose.yml and suggest optimizations:

\`\`\`yaml
${yamlContent}
\`\`\`

You MUST respond with ONLY a valid JSON object.

JSON format:
{
  "suggestions": [
    {
      "service": "service_name",
      "category": "performance|security|reliability|best-practice",
      "issue": "What could be improved",
      "recommendation": "Specific action to take",
      "priority": "high|medium|low"
    }
  ],
  "summary": "Overall assessment of the configuration"
}

Focus on:
- Security vulnerabilities (exposed secrets, privileged mode, etc.)
- Performance optimizations (resource limits, health checks)
- Reliability improvements (restart policies, depends_on ordering)
- Best practices (proper networking, volume management)

CRITICAL: Your entire response must be valid JSON. No markdown.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleanedResponse);
}

/**
 * Suggest environment variables for a specific service
 */
export async function suggestEnvironmentVariables(
  serviceName: string,
  image: string
): Promise<Array<{ key: string; value: string; description: string }>> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1536,
    messages: [
      {
        role: "user",
        content: `Suggest essential environment variables for a Docker service:

Service: ${serviceName}
Image: ${image}

You MUST respond with ONLY a valid JSON array. Start with [ and end with ].

JSON format:
[
  {
    "key": "ENV_VAR_NAME",
    "value": "recommended_value",
    "description": "What this variable does"
  }
]

Include commonly needed variables for this service type. CRITICAL: Return only valid JSON array.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "[]";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBracket = cleanedResponse.indexOf("[");
  const lastBracket = cleanedResponse.lastIndexOf("]");

  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    cleanedResponse = cleanedResponse.substring(firstBracket, lastBracket + 1);
  }

  return JSON.parse(cleanedResponse);
}

/**
 * Natural language to Docker Compose conversion
 */
export async function naturalLanguageToDockerCompose(
  description: string
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3072,
    messages: [
      {
        role: "user",
        content: `Convert this description to a complete docker-compose.yml:

"${description}"

Return ONLY the YAML content, properly formatted. No markdown code blocks, no explanations.
Start with "version: '3.8'" and include all necessary services, networks, and volumes.

Use best practices and include:
- Appropriate restart policies
- Health checks where applicable
- Proper networking
- Volume management
- Environment variables

Return ONLY the raw YAML content.`,
      },
    ],
  });

  let yaml = message.content[0].type === "text" ? message.content[0].text : "";
  
  // Clean up any markdown formatting
  yaml = yaml.replace(/```yaml\s*/g, "").replace(/```\s*/g, "").trim();
  
  return yaml;
}

// Log Analysis
export async function analyzeLogs(
  logs: string,
  context?: string
): Promise<LogAnalysis> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3072,
    messages: [
      {
        role: "user",
        content: `Analyze these application logs${
          context ? ` (${context})` : ""
        }:

${logs}

Provide analysis in JSON format:
{
  "summary": "Brief overview of what's happening",
  "errorCount": number,
  "warningCount": number,
  "insights": ["key insight 1", "key insight 2"],
  "recommendations": ["actionable recommendation 1", "recommendation 2"]
}

Focus on:
- Error patterns and root causes
- Performance bottlenecks
- Security issues
- Anomalies
- Actionable recommendations

Return ONLY valid JSON, no other text.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";
  const cleanedResponse = responseText
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  return JSON.parse(cleanedResponse);
}

export async function parseLogEntry(logLine: string): Promise<LogEntry> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: `Parse this log entry into structured data:

${logLine}

Return JSON:
{
  "timestamp": "ISO timestamp if found",
  "level": "ERROR|WARN|INFO|DEBUG",
  "message": "main message"
}

Return ONLY valid JSON.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";
  const cleanedResponse = responseText
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
  const parsed = JSON.parse(cleanedResponse);

  return {
    ...parsed,
    raw: logLine,
  };
}

// Code Review
export async function reviewCode(
  code: string,
  language: string,
  fileName: string
): Promise<CodeReview> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `Review this ${language} code from ${fileName}:

\`\`\`${language}
${code}
\`\`\`

Provide comprehensive code review in JSON format:
{
  "summary": "Overall assessment",
  "score": 0-100,
  "issues": [
    {
      "line": number,
      "severity": "error|warning|info",
      "category": "security|performance|style|bug|maintainability",
      "message": "Issue description",
      "suggestion": "How to fix"
    }
  ],
  "improvements": ["general improvement 1", "improvement 2"],
  "securityIssues": [same format as issues],
  "performanceIssues": [same format as issues]
}

Focus on:
- Security vulnerabilities
- Performance bottlenecks
- Code smells
- Best practices violations
- Potential bugs
- Maintainability issues

Be specific with line numbers. Return ONLY valid JSON.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";
  const cleanedResponse = responseText
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  return JSON.parse(cleanedResponse);
}

export async function suggestCodeImprovement(
  code: string,
  language: string,
  issue: string
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Improve this ${language} code to fix: ${issue}

Current code:
\`\`\`${language}
${code}
\`\`\`

Provide:
1. Improved code
2. Brief explanation of changes

Format:
\`\`\`${language}
[improved code]
\`\`\`

Explanation: [why this is better]`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

// ============================================================
// AI DEBUGGING ASSISTANT - Cross-tool analysis
// ============================================================

export interface DebugContext {
  logs?: string;
  code?: string;
  gitHistory?: string;
  dockerStats?: string;
  timeRange?: { start: string; end: string };
  errorMessage?: string;
}

export interface DebugAnalysis {
  rootCause: string;
  affectedComponents: string[];
  timeline: Array<{
    timestamp: string;
    event: string;
    source: "logs" | "git" | "docker" | "code";
    impact: "high" | "medium" | "low";
  }>;
  suggestedFixes: Array<{
    description: string;
    action: string;
    risk: "low" | "medium" | "high";
  }>;
  relatedIssues: string[];
}

/**
 * Correlates issues across logs, code, git history, and docker
 * This is the core of the conversational debugging assistant
 */
export async function correlateDebugIssues(
  context: DebugContext
): Promise<DebugAnalysis> {
  if (!client) throw new Error("Claude not initialized");

  const contextParts: string[] = [];

  if (context.errorMessage) {
    contextParts.push(`ERROR MESSAGE:\n${context.errorMessage}\n`);
  }

  if (context.logs) {
    contextParts.push(`RECENT LOGS:\n${context.logs}\n`);
  }

  if (context.code) {
    contextParts.push(`RELEVANT CODE:\n${context.code}\n`);
  }

  if (context.gitHistory) {
    contextParts.push(`GIT HISTORY (recent commits):\n${context.gitHistory}\n`);
  }

  if (context.dockerStats) {
    contextParts.push(`DOCKER STATS:\n${context.dockerStats}\n`);
  }

  if (context.timeRange) {
    contextParts.push(
      `TIME RANGE: ${context.timeRange.start} to ${context.timeRange.end}\n`
    );
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are an expert debugging assistant. Analyze this multi-source debugging context and provide comprehensive analysis.

${contextParts.join("\n")}

You MUST respond with ONLY a valid JSON object. Do not include any explanatory text before or after the JSON.

JSON format:
{
  "rootCause": "Clear explanation of what caused the issue",
  "affectedComponents": ["component1", "component2"],
  "timeline": [
    {
      "timestamp": "ISO timestamp or relative time",
      "event": "What happened",
      "source": "logs|git|docker|code",
      "impact": "high|medium|low"
    }
  ],
  "suggestedFixes": [
    {
      "description": "What to fix",
      "action": "Specific action to take",
      "risk": "low|medium|high"
    }
  ],
  "relatedIssues": ["Other potential issues that might be related"]
}

Focus on:
1. Connecting events across different sources (logs, git commits, docker stats)
2. Building a timeline of what led to the issue
3. Identifying the root cause, not just symptoms
4. Providing actionable fixes with risk assessment

CRITICAL: Your entire response must be valid JSON. Start with { and end with }. No markdown, no explanations.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  // More aggressive JSON extraction
  let cleanedResponse = responseText.trim();

  // Remove markdown code blocks
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  // Find first { and last }
  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Failed to parse AI response:", cleanedResponse);
    throw new Error(
      "AI returned invalid JSON. Please try again or simplify your context."
    );
  }
}

/**
 * Answer free-form debugging questions with full context
 */
export async function answerDebugQuestion(
  question: string,
  context: DebugContext
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const contextParts: string[] = [];

  if (context.logs) {
    contextParts.push(`LOGS:\n${context.logs}`);
  }

  if (context.code) {
    contextParts.push(`CODE:\n${context.code}`);
  }

  if (context.gitHistory) {
    contextParts.push(`GIT HISTORY:\n${context.gitHistory}`);
  }

  if (context.dockerStats) {
    contextParts.push(`DOCKER STATS:\n${context.dockerStats}`);
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `You are a debugging assistant. The developer asks:

"${question}"

Here is the relevant context:

${contextParts.join("\n\n")}

Provide a clear, actionable answer. Reference specific files, line numbers, timestamps, or commits when relevant. If you need more information, ask clarifying questions.`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

/**
 * Proactively detect issues by analyzing patterns
 */
export async function detectProactiveIssues(context: DebugContext): Promise<
  Array<{
    severity: "critical" | "warning" | "info";
    title: string;
    description: string;
    suggestedAction: string;
  }>
> {
  if (!client) throw new Error("Claude not initialized");

  const contextParts: string[] = [];

  if (context.logs) {
    contextParts.push(`LOGS:\n${context.logs}`);
  }

  if (context.dockerStats) {
    contextParts.push(`DOCKER STATS:\n${context.dockerStats}`);
  }

  if (context.gitHistory) {
    contextParts.push(`RECENT COMMITS:\n${context.gitHistory}`);
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Analyze this system data and proactively detect potential issues before they become critical.

${contextParts.join("\n\n")}

Look for:
- Unusual patterns in logs (increasing errors, repeated warnings)
- Resource issues in Docker (memory leaks, CPU spikes)
- Risky recent commits (potential breaking changes)
- Security concerns

You MUST respond with ONLY a valid JSON array. Start with [ and end with ].

JSON format:
[
  {
    "severity": "critical|warning|info",
    "title": "Short issue title",
    "description": "What's wrong",
    "suggestedAction": "What to do about it"
  }
]

CRITICAL: Your entire response must be valid JSON array. No markdown, no explanations.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "[]";

  let cleanedResponse = responseText.trim();

  // Remove markdown code blocks
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  // Find first [ and last ]
  const firstBracket = cleanedResponse.indexOf("[");
  const lastBracket = cleanedResponse.lastIndexOf("]");

  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    cleanedResponse = cleanedResponse.substring(firstBracket, lastBracket + 1);
  }

  try {
    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Failed to parse proactive issues:", cleanedResponse);
    return []; // Return empty array on error
  }
}

/**
 * Generate a quick fix for a specific issue
 */
export async function generateQuickFix(
  issueDescription: string,
  context: DebugContext
): Promise<{
  explanation: string;
  steps: string[];
  commands?: string[];
  codeChanges?: Array<{ file: string; change: string }>;
}> {
  if (!client) throw new Error("Claude not initialized");

  const contextParts: string[] = [];

  if (context.code) {
    contextParts.push(`RELEVANT CODE:\n${context.code}`);
  }

  if (context.logs) {
    contextParts.push(`ERROR LOGS:\n${context.logs}`);
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Generate a quick fix for this issue:

ISSUE: ${issueDescription}

${contextParts.join("\n\n")}

You MUST respond with ONLY a valid JSON object. Start with { and end with }.

JSON format:
{
  "explanation": "Why this fixes the issue",
  "steps": ["Step 1", "Step 2", "Step 3"],
  "commands": ["Optional shell commands to run"],
  "codeChanges": [
    {
      "file": "path/to/file.ts",
      "change": "Code changes to make"
    }
  ]
}

Make it actionable and specific. CRITICAL: Your entire response must be valid JSON. No markdown, no explanations outside the JSON.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();

  // Remove markdown code blocks
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  // Find first { and last }
  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Failed to parse quick fix:", cleanedResponse);
    throw new Error("AI returned invalid format. Please try again.");
  }
}

// SQL Query Generation
export async function generateSQLQuery(
  description: string,
  schema: any
): Promise<string> {
  if (!client) throw new Error("Claude not initialized");

  const schemaInfo = schema.tables
    .map(
      (table: any) =>
        `Table: ${table.name}\nColumns: ${table.columns.map((c: any) => `${c.name} (${c.type})`).join(", ")}`
    )
    .join("\n\n");

  const relationships = schema.relationships
    .map((rel: any) => `${rel.from.table}.${rel.from.column} -> ${rel.to.table}.${rel.to.column}`)
    .join("\n");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `You are a SQL expert. Generate a SQL query based on this description.

User Request: ${description}

Database Schema:
${schemaInfo}

${relationships ? `Relationships:\n${relationships}` : ""}

Rules:
- Generate clean, optimized SQL
- Use proper joins based on relationships
- Add helpful comments
- Include WHERE clauses if filtering is mentioned
- Use appropriate SQL functions (COUNT, SUM, AVG, etc.) if aggregation is needed
- Format the query nicely with proper indentation

Return ONLY the SQL query, nothing else.`,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

// Parse schema from SQL file
export async function parseSchemaFromSQL(sqlContent: string): Promise<any> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `Parse this SQL schema and extract table definitions and relationships. Return a JSON object with this structure:
{
  "tables": [
    {
      "name": "table_name",
      "columns": [
        {"name": "column_name", "type": "data_type", "isPrimaryKey": boolean, "isForeignKey": boolean}
      ]
    }
  ],
  "relationships": [
    {
      "from": {"table": "table1", "column": "col1"},
      "to": {"table": "table2", "column": "col2"},
      "type": "one-to-many"
    }
  ]
}

SQL Schema:
${sqlContent}

Return ONLY the JSON object, no explanations.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Failed to parse schema:", cleanedResponse);
    throw new Error("Failed to parse SQL schema. Please check the format.");
  }
}

// Optimize SQL query
export async function optimizeSQLQuery(query: string): Promise<{ optimized: string; explanation: string }> {
  if (!client) throw new Error("Claude not initialized");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Analyze and optimize this SQL query. Provide the optimized version and explain what was improved.

Original Query:
${query}

Return a JSON object:
{
  "optimized": "optimized SQL query here",
  "explanation": "What was optimized and why"
}

Return ONLY the JSON object.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Failed to parse optimization:", cleanedResponse);
    throw new Error("Failed to optimize query. Please try again.");
  }
}

/**
 * Generate Dockerfile(s) based on repository analysis
 */
export async function generateDockerfiles(
  repoPath: string
): Promise<{
  projectType: "frontend" | "backend" | "fullstack" | "unknown";
  files: Array<{ name: string; content: string; description: string }>;
  composeIncluded: boolean;
}> {
  if (!client) throw new Error("Claude not initialized");

  // Read repository structure
  const fileList = await window.electronAPI.listFiles(repoPath);
  if (!fileList.success || !fileList.data) {
    throw new Error("Failed to read repository");
  }

  // Get package.json if exists
  let packageJson = "";
  const packagePath = `${repoPath}/package.json`;
  const pkgResult = await window.electronAPI.readFile(packagePath);
  if (pkgResult.success && pkgResult.data) {
    packageJson = pkgResult.data;
  }

  // Get frontend package.json if exists
  let frontendPackageJson = "";
  const frontendPkgPath = `${repoPath}/frontend/package.json`;
  const frontendPkgResult = await window.electronAPI.readFile(frontendPkgPath);
  if (frontendPkgResult.success && frontendPkgResult.data) {
    frontendPackageJson = frontendPkgResult.data;
  }

  // Get backend package.json if exists
  let backendPackageJson = "";
  const backendPkgPath = `${repoPath}/backend/package.json`;
  const backendPkgResult = await window.electronAPI.readFile(backendPkgPath);
  if (backendPkgResult.success && backendPkgResult.data) {
    backendPackageJson = backendPkgResult.data;
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8000,
    messages: [
      {
        role: "user",
        content: `Analyze this repository and generate appropriate Dockerfile(s) and docker-compose.yml if needed.

Repository path: ${repoPath}

File structure (first 100 files):
${fileList.data.slice(0, 100).join("\n")}

${packageJson ? `Root package.json:\n${packageJson}\n` : ""}
${frontendPackageJson ? `Frontend package.json:\n${frontendPackageJson}\n` : ""}
${backendPackageJson ? `Backend package.json:\n${backendPackageJson}\n` : ""}

Analyze and determine:
1. Is this frontend only, backend only, or fullstack?
2. What technologies are used (React, Vue, Node, Python, etc.)?
3. Generate appropriate Dockerfile(s)
4. If fullstack or multiple services, include docker-compose.yml

Return a JSON object:
{
  "projectType": "frontend|backend|fullstack|unknown",
  "analysis": "Brief analysis of the project structure",
  "files": [
    {
      "name": "Dockerfile" or "frontend/Dockerfile" or "backend/Dockerfile",
      "content": "Full Dockerfile content with best practices",
      "description": "What this Dockerfile does"
    }
  ],
  "composeIncluded": true/false
}

Best practices to include:
- Multi-stage builds
- Non-root user
- .dockerignore recommendations
- Health checks
- Proper caching layers
- Security considerations

Return ONLY the JSON object.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "{}";

  let cleanedResponse = responseText.trim();
  cleanedResponse = cleanedResponse
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleanedResponse.indexOf("{");
  const lastBrace = cleanedResponse.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
  }

  try {
    const result = JSON.parse(cleanedResponse);
    return {
      projectType: result.projectType || "unknown",
      files: result.files || [],
      composeIncluded: result.composeIncluded || false,
    };
  } catch (error) {
    console.error("Failed to parse Dockerfile generation:", cleanedResponse);
    throw new Error("Failed to generate Dockerfiles. Please try again.");
  }
}
