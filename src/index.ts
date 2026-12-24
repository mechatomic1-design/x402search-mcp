#!/usr/bin/env node
// @x402search/mcp — Model Context Protocol server (stdio) exposing the x402search verified index to AI agents.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getEndpoint, getStats, listCategories, searchApis } from "./client.js";

export const VERSION = "1.0.0";

const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (message: string) => ({ isError: true, content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }] });
const guard = <A>(fn: (a: A) => Promise<unknown>) => async (a: A) => {
  try { return ok(await fn(a)); } catch (err) { return fail(err instanceof Error ? err.message : String(err)); }
};

export function createServer(): McpServer {
  const server = new McpServer({ name: "x402search", version: VERSION });

  server.registerTool("search_x402_apis", {
    title: "Search x402 APIs",
    description: "Search the x402search index of pay-per-call x402 APIs for AI agents. Filter by free-text query, category, live-verified HTTP 402 only, and max price (USDC). Read-only and free.",
    inputSchema: {
      query: z.string().optional().describe("Free-text terms, e.g. 'permits', 'weather forecast', 'token price'"),
      category: z.string().optional().describe("Category name or slug: Public & Gov Data (public-gov-data), AI & LLMs (ai-llms), Search & Scraping (search-scraping), Finance & Markets (finance-markets), Developer & Infra (developer-infra), Geo & Weather (geo-weather)"),
      verified_only: z.boolean().optional().describe("Only return endpoints that returned a genuine HTTP 402 on the latest live probe"),
      max_price: z.number().nonnegative().optional().describe("Maximum price per call in USDC"),
      limit: z.number().int().min(1).max(100).optional().describe("Max results (default 10, max 100)"),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, guard(searchApis));

  server.registerTool("list_x402_categories", {
    title: "List x402 categories",
    description: "List the x402search categories with indexed and Live-Verified 402 counts and price ranges.",
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, guard(async () => listCategories()));

  server.registerTool("get_x402_endpoint", {
    title: "Get x402 endpoint details",
    description: "Get one indexed x402 endpoint by its x402search slug (e.g. from a /api/<slug> detail page) or by its exact endpoint URL, including verification status, price, networks, a curl probe command and badge URL.",
    inputSchema: {
      slug: z.string().optional().describe("x402search endpoint slug"),
      url: z.string().optional().describe("Exact endpoint URL"),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async ({ slug, url }) => {
    if (!slug && !url) return fail("Provide 'slug' or 'url'.");
    try {
      const e = await getEndpoint({ slug, url });
      return e ? ok(e) : fail("No indexed endpoint matches " + (slug ? "slug " + slug : "url " + url));
    } catch (err) { return fail(err instanceof Error ? err.message : String(err)); }
  });

  server.registerTool("get_x402_stats", {
    title: "Get x402search stats",
    description: "Index statistics: endpoints indexed, Live-Verified 402 count, verified share and per-category counts, plus snapshot time.",
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, guard(async () => getStats()));

  return server;
}

async function main() {
  const server = createServer();
  await server.connect(new StdioServerTransport());
}

main().catch((err) => {
  console.error("x402search-mcp failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
