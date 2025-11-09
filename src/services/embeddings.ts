/**
 * Hybrid embeddings: Ollama for vectors + Claude for intelligent querying
 * - Ollama (nomic-embed-text): Fast, free, local embedding generation
 * - Claude API: Semantic query understanding and result refinement
 */

import Anthropic from "@anthropic-ai/sdk";

let initialized = false;
let apiKey = "";
let anthropic: Anthropic | null = null;
let ollamaHost = "http://localhost:11434";

// Embedding dimension for nomic-embed-text
const EMBEDDING_DIMENSION = 768;

export interface EmbeddedFile {
  path: string;
  content: string;
  embedding: number[];
  timestamp: Date;
  language: string;
  size: number;
  hash: string; // To detect file changes
}

export interface EmbeddingDatabase {
  version: number;
  lastUpdated: Date;
  embeddingDimension: number;
  files: EmbeddedFile[];
}

/**
 * Initialize embeddings with Claude API key for querying
 */
export function initializeEmbeddings(
  claudeApiKey?: string,
  ollamaHostUrl?: string
) {
  // Claude API is optional - only needed for enhanced search
  if (claudeApiKey) {
    apiKey = claudeApiKey;
    anthropic = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true, // Required for Electron renderer process
    });
  }

  if (ollamaHostUrl) {
    ollamaHost = ollamaHostUrl;
  }

  initialized = true;
  console.log(
    "Initialized Ollama embeddings" +
      (anthropic ? " + Claude querying" : " (Claude disabled)")
  );
}

export function isEmbeddingsInitialized(): boolean {
  return initialized;
}

/**
 * Generate embedding using Ollama (nomic-embed-text)
 * Fast, local, and free
 */
async function generateOllamaEmbedding(
  text: string,
  retries = 3
): Promise<number[]> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // Truncate very long text to prevent timeouts and EOF errors
      // Reduced to 2000 chars (~500 tokens) for maximum stability
      const truncatedText = text.length > 2000 ? text.substring(0, 2000) : text;

      console.log(
        `Generating Ollama embedding (attempt ${attempt}/${retries}) for text length:`,
        truncatedText.length
      );

      const response = await fetch(`${ollamaHost}/api/embeddings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: truncatedText, // Use the already-truncated text (max 2000 chars)
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Ollama error response (attempt ${attempt}):`, errorText);

        // If it's the last attempt, throw the error
        if (attempt === retries) {
          throw new Error(
            `Ollama API error: ${response.status} ${response.statusText} - ${errorText}`
          );
        }

        // Wait before retrying (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        continue;
      }

      const data = await response.json();

      if (!data.embedding || !Array.isArray(data.embedding)) {
        console.error("Invalid Ollama response structure:", data);

        if (attempt === retries) {
          throw new Error("Invalid embedding response from Ollama");
        }

        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        continue;
      }

      console.log(
        "✅ Successfully generated embedding, dimension:",
        data.embedding.length
      );
      return data.embedding;
    } catch (error) {
      console.error(`Error on attempt ${attempt}/${retries}:`, error);

      if (attempt === retries) {
        throw error;
      }

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  throw new Error("Failed to generate embedding after all retries");
}

/**
 * Generate embedding for text using Ollama
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!initialized) {
    throw new Error(
      "Embeddings not initialized. Call initializeEmbeddings() first."
    );
  }

  // Truncate to 15KB before sending to Ollama to prevent EOF errors
  const truncatedText = text.length > 15000 ? text.substring(0, 15000) : text;
  return generateOllamaEmbedding(truncatedText);
}

/**
 * Use Claude to understand search query and refine results
 */
