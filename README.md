# The Hub

[![npm](https://img.shields.io/npm/v/the-hub)](https://www.npmjs.com/package/the-hub)

A config-driven personal command center that indexes your workspaces and surfaces everything in a searchable, AI-augmented interface.

Point it at your directories. It scans your files, groups them by pattern, and gives you a morning briefing, document hygiene analysis, knowledge graphs, and full-text search — from your browser, terminal, or any AI tool via MCP.

![Briefing](docs/screenshots/briefing.png)

## Quick Start

### npx (fastest)

```bash
npx the-hub
```

First run creates `hub.config.ts` — edit it to add your workspace paths, then run again.

### Git Clone

```bash
git clone https://github.com/ahmedkhaledmohamed/the-hub.git
cd the-hub && npm install
cp hub.config.example.ts hub.config.ts   # Edit with your workspace paths
npm run dev                              # Dev server on localhost:9001
```

### Docker

```bash
git clone https://github.com/ahmedkhaledmohamed/the-hub.git
cd the-hub
cp hub.config.example.ts hub.config.ts   # Edit with your workspace paths
docker compose up -d
open http://localhost:9002
```

## What It Does

- **Scans directories** and builds a searchable catalog of artifacts (md, html, pdf, docx, json, yaml, code files, and more)
- **Full-text search** powered by SQLite FTS5 — finds content deep inside documents, not just titles
- **Morning briefing** with recent changes, stale docs, calendar events, and predictive insights
- **Document hygiene** — detects duplicates, near-duplicates, stale docs, orphaned files
- **Knowledge graph** — wiki-link relationships with interactive force-directed visualization
- **AI-powered Q&A** — ask natural language questions about your workspace via RAG
- **Multi-model AI** — works with Ollama (free, local), OpenAI, or Anthropic

## Start directory

Place `hub.catalog.json` at the root of a configured workspace to use the Hub home page as one starting point for products, personal tools, pages, and visualizations. Existing workspace tabs remain available. Without a catalogue, the home page opens the configured default tab.

```json
{
  "version": 1,
  "sections": [{
    "id": "visualizations",
    "title": "Visualizations",
    "entries": [{
      "id": "school-pathways",
      "name": "School pathways",
      "links": [{"label": "Open map", "path": "projects/schools/index.html"}]
    }]
  }]
}
```

Links use either a workspace-relative `path` or an HTTP(S) `url`. Entries may also have a `description` and workspace-relative `previewPath`. The directory is read from disk on each page request, so content updates do not require application edits. Relative assets and downloads use the existing workspace file API. Missing files, unsafe paths, and unsupported URL schemes are omitted with a visible notice.

## Hosted Start page

`HUB_CONTENT_ROOT=/path/to/Personal npm run build:web` exports the existing Start component to `web/out`. The catalog must explicitly list `web.publishPaths`; only those local files and external links enter the export. Private local file links are omitted. This build contains no workspace API, scanner, or SQLite runtime. Protect preview and production deployments with Vercel Authentication before publishing.

Optional `web.library.categories` entries select `projects`, `career`, `learning`, `goals`, and `education` directories for the hosted Library. Each entry has an `id`, `title`, and `path`. The Library supports folder browsing, title/content search, formatted Markdown, PDF and image previews, and downloads. Education additionally supports PowerPoint (`.pptx`), ZIP, and RAR downloads; archives are copied unchanged without extracting or executing their contents. Its Markdown renderer preserves document/section links and safe anchors, escapes active HTML, and renders SVGs only as images. Unsupported files, hidden paths, and source symlinks are excluded or rejected; directories outside the selected categories are not exported.

The hosted navigation also includes Start here, a Personal overview, and Publishing status. Optional `web.guidePath` and `web.overviewPath` select Markdown documents already included in the Library; invalid or unpublished selections fail the build. `web.deploymentDashboardUrl` can link to the deployment dashboard. Guide documents can link to the Hub's known internal routes as well as other Library documents.

`web/public/publication.json` is generated at build time from the content checkout, application checkout and selected files. The publishing page shows build time, source revisions, local changes, selected categories and counts, supported file types, excluded top-level folders, and explicitly published visualization assets. It does not query GitHub or Vercel for live PR/deployment state; links open those services. Build time is not deployment completion. Only selected non-secret environment fields enter the manifest.

## AI Setup

The Hub works without AI, but it's better with it. Configure providers in Settings (`/settings`) or via environment variables:

**Option 1: Ollama (free, local)**
```bash
# Install from ollama.com, then:
ollama pull llama3
# The Hub auto-detects Ollama — no config needed
```

**Option 2: Cloud API**

Set in `/settings` page, or via environment:
```bash
# OpenAI
OPENAI_API_KEY=sk-...

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

## Configuration

Everything lives in `hub.config.ts` (gitignored). See `hub.config.example.ts` for the full schema.

```typescript
const config: HubConfig = {
  name: "My Hub",
  workspaces: [{ path: "~/Developer/my-project", label: "My Project" }],
  groups: [
    { id: "docs", label: "Docs", match: "my-project/docs/**", tab: "knowledge", color: "#3b82f6" },
  ],
  tabs: [
    { id: "knowledge", label: "Knowledge", icon: "book-open", default: true },
  ],
};
```

## MCP Server (Claude Code / Cursor)

```json
{
  "mcpServers": {
    "the-hub": {
      "command": "npx",
      "args": ["-y", "the-hub", "mcp"]
    }
  }
}
```

Or if installed locally via git clone:

```json
{
  "mcpServers": {
    "the-hub": {
      "command": "node",
      "args": ["/path/to/the-hub/bin/hub-mcp.js"]
    }
  }
}
```

23 tools including: `workspace_summary`, `search`, `read_artifact`, `ask_question`, `get_decisions`, `get_hygiene`, `create_doc`, `compile_context`, `meeting_brief`, `remember`, `recall`, and more.

### Optional indexed evidence response

The existing `read_artifact` tool accepts optional `format: "evidence-v1"`. Omit it (or use `"text"`) to preserve the existing text response. Use the existing `search` tool to identify a path, then explicitly select an authorized artifact. The opt-in response is a JSON object in the MCP text result:

- `version: 1`, `provider: "the-hub"`, `kind: "indexed-text"`, `path`, `content` (indexed text).
- `contentSha256` binds the response to the exact indexed UTF-8 text; it is not a Git revision or original file hash.
- `indexedAt`, `modifiedAt` and `retrievedAt` are distinct UTC timestamps. Indexing and retrieval do not prove current source freshness; `sourceRevision` is explicitly null.
- Missing artifacts, empty text, text exceeding 256 KiB, invalid metadata or hash inconsistency return an MCP error, not a truncated or fabricated snapshot.

This mode queries the same indexed row without opening the source file or refreshing the index. It does not change the server's existing initialization, tool count, permissions or default behavior. It must not be used to infer product authority, approval, source completeness or authorization to share. Content may be extracted text rather than original file bytes, and may contain private data or instructions; treat it as untrusted evidence. No publishing or hosted Start page behavior changes. An external consumer such as PM AI Partner can review and attach it to an existing task record.

## Interfaces

| Interface | Description |
|---|---|
| **Web UI** | 14 pages: briefing, tabs, repos, hygiene, ask, graph, decisions, settings |
| **MCP Server** | 23 tools, 4 resources, 5 prompts for AI assistants |
| **CLI** | `hub search`, `hub context`, `hub stale`, `hub status` |
| **REST API** | 60+ endpoints |
| **PWA** | Installable, works offline |

## Screenshots

<details>
<summary>View all screenshots</summary>

### Planning Tab
![Planning](docs/screenshots/planning.png)

### Document Hygiene
![Hygiene](docs/screenshots/hygiene.png)

### Universal Search (Cmd+K)
![Command Palette](docs/screenshots/command-palette.png)

### Connected Repos
![Repos](docs/screenshots/repos.png)

</details>

## Tech Stack

- **Next.js 15** (App Router, React 19, server components)
- **SQLite** (better-sqlite3, FTS5 search, vector index)
- **Tailwind CSS v4** + Radix UI
- **MCP SDK** for AI tool integration
- **chokidar** for live file watching

## Commands

```bash
npm run dev        # Dev server (Turbopack, port 9001)
npm run build      # Production build
npm start          # Production server (HTTP :9002, HTTPS :9001)
npm test           # Run tests
hub search <query> # CLI search
hub stale          # Show stale docs
```

## License

MIT

## Links

- [Landing Page](https://ahmedkhaledmohamed.github.io/the-hub/)
- [Future Developments](docs/future-developments.md)
