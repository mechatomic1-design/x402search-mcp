# x402search MCP server

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![x402search MCP server on Glama](https://glama.ai/mcp/servers/mechatomic1-design/x402search-mcp/badges/score.svg)](https://glama.ai/mcp/servers/mechatomic1-design/x402search-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/mechatomic1-design/x402search-mcp)
[![Listed in Awesome MCP Servers](https://sagargupta.online/awesome-mcp-servers/badge.svg)](https://github.com/Sagargupta16/awesome-mcp-servers)

Read-only MCP server for x402search.com. Lets AI agents search 1,570 indexed x402 and MPP endpoints (1,499 live-verified HTTP 402) and filter by wallet or payment rail without spending funds.

Calls free discovery routes only and never signs or sends a payment.

> **Note:** `x402search.com` is independent of `x402search.xyz`. The unscoped npm and PyPI packages named `x402search-mcp` belong to `x402search.xyz`, not this repository. Install from source or `@overload-studio/x402search-mcp` once published.

It is a [Model Context Protocol](https://modelcontextprotocol.io) server for Claude Desktop, Cursor, and any MCP client. It talks to [x402search.com](https://x402search.com) over **stdio** and uses only the **free** read-only index routes (`/api/v1/index`, `/api/v1/stats`). It never pays for anything, never sends payment headers, and stores no user data.

Counts above are the live index snapshot checked on 2026-12-28. The MCP tools filter by query, category, live-verified status, and max price, and each result includes its payment networks. Wallet and protocol filters are on the free index itself: `GET https://x402search.com/api/v1/index?wallet=privy` and `?protocol=x402`.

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
| `list_x402_categories` | — | The 10 categories with indexed and Live-Verified 402 counts and price ranges. |
| `get_x402_endpoint` | `slug?` or `url?` | Full details for one endpoint, including a copyable `curl -i` probe command. |
| `get_x402_stats` | — | Index totals: endpoints indexed, Live-Verified 402 count, verified share, per-category counts, snapshot time. |

### Categories (10)

`search_x402_apis` accepts a category by name or slug:

| Category | Slug |
|---|---|
| Public & Gov Data | `public-gov-data` |
| AI & LLMs | `ai-llms` |
| Search & Scraping | `search-scraping` |
| Finance & Markets | `finance-markets` |
| Developer & Infra | `developer-infra` |
| Geo & Weather | `geo-weather` |
| Logistics & Freight | `logistics-freight` |
| Travel & Mobility | `travel-mobility` |
| IoT & Smart Home | `iot-smart-home` |
| Robotics & Industrial | `robotics-industrial` |
| Logistics & Freight | `logistics-freight` |
| Travel & Mobility | `travel-mobility` |
| IoT & Smart Home | `iot-smart-home` |
| Robotics & Industrial | `robotics-industrial` |

### Payment rails

This server never pays. The endpoints it helps you find do: the Overload Studio paid routes listed on x402search.com, and paid agent search (`GET https://x402search.com/api/v1/search`, $0.01 per call), accept **8 live payment rails**:

- USDC on Base, Solana, Polygon, Arbitrum One, Avalanche C-Chain and BNB Smart Chain (PayAI)
- RLUSD on XRPL mainnet
- USDC on Stellar mainnet

Always read the `accepts` list in the live HTTP 402 response before paying.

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

- [x402-buyer-loop-starter](https://github.com/mechatomic1-design/x402-buyer-loop-starter): the next step for agents ready to execute one capped paid call after free discovery.
- [x402search.com](https://x402search.com): the discovery index this server reads. Free machine-readable routes: [`/api/v1/index`](https://x402search.com/api/v1/index), [`/api/v1/stats`](https://x402search.com/api/v1/stats), [`/llms.txt`](https://x402search.com/llms.txt), [`/openapi.json`](https://x402search.com/openapi.json), [`/.well-known/x402.json`](https://x402search.com/.well-known/x402.json).

- [awesome-x402-apis](https://github.com/mechatomic1-design/awesome-x402-apis) — curated, delivery-verified directory of x402 APIs.

Agent instructions: [AGENTS.md](AGENTS.md). Discovery filters on the free index: `wallet=privy|binance-baw|ows|coinbase|stellar-oz` and `protocol=x402|mpp|dual` at https://x402search.com/api/v1/index. See also https://x402search.com/AGENTS.md.

## License

MIT © 2026 Overload Studio (Alberta, Canada)
