// Runs the real MCP server over stdio (official SDK client) against the live x402search staging API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = process.env.X402SEARCH_API_URL || "https://x402search.com";
let client, transport;
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  return { isError: !!r.isError, data: JSON.parse(r.content[0].text) };
};

before(async () => {
  transport = new StdioClientTransport({ command: process.execPath, args: [path.join(root, "dist", "index.js")], env: { ...process.env, X402SEARCH_API_URL: API } });
  client = new Client({ name: "x402search-mcp-test", version: "1.0.0" });
  await client.connect(transport);
});
after(async () => { await client?.close(); });

test("tool discovery: exposes exactly the 4 read-only tools", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_x402_endpoint", "get_x402_stats", "list_x402_categories", "search_x402_apis"]);
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint === true));
  const search = tools.find((t) => t.name === "search_x402_apis");
  for (const k of ["query", "category", "verified_only", "max_price", "limit"]) assert.ok(k in search.inputSchema.properties, k);
});

test("search_x402_apis returns real results; filters verified_only, category slug, max_price, limit", async () => {
  const all = await call("search_x402_apis", { query: "permit", verified_only: true, limit: 5 });
  assert.equal(all.isError, false);
  assert.ok(all.data.total_matches >= 1);
  assert.equal(all.data.returned, Math.min(5, all.data.total_matches));
  assert.ok(all.data.results.every((e) => e.verified_402));
  assert.equal(all.data.results[0].featured, true, "JobLockHQ featured first");
  assert.match(all.data.results[0].detail_page, /^https:\/\/x402search\.com\/api\/[a-z0-9-]+$/);
  const cat = await call("search_x402_apis", { category: "geo-weather", limit: 100 });
  assert.equal(cat.data.returned, 100);
  assert.ok(cat.data.total_matches >= cat.data.returned);
  assert.ok(cat.data.results.every((e) => e.category === "Geo & Weather"));
  const cheap = await call("search_x402_apis", { max_price: 0.005, limit: 100 });
  assert.ok(cheap.data.total_matches > 0 && cheap.data.results.every((e) => e.price_usdc != null && e.price_usdc <= 0.005));
  const none = await call("search_x402_apis", { query: "zzzz-no-such-term" });
  assert.equal(none.data.total_matches, 0);
});

const liveStats = async () => (await fetch(API + "/api/v1/stats")).json();

test("list_x402_categories returns the categories the server lists, matching live stats", async () => {
  const r = await call("list_x402_categories");
  const live = await liveStats();
  assert.equal(r.data.categories.length, 10);
  const { tools } = await client.listTools();
  const search = tools.find(t => t.name === "search_x402_apis");
  for (const tool of tools) assert.ok(tool.description.length >= 300 && tool.description.length <= 450, tool.name);
  for (const cat of r.data.categories) {
    assert.ok(search.description.includes(cat.name));
    assert.ok(search.inputSchema.properties.category.description.includes(cat.slug));
    const sample = await call("search_x402_apis", { category: cat.slug, limit: 1 });
    assert.equal(sample.data.results[0].category, cat.name);
    const liveCat = live.categories[cat.name];
    assert.ok(liveCat, cat.name);
    assert.equal(cat.indexed, liveCat.total, cat.name);
    assert.equal(cat.live_verified_402, liveCat.verified, cat.name);
  }
});

test("get_x402_endpoint by slug and by URL; unknown slug is a tool error", async () => {
  const slug = "joblockhq-permit-data-agent-api-census-building-permits-colorado-0-05";
  const bySlug = await call("get_x402_endpoint", { slug });
  assert.equal(bySlug.isError, false);
  assert.equal(bySlug.data.slug, slug);
  assert.equal(bySlug.data.verified_402, true);
  assert.equal(bySlug.data.price_usdc, 0.05);
  assert.match(bySlug.data.probe_curl, /^curl -i '/);
  const byUrl = await call("get_x402_endpoint", { url: bySlug.data.url });
  assert.equal(byUrl.data.slug, slug);
  // slug parity with the live staging detail page
  const page = await fetch(API + "/api/" + slug);
  assert.equal(page.status, 200);
  const missing = await call("get_x402_endpoint", { slug: "no-such-endpoint" });
  assert.equal(missing.isError, true);
  const noArgs = await call("get_x402_endpoint", {});
  assert.equal(noArgs.isError, true);
});

test("get_x402_stats matches the live index", async () => {
  const r = await call("get_x402_stats");
  const live = await liveStats();
  assert.equal(r.data.endpoints_indexed, live.endpoints_indexed);
  assert.equal(r.data.live_verified_402, live.live_verified_402);
  assert.equal(r.data.slugged_endpoints, live.endpoints_indexed);
});

test("slug parity: MCP slugs equal the x402search Worker slugs for every indexed endpoint", async () => {
  const { buildSlugs } = await import("../dist/slugs.mjs");
  const idx = await (await fetch(API + "/api/v1/index")).json();
  const mine = buildSlugs(idx.endpoints);
  for (const e of idx.endpoints) assert.equal(mine.byId.get(e.id), e.slug, e.id);
});

test("package metadata: MIT, bin entry, default API URL documented", () => {
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.name, "@overload-studio/x402search-mcp");
  assert.equal(pkg.mcpName, "io.github.mechatomic1-design/x402search-mcp");
  assert.equal(pkg.publishConfig.access, "public");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.bin["x402search-mcp"], "dist/index.js");
  assert.match(readFileSync(path.join(root, "dist", "client.js"), "utf8"), /https:\/\/x402search\.com/);
});
