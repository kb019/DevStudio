# DevStudio Quick Start Guide

## 🎬 Demo Walkthrough

### Initial Setup (2 minutes)

1. **Launch DevStudio**

   ```bash
   npm run electron:dev
   ```

2. **Configure Claude API**
   - Click **Settings** (⚙️) in sidebar
   - Enter your Claude API key
   - Click **Save**
   - You'll see ✅ "API key saved successfully"

### Feature 1: Semantic Code Search (5 minutes)

**Goal**: Find code using natural language

1. Click **Semantic Search** (🔍 icon)
2. Click **"Index Workspace"**

   - Select your repo folder
   - Wait for indexing (shows progress)
   - Status shows: "X files indexed"

3. Try these searches:

   - `"functions that handle errors"`
   - `"React components"`
   - `"database query code"`
   - `"authentication logic"`

4. Click any result to preview in Monaco editor

**What makes this unique:**

- VS Code: Only keyword/regex search
- DevStudio: AI understands code semantics

### Feature 2: SQL Query Builder (5 minutes)

**Goal**: Visualize database schema and generate queries

1. Click **SQL Query Builder** (💾 icon)
2. Click **"Detect Schema"**

   - Automatically finds Prisma/Knex/TypeORM/SQL files
   - Shows visual canvas with tables

3. Select tables by clicking checkboxes
4. Choose query type:

   - **SELECT**: Get all columns
   - **JOIN**: Automatically builds joins
   - **INSERT**: Template INSERT statement

5. Click **"Generate SQL"**
6. Click **Download** to save .sql file

**What makes this unique:**

- VS Code: Write SQL manually
- DevStudio: Visual builder + auto-detection

### Feature 3: AI Debug Assistant (10 minutes)

**Goal**: Debug across logs, code, and git history

#### Step 1: Load Context

**A. Load Logs**

1. Click **Log Analyzer** (📄 icon)
2. Click **"Select Log File"**
3. Choose any .log file
4. Logs appear with ERROR/WARN highlighting

**B. Review Code**

1. Click **Code Reviewer** (📝 icon)
2. Click **"Load Project Files"**
3. Select a file to review
4. Click **"Review Code"**
5. See issues with severity levels

**C. Git History**

1. Click **Git Manager** (🌳 icon)
2. Click **"Select Repo"**
3. View recent commits

#### Step 2: AI Analysis

1. Click **AI Debug Assistant** (🧠 icon)
2. You'll see:

   - **Context Panel**: Shows tracked logs, commits, files
   - **Proactive Issues**: AI-detected problems (auto-updates)
   - **Timeline**: Chronological events

3. Click **"Full Analysis"**

   - AI correlates logs + code + git
   - Shows root cause analysis
   - Provides timeline of events
   - Suggests fixes with risk levels

4. **Chat with AI**:
   - Ask: `"Why is the API failing?"`
   - Ask: `"When did this error start?"`
   - Ask: `"What code changes caused this?"`

**What makes this unique:**

- VS Code: Each tool isolated
- DevStudio: Cross-tool correlation with timeline

### Feature 4: Smart Command Builder (2 minutes)

1. Click **Command Builder** (💻 icon)
2. Type in natural language:

   - `"find all python files modified in last week"`
   - `"count lines of code in src folder"`
   - `"kill process on port 3000"`

3. Click **"Generate Command"**
4. See shell command + explanation
5. Click **"Run Command"** to execute

### Feature 5: Code Review (3 minutes)

1. Click **Code Reviewer** (📝 icon)
2. Load files and select one
3. Click **"Review Code"**
4. See:

   - Quality score (0-100)
   - Security issues
   - Performance issues
   - Best practice violations

5. Click any issue to get AI-generated fix

## 🎯 Real-World Use Cases

### Use Case 1: Production Bug Hunt

**Scenario**: Your API is returning 500 errors in production

**DevStudio Workflow:**

