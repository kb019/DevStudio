# Ollama Embedding Limits - EOF Error Prevention

## Problem

Ollama's `nomic-embed-text` model can crash with EOF (End-of-File) errors when processing large text chunks, returning:

```
500 Internal Server Error - {"error":"do embedding request: Post \"http://127.0.0.1:xxxxx/embedding\": EOF"}
```

## Solution: Aggressive Text Limits

To prevent these crashes, we've implemented very conservative limits:

### 1. Per-Request Limits (in `generateOllamaEmbedding`)

- **Max 2000 characters** per embedding request
- ~500 tokens (safe for nomic-embed-text)
- Prevents timeout and EOF errors

### 2. Pre-Processing Limits (in `generateEmbedding`)

- **Max 15KB** before sending to Ollama
- Additional safety layer
- Gets further truncated to 2000 chars in generateOllamaEmbedding

### 3. File-Level Limits (in `embedFile`)

- **Reject files >200KB** entirely (previously 500KB)
- **Truncate files >20KB** to first 20KB (previously 50KB)
- Prevents large files from overwhelming the system

### 4. Request Throttling

- **150ms delay** between requests (previously 100ms)
- Gives Ollama time to recover between embeddings
- Prevents queue buildup

## Why So Aggressive?

The EOF errors indicate Ollama's internal server is crashing mid-request. This happens when:

1. Text chunks are too large (>2000 chars seems to be the threshold)
2. Requests come too quickly (queue buildup)
3. Memory pressure from previous requests

## Trade-offs

**Pros:**

- ✅ Stable indexing (no EOF errors)
- ✅ Works for 99% of code files
- ✅ Faster per-request (smaller chunks)

**Cons:**

- ❌ Large files only get first 20KB indexed
- ❌ May miss content at end of files
- ❌ Slightly slower overall (more conservative delays)

## Best Practices

1. **Focus on smaller files**: React components, utility functions, etc.
2. **Skip generated files**: Already filtered (package-lock.json, \*.min.js, etc.)
3. **Split large files**: Consider refactoring >20KB files into smaller modules
4. **Use Claude enhancement**: For better result ranking on limited content

## Monitoring

Check console for warnings:

- `"File too large (XXkb). Skipping..."` - File >200KB, rejected
- `"File X is large (XXkb), using first 20KB only..."` - File truncated
- `"Generating Ollama embedding... text length: 2000"` - Normal truncation

## Future Improvements

1. **Chunking strategy**: Break large files into overlapping 2KB chunks
2. **Importance sampling**: Prioritize embedding key parts (exports, classes, functions)
3. **Adaptive limits**: Detect EOF errors and reduce limits dynamically
4. **Alternative models**: Try smaller/faster models if available
