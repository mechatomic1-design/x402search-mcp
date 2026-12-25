# x402search MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mechatomic1-design-x402search-mcp-3c678d89/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mechatomic1-design-x402search-mcp-3c678d89)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![x402search MCP server on Glama](https://glama.ai/mcp/servers/mechatomic1-design/x402search-mcp/badges/score.svg)](https://glama.ai/mcp/servers/mechatomic1-design/x402search-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/mechatomic1-design/x402search-mcp)
[![Listed in Awesome MCP Servers](https://sagargupta.online/awesome-mcp-servers/badge.svg)](https://github.com/Sagargupta16/awesome-mcp-servers)

A [Model Context Protocol](https://modelcontextprotocol.io) server that lets AI agents (Claude Desktop, Cursor, and any MCP client) discover **live-verified pay-per-call x402 APIs** from [x402search](https://x402search.com).

It talks to x402search over **stdio** and uses only the **free** read-only index routes (`/api/v1/index`, `/api/v1/stats`). It never pays for anything, never sends payment headers, and stores no user data.

## Quick start

```bash
git clone https://github.com/mechatomic1-design/x402search-mcp.git
cd x402search-mcp
npm install
npm run build
node dist/index.js     # starts the stdio MCP server
```

Requires Node.js 20 or newer.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `X402SEARCH_API_URL` | `https://x402search.com` | Base URL of the x402search API. |

## Tools

| Tool | Inputs | Returns |
|---|---|---|
| `search_x402_apis` | `query?`, `category?` (name or slug), `verified_only?`, `max_price?` (USDC), `limit?` (1–100, default 10) | Matching endpoints with slug, URL, price, networks, verification status, detail page and badge URL. Featured JobLockHQ public-data APIs rank first. |
| `list_x402_categories` | — | The 6 categories with indexed and Live-Verified 402 counts and price ranges. |
| `get_x402_endpoint` | `slug?` or `url?` | Full details for one endpoint, including a copyable `curl -i` probe command. |
| `get_x402_stats` | — | Index totals: endpoints indexed, Live-Verified 402 count, verified share, per-category counts, snapshot time. |

**Live-Verified 402** means x402search probed the endpoint with a read-only GET and received a genuine, parseable HTTP 402 payment requirement. Always re-check the live 402 response before paying.

## Client setup

### Claude Desktop

Edit `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "x402search": {
      "command": "node",
      "args": ["/absolute/path/to/x402search-mcp/dist/index.js"],
      "env": { "X402SEARCH_API_URL": "https://x402search.com" }
    }
  }
}
```

### Cursor

Add to `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (project):

```json
{
  "mcpServers": {
    "x402search": {
      "command": "node",
      "args": ["/absolute/path/to/x402search-mcp/dist/index.js"],
      "env": { "X402SEARCH_API_URL": "https://x402search.com" }
    }
  }
}
```

### Generic MCP clients

Any client that supports stdio servers can launch:

```
command: node
args:    ["/absolute/path/to/x402search-mcp/dist/index.js"]
env:     X402SEARCH_API_URL=https://x402search.com
```

Manual smoke test from a shell (JSON-RPC over stdio):

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"cli","version":"0"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_x402_apis","arguments":{"query":"permit","verified_only":true,"limit":3}}}' \
  | node dist/index.js
```

## Development

```bash
npm run build       # tsc --strict -> dist/
npm run typecheck
npm test            # builds, then runs the real server over stdio against the live x402search API
```

## Related

- [awesome-x402-apis](https://github.com/mechatomic1-design/awesome-x402-apis) — curated, delivery-verified directory of x402 APIs.

## License

MIT © 2026 Overload Studio (Alberta, Canada)