1. Load production logs in **Log Analyzer**
2. Review recent commits in **Git Manager**
3. Review suspicious files in **Code Reviewer**
4. Open **AI Debug Assistant**
5. Click "Full Analysis"
6. AI shows:
   - Root cause: "Null pointer in user.service.ts line 42"
   - Timeline: "Introduced in commit abc123 at 2pm"
   - Fix: "Add null check before accessing user.email"

**Time saved**: 2 hours → 5 minutes

### Use Case 2: Database Schema Understanding

**Scenario**: New to a codebase, need to understand DB structure

**DevStudio Workflow:**

1. Open **SQL Query Builder**
2. Click "Detect Schema"
3. Visual graph shows all tables and relationships
4. Generate sample queries to explore data

**Time saved**: 1 hour → 2 minutes

### Use Case 3: Finding Similar Code

**Scenario**: Need to see how authentication is done

**DevStudio Workflow:**

1. Open **Semantic Search**
2. Index workspace (one-time)
3. Search: `"user authentication and login"`
4. Get ranked results with Monaco preview
5. Find patterns across multiple files

**Time saved**: 30 minutes → 30 seconds

## 🔧 Troubleshooting

### API Key Issues

**Problem**: "Claude not initialized" error

**Solution**:

1. Go to Settings
2. Paste API key (starts with `sk-ant-api03-`)
3. Refresh the page
4. Check Settings shows ✅

### Semantic Search Not Working

**Problem**: "No results found"

**Solution**:

1. Ensure workspace is indexed (click "Index Workspace")
2. Wait for "X files indexed" message
3. Try broader queries first

### SQL Builder Shows Nothing

**Problem**: "No database schemas found"

**Solution**:

- Ensure your repo has one of:
  - `prisma/schema.prisma`
  - `migrations/*.js` (Knex)
  - `*.entity.ts` (TypeORM)
  - `*.sql` files
  - `models/*.js` (Sequelize)

### Debug Assistant Has No Context

**Problem**: "Please load context first"

**Solution**:

1. Use other tools first (Log Analyzer, Git Manager, Code Reviewer)
2. They automatically populate the debug context
3. Then click "Full Analysis"

## 💡 Pro Tips

### Tip 1: Semantic Search Power

The more specific your query, the better:

- ❌ "code"
- ✅ "React hook that fetches user data from API"

### Tip 2: Timeline Analysis

After loading logs and commits, click "Timeline" tab in Debug Assistant to see chronological view of all events.

### Tip 3: Proactive Issues

Let Debug Assistant run in background - it auto-detects issues every 2 seconds. Watch the "Proactive Issues" panel.

### Tip 4: Query Templates

In SQL Query Builder, generate a SELECT first, then switch to JOIN to see automatic relationship detection.

### Tip 5: Cache Benefits

- Semantic Search: Embeddings cached → instant re-search
- Debug Analysis: Cached → faster repeated queries

## 📊 Performance Benchmarks

| Feature        | First Time          | Subsequent         | Cache         |
| -------------- | ------------------- | ------------------ | ------------- |
| Semantic Index | 10-30s for 50 files | Only changed files | localStorage  |
| Code Review    | 3-5s per file       | 2-3s               | Session cache |
| Debug Analysis | 5-8s                | 2-3s               | Zustand store |
| SQL Detection  | 1-2s                | Instant            | Memory        |

## 🎓 Learning Resources

### Understanding Vector Embeddings

DevStudio uses 384-dimensional vectors to represent code:

- Dimensions 0-10: Code complexity
- Dimensions 11-50: Language features
- Dimensions 51-100: Design patterns
- ... (see embeddings.ts for full spec)

### Debugging Best Practices

1. **Load context before analysis**: Use all tools
2. **Read timeline**: Understand event sequence
3. **Check proactive issues**: AI finds problems early
4. **Ask specific questions**: "When did X break?" not "Why error?"

### SQL Query Optimization

The builder automatically:

- Detects indexes
- Shows primary/foreign keys
- Generates optimal JOINs
- Suggests relationship types

## 🚀 Next Steps

1. **Star the repo** on GitHub
2. **Try all features** with your real projects
3. **Customize** - fork and extend
4. **Share feedback** - open issues

---

Happy coding! 🎉

For more details, see [README.md](./README.md)
