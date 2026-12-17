# stratos-mcp-init

Zero-dependency CLI to configure **Stratos Local AI & MCP** (`http://127.0.0.1:9921/mcp`) for **Cursor**, **Claude Code**, **VS Code**, **Claude Desktop**, and **Windsurf** on macOS.

Safely merges into your existing MCP JSON config (preserving all other MCP servers and creating a `.bak` backup before writing).

## Quick Start

```bash
npx stratos-mcp-init cursor
npx stratos-mcp-init claude-code
npx stratos-mcp-init vscode
npx stratos-mcp-init claude-desktop
npx stratos-mcp-init windsurf
```

Preview without modifying files:

```bash
npx stratos-mcp-init cursor --dry-run
```

## Supported Clients

- `cursor` → `.cursor/mcp.json`
- `claude-code` → `.mcp.json`
- `vscode` → `.vscode/mcp.json`
- `claude-desktop` → `~/Library/Application Support/Claude/claude_desktop_config.json`
- `windsurf` → `~/.codeium/windsurf/mcp_config.json`

Requires [Stratos for macOS](https://stratosapp.dev/download/) (`$0` Free core tier, Apple-notarized Universal DMG).
