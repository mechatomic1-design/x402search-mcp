# AGENTS.md

Instructions for coding agents and autonomous agents (Codex, Claude Code, Cursor, Goose, and others) using the x402search MCP server.

## What this server is

A stdio Model Context Protocol server for https://x402search.com. It uses only the free read-only routes (`/api/v1/index`, `/api/v1/stats`). It never pays, never sends payment headers, and stores no user data.

It is not the npm or PyPI package named `x402search-mcp`, which belongs to x402search.xyz. Install this server from source.

## Tools

- `search_x402_apis`: search the index by query, category, verified_only, max_price, limit.
- `list_x402_categories`: the 10 categories with counts.
- `get_x402_endpoint`: details for one endpoint.
- `get_x402_stats`: index totals.

## Discovery outside MCP

- Free index: `GET https://x402search.com/api/v1/index`
- Compatible agent wallet: `GET https://x402search.com/api/v1/index?wallet=<privy|binance-baw|ows|coinbase|stellar-oz>`
- Protocol: `GET https://x402search.com/api/v1/index?protocol=<x402|mpp|dual>`
- Live stats: `GET https://x402search.com/api/v1/stats`
- Agent instructions: https://x402search.com/AGENTS.md

## Before paying

- Verify unfamiliar endpoints with the Endpoint Trust Oracle: `GET https://x402search.com/api/v1/trust-check?url=<https endpoint>` ($0.01, x402). It reports `protocols_detected` (x402 and MPP).
- Token and issuer risk checks: `/api/v1/stellar/rwa-check`, `/api/v1/xrpl/token-check`, `/api/v1/solana/token-check` on https://pw-agent-data-api.mechatomic1.workers.dev ($0.03 each).
- Agent Action & Approval Receipt Notary (zero PII, SHA-256 hash anchored on VeChain Mainnet for $0.05): `GET https://pw-agent-data-api.mechatomic1.workers.dev/api/v1/vechain/notary?hash=<64-hex SHA-256>&label=agent-receipt`. Send only the digest, never personal data or receipt contents.
- Read the live HTTP 402 `accepts` list and enforce a spend cap before signing.