export async function enhanceSearchWithClaude(
  query: string,
  topResults: Array<{ file: EmbeddedFile; similarity: number }>
): Promise<{
  explanation: string;
  rankedResults: Array<{
    file: EmbeddedFile;
    similarity: number;
    reason: string;
  }>;
}> {
  if (!anthropic) {
    // If Claude not available, return results as-is
    return {
      explanation: "Semantic search results based on vector similarity",
      rankedResults: topResults.map((r) => ({
        ...r,
        reason: `Similarity: ${(r.similarity * 100).toFixed(1)}%`,
      })),
    };
  }

  try {
    const resultsContext = topResults
      .map(
        (r, i) =>
          `${i + 1}. ${r.file.path} (similarity: ${(r.similarity * 100).toFixed(
            1
          )}%)\n` + `   Preview: ${r.file.content.substring(0, 200)}...`
      )
      .join("\n\n");

    const prompt = `You are a code search assistant. Analyze this search query and the top results.

Query: "${query}"

Top Results:
${resultsContext}

Provide:
1. A brief explanation of what the user is likely looking for
2. Re-rank these results based on semantic relevance (not just similarity score)
3. For each result, explain WHY it matches the query

Return as JSON:
{
  "explanation": "what the user is searching for",
  "rankedResults": [
    {
      "rank": 1,
      "path": "file path",
      "reason": "why this file matches"
    }
  ]
}`;

    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const analysis = JSON.parse(jsonMatch[0]);

    // Map Claude's ranking back to our results
    const rankedResults = analysis.rankedResults
      .map((cr: any) => {
        const original = topResults.find((r) => r.file.path === cr.path);
        return original
          ? {
              ...original,
              reason: cr.reason,
            }
          : null;
      })
      .filter(Boolean);

    return {
      explanation: analysis.explanation,
      rankedResults,
    };
  } catch (error) {
    console.error("Error enhancing search with Claude:", error);
    // Fallback to original results
    return {
      explanation: "Semantic search results based on vector similarity",
      rankedResults: topResults.map((r) => ({
        ...r,
        reason: `Similarity: ${(r.similarity * 100).toFixed(1)}%`,
      })),
    };
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Simple hash function for detecting file changes
 */
export function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString(36);
}

/**
 * Load embeddings database from localStorage
 */
export function loadEmbeddingsDB(): EmbeddingDatabase | null {
  try {
    const stored = localStorage.getItem("embeddings_db");
    if (!stored) return null;

    const parsed = JSON.parse(stored);
    // Convert date strings back to Date objects
    parsed.lastUpdated = new Date(parsed.lastUpdated);
    parsed.files = parsed.files.map((f: any) => ({
      ...f,
      timestamp: new Date(f.timestamp),
    }));

    return parsed;
  } catch (error) {
    console.error("Failed to load embeddings DB:", error);
    return null;
  }
}

/**
 * Save embeddings database to localStorage
 */
export function saveEmbeddingsDB(db: EmbeddingDatabase): void {
  try {
    localStorage.setItem("embeddings_db", JSON.stringify(db));
  } catch (error) {
    console.error("Failed to save embeddings DB:", error);
  }
}

/**
 * Embed a single file
 */
export async function embedFile(
  path: string,
  content: string,
  language: string
): Promise<EmbeddedFile> {
  // Skip empty files
  if (!content || content.trim().length === 0) {
    throw new Error("File is empty or has no content");
  }

  // Skip files that are too large (>200KB of text can crash Ollama)
  if (content.length > 200000) {
    throw new Error(
      `File too large (${(content.length / 1024).toFixed(
        0
      )}KB). Skipping to prevent Ollama crashes.`
    );
  }

  // Validate content length - truncate to 20KB to prevent EOF errors
  if (content.length > 20000) {
    console.warn(
      `File ${path} is large (${(content.length / 1024).toFixed(
        0
      )}KB), using first 20KB only...`
    );
    content = content.substring(0, 20000);
  }

  const embedding = await generateEmbedding(content);
  return {
    path,
    content: content.substring(0, 10000), // Store only first 10k chars
    embedding,
    timestamp: new Date(),
    language,
    size: content.length,
    hash: simpleHash(content),
  };
}

/**
 * Embed all files in a directory using Ollama
 */
export async function embedWorkspace(
  files: Array<{ path: string; content: string; language: string }>,
  onProgress?: (current: number, total: number) => void
): Promise<EmbeddingDatabase> {
  console.log(
    `Embedding ${files.length} files with Ollama (nomic-embed-text)...`
  );

  const embeddedFiles: EmbeddedFile[] = [];
  const failedFiles: Array<{ path: string; error: string }> = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    try {
      console.log(`Embedding file ${i + 1}/${files.length}: ${file.path}`);
      const embedded = await embedFile(file.path, file.content, file.language);
      embeddedFiles.push(embedded);
      onProgress?.(i + 1, files.length);

      // Small delay to avoid overwhelming Ollama (increased to 150ms for stability)
      if (i < files.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.error(`Failed to embed ${file.path}:`, errorMsg);
      failedFiles.push({ path: file.path, error: errorMsg });
      onProgress?.(i + 1, files.length);
    }
  }

  console.log(`Successfully embedded: ${embeddedFiles.length} files`);
  console.log(`Failed to embed: ${failedFiles.length} files`);

  if (failedFiles.length > 0) {
    console.error("Failed files:", failedFiles);
    // Show summary of failures
    const errorSummary = failedFiles
      .map((f) => `  - ${f.path}: ${f.error}`)
      .join("\n");
    console.warn(
      `\nEmbedding Summary:\n✅ Success: ${embeddedFiles.length}\n❌ Failed: ${failedFiles.length}\n\nFailed files:\n${errorSummary}`
    );
  }

  return {
    version: 1,
    lastUpdated: new Date(),
    embeddingDimension: EMBEDDING_DIMENSION,
    files: embeddedFiles,
  };
}

/**
 * Search for similar code using semantic similarity
 */
export async function searchSimilarCode(
  query: string,
  db: EmbeddingDatabase,
  topK: number = 5
): Promise<
  Array<{
    file: EmbeddedFile;
    similarity: number;
  }>
> {
  console.log("Starting search for query:", query);
  console.log("Database has", db.files.length, "files");

  try {
    const queryEmbedding = await generateEmbedding(query);
    console.log("Generated query embedding, dimension:", queryEmbedding.length);

    const results = db.files
      .map((file) => {
        const similarity = cosineSimilarity(queryEmbedding, file.embedding);
        return {
          file,
          similarity,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    console.log("Found", results.length, "results");
    console.log("Top result similarity:", results[0]?.similarity);

    return results;
  } catch (error) {
    console.error("Error in searchSimilarCode:", error);
    throw error;
  }
}

/**
 * Find files that need re-embedding (changed or new)
 */
export function findChangedFiles(
  currentFiles: Array<{ path: string; content: string; language: string }>,
  db: EmbeddingDatabase | null
): Array<{ path: string; content: string; language: string }> {
  if (!db) return currentFiles;

  const embeddedPaths = new Map(db.files.map((f) => [f.path, f.hash]));

  return currentFiles.filter((file) => {
    const existingHash = embeddedPaths.get(file.path);
    if (!existingHash) return true; // New file
    return simpleHash(file.content) !== existingHash; // Changed file
  });
}

/**
 * Update embeddings incrementally (only changed files)
 */
export async function updateEmbeddings(
  currentFiles: Array<{ path: string; content: string; language: string }>,
  onProgress?: (current: number, total: number) => void
): Promise<
  EmbeddingDatabase & { failedFiles?: Array<{ path: string; error: string }> }
> {
  const existingDB = loadEmbeddingsDB();
  const changedFiles = findChangedFiles(currentFiles, existingDB);

  if (changedFiles.length === 0 && existingDB) {
    console.log("No files changed, using cached embeddings");
    return existingDB;
  }

  console.log(
    `Embedding ${currentFiles.length} files with Ollama (nomic-embed-text)...`
  );

  const embeddedFiles: EmbeddedFile[] = [];
  const failedFiles: Array<{ path: string; error: string }> = [];

  for (let i = 0; i < currentFiles.length; i++) {
    const file = currentFiles[i];
    try {
      console.log(`[${i + 1}/${currentFiles.length}] Embedding: ${file.path}`);
      const embedded = await embedFile(file.path, file.content, file.language);
      embeddedFiles.push(embedded);
      onProgress?.(i + 1, currentFiles.length);

      // Small delay to avoid overwhelming Ollama
      if (i < currentFiles.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.error(
        `❌ [${i + 1}/${currentFiles.length}] Failed: ${
          file.path
        } - ${errorMsg}`
      );
      failedFiles.push({ path: file.path, error: errorMsg });
      onProgress?.(i + 1, currentFiles.length);
    }
  }

  console.log(`\n📊 Embedding Summary:`);
  console.log(`✅ Success: ${embeddedFiles.length}/${currentFiles.length}`);
  console.log(`❌ Failed: ${failedFiles.length}/${currentFiles.length}`);

  if (failedFiles.length > 0) {
    console.group("❌ Failed Files Details:");
    failedFiles.forEach((f, idx) => {
      console.log(`${idx + 1}. ${f.path}`);
      console.log(`   Error: ${f.error}`);
    });
    console.groupEnd();
  }

  return {
    version: 1,
    lastUpdated: new Date(),
    embeddingDimension: EMBEDDING_DIMENSION,
    files: embeddedFiles,
    failedFiles: failedFiles.length > 0 ? failedFiles : undefined,
  };
}
