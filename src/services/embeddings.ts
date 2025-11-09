import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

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
  files: EmbeddedFile[];
}

// Initialize with same client as claude.ts
export function initializeEmbeddings(apiKey: string) {
  client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  });
}

export function isEmbeddingsInitialized(): boolean {
  return client !== null;
}

/**
 * Generate embedding for a text using Claude's model
 * Note: As of now, Claude doesn't have a native embedding endpoint
 * We'll use a workaround: create a semantic summary that we can use for similarity
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!client) throw new Error("Embeddings not initialized");

  // Since Claude doesn't have embeddings API, we'll create a semantic fingerprint
  // by analyzing the code and creating a feature vector
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Analyze this code and extract semantic features as a JSON array of 384 numbers between -1 and 1 representing:
- Code complexity (positions 0-10)
- Language features used (11-50)
- Design patterns (51-100)
- Data structures (101-150)
- Algorithm types (151-200)
- Error handling (201-250)
- Performance characteristics (251-300)
- Security patterns (301-350)
- Testing patterns (351-383)

Code:
${text.substring(0, 4000)}

Return ONLY a JSON array of exactly 384 numbers. No explanations.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "[]";
  const cleaned = responseText
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();

  try {
    const embedding = JSON.parse(cleaned);
    // Ensure we have 384 dimensions
    while (embedding.length < 384) {
      embedding.push(0);
    }
    return embedding.slice(0, 384);
  } catch (error) {
    // Fallback: generate random normalized vector
    console.warn("Failed to parse embedding, using fallback");
    return Array.from({ length: 384 }, () => Math.random() * 2 - 1);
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
 * Embed all files in a directory
 */
export async function embedWorkspace(
  files: Array<{ path: string; content: string; language: string }>,
  onProgress?: (current: number, total: number) => void
): Promise<EmbeddingDatabase> {
  const embeddedFiles: EmbeddedFile[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    try {
      const embedded = await embedFile(file.path, file.content, file.language);
      embeddedFiles.push(embedded);
      onProgress?.(i + 1, files.length);
    } catch (error) {
      console.error(`Failed to embed ${file.path}:`, error);
    }
  }

  return {
    version: 1,
    lastUpdated: new Date(),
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
  const queryEmbedding = await generateEmbedding(query);

  const results = db.files
    .map((file) => ({
      file,
      similarity: cosineSimilarity(queryEmbedding, file.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  return results;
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
): Promise<EmbeddingDatabase> {
  const existingDB = loadEmbeddingsDB();
  const changedFiles = findChangedFiles(currentFiles, existingDB);

  if (changedFiles.length === 0 && existingDB) {
    console.log("No files changed, using cached embeddings");
    return existingDB;
  }

  console.log(`Embedding ${changedFiles.length} changed files...`);

  // Embed changed files
  const newEmbeddings: EmbeddedFile[] = [];
  for (let i = 0; i < changedFiles.length; i++) {
    const file = changedFiles[i];
    try {
      const embedded = await embedFile(file.path, file.content, file.language);
      newEmbeddings.push(embedded);
      onProgress?.(i + 1, changedFiles.length);
    } catch (error) {
      console.error(`Failed to embed ${file.path}:`, error);
    }
  }

  // Merge with existing embeddings
  const allFiles = existingDB ? [...existingDB.files] : [];
  const currentPaths = new Set(currentFiles.map((f) => f.path));

  // Remove deleted files
  const filteredFiles = allFiles.filter((f) => currentPaths.has(f.path));

  // Update changed files
  const updatedFilesMap = new Map(filteredFiles.map((f) => [f.path, f]));
  newEmbeddings.forEach((emb) => {
    updatedFilesMap.set(emb.path, emb);
  });

  return {
    version: 1,
    lastUpdated: new Date(),
    files: Array.from(updatedFilesMap.values()),
  };
}
