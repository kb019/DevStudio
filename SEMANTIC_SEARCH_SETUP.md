# Semantic Code Search Setup

## Overview

Your app now uses a **hybrid approach** for semantic code search:

- 🚀 **Ollama (nomic-embed-text)**: Fast, local, free embedding generation
- 🧠 **Claude AI**: Intelligent query understanding and result ranking

## Prerequisites

### 1. Install Ollama

Download and install Ollama from: https://ollama.com

### 2. Pull the nomic-embed-text model

```bash
ollama pull nomic-embed-text
```

**Model Details:**

- Size: ~274 MB
- Dimensions: 768
- Best for: General code and text embeddings
- Speed: Very fast (local inference)

### 3. Verify Ollama is running

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Test embedding generation
curl http://localhost:11434/api/embeddings -d '{
  "model": "nomic-embed-text",
  "prompt": "test"
}'
```

### 4. Get Claude API Key

1. Go to https://console.anthropic.com/
2. Create an API key
3. Add it in your app's Settings tab

## How It Works

### Step 1: Indexing (Ollama)

When you click "Index Workspace":

1. App scans your repository for code files
2. Each file is sent to Ollama locally
3. Ollama generates 768-dimensional embeddings
4. Embeddings are cached in localStorage

**Cost**: Free (runs locally)
**Speed**: ~50-100ms per file

### Step 2: Searching (Ollama + Claude)

#### Without Claude Enhancement:

1. Your query is converted to an embedding vector (Ollama)
2. Cosine similarity finds the most similar code
3. Results ranked by similarity score

#### With Claude Enhancement (Recommended):

1. Query → Ollama embedding → Get top 10 results
2. Claude analyzes your query intent
3. Claude re-ranks results based on semantic relevance
4. Claude explains WHY each file matches

**Cost**: ~$0.002 per search (Claude API)

## Usage

### 1. Index Your Repository

```
1. Open app
2. Go to Git Manager → Select repository
3. Go to Semantic Search tab
4. Click "Index Workspace"
5. Wait for indexing to complete
```

### 2. Search for Code

```
Enable "Enhance results with Claude AI" (recommended)

Example queries:
- "authentication middleware"
- "database connection setup"
- "React components for user profiles"
- "error handling utilities"
- "API endpoint that handles file uploads"
```

### 3. View Results

- Results show similarity score (0-100%)
- Claude explains why each file matches (if enhancement enabled)
- Click any result to view the code

## Architecture

```
User Query
    ↓
Ollama Embedding (local, fast)
    ↓
Vector Similarity Search
    ↓
Top 10 Results
    ↓
Claude Analysis (optional)
    ↓
Re-ranked + Explained Results
```

## Performance

### Indexing:

- **100 files**: ~5-10 seconds
- **1000 files**: ~1 minute
- **10000 files**: ~10 minutes

### Searching:

- **Without Claude**: <100ms
- **With Claude**: ~1-2 seconds

## Storage

All embeddings are stored in browser localStorage:

- **Key**: `embeddings_db`
- **Size**: ~1KB per file
- **1000 files**: ~1MB storage

## Troubleshooting

### Ollama not found

```bash
# Check if Ollama is running
curl http://localhost:11434/api/version

# Start Ollama
ollama serve
```

### Model not found

```bash
# Pull the model
ollama pull nomic-embed-text

# List installed models
ollama list
```

### Indexing fails

1. Check Ollama is running: `curl http://localhost:11434/api/tags`
2. Check repository path is correct
3. Check console for errors (DevTools → Console)

### Claude enhancement not working

1. Verify API key is set in Settings
2. Check API key has credits
3. Disable enhancement toggle if Claude is unavailable

## Advanced Configuration

### Change Ollama Host

If Ollama is running on a different host:

```typescript
// In Settings or directly in code
initializeEmbeddings(apiKey, "http://your-host:11434");
```

### Use Different Embedding Model

To use a different Ollama model (e.g., `all-minilm`):

1. Pull the model: `ollama pull all-minilm`
2. Update `src/services/embeddings.ts`:
   ```typescript
   model: "all-minilm"; // Change from "nomic-embed-text"
   ```
3. Update `EMBEDDING_DIMENSION` to match model dimension

## Comparison with Other Approaches

### Ollama + Claude (Current)

- ✅ Free embeddings (local)
- ✅ Fast (~50ms per file)
- ✅ Intelligent ranking (Claude)
- ✅ Works offline for indexing
- ⚠️ Requires Ollama installed
- 💰 ~$0.002 per search (Claude)

### Claude-only (Previous)

- ❌ Expensive ($0.003 per file)
- ❌ Slow (~200ms per file)
- ❌ Required internet for indexing
- ✅ High quality embeddings

### TF-IDF (Local)

- ✅ Completely free
- ✅ Fast
- ✅ No dependencies
- ❌ Lower quality (keyword matching)
- ❌ No semantic understanding

## Credits

Inspired by [DeepWiki](https://github.com/AsyncFuncAI/deepwiki-open) architecture.
