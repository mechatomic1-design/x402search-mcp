#!/usr/bin/env node
// @x402search/mcp — Model Context Protocol server (stdio) exposing the x402search verified index to AI agents.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getEndpoint, getStats, listCategories, searchApis } from "./client.js";

import { CATEGORY_ORDER, CATEGORY_SLUGS } from "./slugs.mjs";

const categoryOptions = CATEGORY_ORDER.map(name => name + " (" + CATEGORY_SLUGS[name] + ")").join(", ");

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
    description: "Search the free, read-only x402search index by query, category, verified_only, max_price in USDC and limit (1 to 100). Returns endpoint URLs, prices, networks and verification dates. No payments are sent. Categories include " + CATEGORY_ORDER.join(", ") + ".",
    inputSchema: {
      query: z.string().optional().describe("Free-text terms, e.g. 'permits', 'weather forecast', 'token price'"),
      category: z.string().optional().describe("Category name or slug. Choose from " + categoryOptions),
      verified_only: z.boolean().optional().describe("Only return endpoints that returned a genuine HTTP 402 on the latest live probe"),
      max_price: z.number().nonnegative().optional().describe("Maximum price per call in USDC"),
      limit: z.number().int().min(1).max(100).optional().describe("Max results (default 10, max 100)"),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, guard(searchApis));

  server.registerTool("list_x402_categories", {
    title: "List x402 categories",
    description: "List all ten categories in the free x402search index. No input is required. Each row gives the category name and slug, indexed and verified HTTP 402 counts, and minimum and maximum listed prices. Pass the slug to search_x402_apis to narrow a search. This read-only tool uses /api/v1/index and never sends payment.",
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, guard(async () => listCategories()));

  server.registerTool("get_x402_endpoint", {
    title: "Get x402 endpoint details",
    description: "Look up one endpoint by its exact indexed URL or the slug from its x402search detail page. Returns the current index entry with price, networks, verification status, badge link and a curl command for an unpaid probe. The lookup reads the free /api/v1/index. It does not run the command, contact the endpoint or send payment.",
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
    description: "Read the latest x402search index statistics from the free /api/v1/stats route. No input is required. Returns the snapshot time, total listings, verified HTTP 402 count, verified share and counts by category. Check each endpoint’s verification date when freshness matters. This read-only tool never signs or sends a payment.",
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
