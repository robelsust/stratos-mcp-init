#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const VALID_CLIENTS = ['cursor', 'claude-code', 'vscode', 'claude-desktop', 'windsurf'];

function parseArgs(argv) {
  const args = {
    client: null,
    port: '9921',
    token: '${STRATOS_MCP_TOKEN}',
    dir: process.cwd(),
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') args.help = true;
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--client' || a === '-c') args.client = argv[++i];
    else if (a === '--port' || a === '-p') args.port = String(argv[++i] || '9921').replace(/[^0-9]/g, '') || '9921';
    else if (a === '--token' || a === '-t') args.token = argv[++i] || '${STRATOS_MCP_TOKEN}';
    else if (a === '--dir' || a === '-d') args.dir = path.resolve(argv[++i] || process.cwd());
    else if (!a.startsWith('-') && !args.client && VALID_CLIENTS.includes(a)) args.client = a;
  }
  return args;
}

function detectClient(projectDir) {
  if (fs.existsSync(path.join(projectDir, '.cursor'))) return 'cursor';
  if (fs.existsSync(path.join(projectDir, '.vscode'))) return 'vscode';
  if (fs.existsSync(path.join(projectDir, '.mcp.json'))) return 'claude-code';
  return 'cursor';
}

function targetPathFor(client, projectDir) {
  const home = os.homedir();
  switch (client) {
    case 'cursor': return path.join(projectDir, '.cursor', 'mcp.json');
    case 'claude-code': return path.join(projectDir, '.mcp.json');
    case 'vscode': return path.join(projectDir, '.vscode', 'mcp.json');
    case 'claude-desktop': return path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
    case 'windsurf': return path.join(home, '.codeium', 'windsurf', 'mcp_config.json');
    default: throw new Error(`Unsupported client: ${client}`);
  }
}

function buildServerEntry(client, port, token) {
  const endpoint = `http://127.0.0.1:${port}/mcp`;
  if (client === 'claude-desktop') {
    return {
      rootKey: 'mcpServers',
      entry: {
        command: '/Applications/Stratos.app/Contents/MacOS/Stratos',
        args: ['stratos-cli', 'mcp-relay', endpoint],
        env: { STRATOS_MCP_TOKEN: token },
      },
    };
  }
  if (client === 'vscode') {
    return { rootKey: 'servers', entry: { type: 'http', url: endpoint, headers: { Authorization: `Bearer ${token}` } } };
  }
  if (client === 'windsurf') {
    return { rootKey: 'mcpServers', entry: { serverUrl: endpoint, headers: { Authorization: `Bearer ${token}` } } };
  }
  if (client === 'claude-code') {
    return { rootKey: 'mcpServers', entry: { type: 'http', url: endpoint, headers: { Authorization: `Bearer ${token}` } } };
  }
  return { rootKey: 'mcpServers', entry: { url: endpoint, headers: { Authorization: `Bearer ${token}` } } };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: npx stratos-mcp-init [cursor|claude-code|vscode|claude-desktop|windsurf] [--port 9921] [--token TOKEN] [--dry-run]');
    process.exit(0);
  }
  const client = args.client || detectClient(args.dir);
  if (!VALID_CLIENTS.includes(client)) {
    console.error(`Error: Unknown client "${client}". Valid: ${VALID_CLIENTS.join(', ')}`);
    process.exit(1);
  }
  const targetPath = targetPathFor(client, args.dir);
  const { rootKey, entry } = buildServerEntry(client, args.port, args.token);
  let existing = {};
  if (fs.existsSync(targetPath)) {
    existing = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
  }
  const merged = { ...existing, [rootKey]: { ...(existing[rootKey] || {}), stratos: entry } };
  const output = JSON.stringify(merged, null, 2) + '\n';
  if (args.dryRun) {
    console.log(`# Dry run — would write to ${targetPath}\n${output}`);
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  if (fs.existsSync(targetPath)) fs.copyFileSync(targetPath, `${targetPath}.bak`);
  fs.writeFileSync(targetPath, output, 'utf8');
  console.log(`Configured Stratos MCP (${client}) -> ${targetPath}`);
}

main();
