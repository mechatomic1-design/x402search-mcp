// Data access for the x402search MCP server. Uses only FREE x402search routes (/api/v1/index, /api/v1/stats);
// it never pays for or calls the paid /api/v1/search route and never sends payment headers.
import { CATEGORY_ORDER, CATEGORY_SLUGS, buildSlugs, canonCategory } from "./slugs.mjs";

export const DEFAULT_API_URL = "https://x402search-staging.mechatomic1.workers.dev";
export const DETAIL_SITE = "https://x402search.com";

export interface Endpoint {
  id: string; name: string; url: string; description: string; category: string; listed_by?: string;
  facilitator?: string | null; networks?: string[]; price_usdc?: number | null; verified_402: boolean;
  verified_at?: string; http_status?: number; featured?: boolean; slug?: string; [k: string]: unknown;
}

export function apiBase(): string {
  return (process.env.X402SEARCH_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
}

let cache: { at: number; base: string; endpoints: Endpoint[]; generated_at: string; slugs: ReturnType<typeof buildSlugs> } | null = null;
const TTL_MS = 5 * 60 * 1000;

async function getJson(path: string): Promise<any> {
  const res = await fetch(apiBase() + path, { headers: { accept: "application/json", "user-agent": "x402search-mcp/1.0" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("x402search " + path + " returned HTTP " + res.status);
  return res.json();
}

export async function loadIndex() {
  const base = apiBase();
  if (cache && cache.base === base && Date.now() - cache.at < TTL_MS) return cache;
  const idx = await getJson("/api/v1/index");
  const endpoints: Endpoint[] = Array.isArray(idx.endpoints) ? idx.endpoints : [];
  cache = { at: Date.now(), base, endpoints, generated_at: idx.generated_at, slugs: buildSlugs(endpoints) };
  return cache;
}

export function detailUrl(slug: string | undefined): string | undefined {
  return slug ? DETAIL_SITE + "/api/" + slug : undefined;
}

export function summarize(e: Endpoint, slugs: ReturnType<typeof buildSlugs>) {
  const slug = e.slug || slugs.byId.get(e.id);
  return {
    slug,
    name: e.name,
    url: e.url,
    description: e.description,
    category: canonCategory(e.category),
    price_usdc: e.price_usdc ?? null,
    networks: e.networks || [],
    facilitator: e.facilitator ?? null,
    listed_by: e.listed_by,
    verified_402: !!e.verified_402,
    verification: e.verified_402 ? "Live-Verified 402" : "Indexed",
    verified_at: e.verified_at,
    featured: !!e.featured,
    detail_page: detailUrl(slug),
    badge: slug ? DETAIL_SITE + "/badge/" + slug + ".svg" : undefined,
  };
}

export interface SearchArgs { query?: string; category?: string; verified_only?: boolean; max_price?: number; limit?: number }

export async function searchApis(a: SearchArgs) {
  const { endpoints, slugs, generated_at } = await loadIndex();
  const terms = String(a.query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const cat = a.category ? canonCategory(a.category) : "";
  const catSlug = a.category ? String(a.category).trim().toLowerCase() : "";
  const limit = Math.min(Math.max(Number(a.limit) || 10, 1), 100);
  const rows = endpoints.filter((e) => {
    if (a.verified_only && !e.verified_402) return false;
    if (cat) {
      const c = canonCategory(e.category);
      if (c.toLowerCase() !== cat.toLowerCase() && CATEGORY_SLUGS[c] !== catSlug) return false;
    }
    if (a.max_price != null && Number.isFinite(a.max_price) && (e.price_usdc == null || e.price_usdc > a.max_price)) return false;
    if (terms.length) {
      const hay = (e.name + " " + e.description + " " + e.url + " " + e.category).toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  }).sort((x, y) => Number(!!y.featured) - Number(!!x.featured) || Number(!!y.verified_402) - Number(!!x.verified_402) || (x.price_usdc ?? 1e9) - (y.price_usdc ?? 1e9));
  return { source: apiBase(), snapshot_generated_at: generated_at, total_matches: rows.length, returned: Math.min(limit, rows.length), results: rows.slice(0, limit).map((e) => summarize(e, slugs)) };
}

export async function listCategories() {
  const { endpoints, generated_at } = await loadIndex();
  return {
    source: apiBase(), snapshot_generated_at: generated_at,
    categories: CATEGORY_ORDER.map((c) => {
      const rows = endpoints.filter((e) => canonCategory(e.category) === c);
      const prices = rows.map((e) => e.price_usdc).filter((p): p is number => p != null);
      return { name: c, slug: CATEGORY_SLUGS[c], indexed: rows.length, live_verified_402: rows.filter((e) => e.verified_402).length, min_price_usdc: prices.length ? Math.min(...prices) : null, max_price_usdc: prices.length ? Math.max(...prices) : null, category_page: DETAIL_SITE + "/category/" + CATEGORY_SLUGS[c] };
    }),
  };
}

export async function getEndpoint(a: { slug?: string; url?: string }) {
  const { endpoints, slugs } = await loadIndex();
  let e: Endpoint | undefined;
  if (a.slug) e = slugs.bySlug.get(String(a.slug).trim().replace(/^.*\/api\//, "").replace(/\.svg$/, ""));
  if (!e && a.url) {
    const want = String(a.url).trim().replace(/\/+$/, "").toLowerCase();
    e = endpoints.find((x) => x.url.replace(/\/+$/, "").toLowerCase() === want);
  }
  if (!e) return null;
  const s = summarize(e, slugs);
  return { ...s, http_status: e.http_status, x402_version: e.x402_version ?? null, probe_curl: "curl -i '" + e.url + "'", advertised_rails: e.advertised_rails || [] };
}

export async function getStats() {
  const s = await getJson("/api/v1/stats");
  const { slugs } = await loadIndex();
  return { source: apiBase(), ...s, categories: Object.fromEntries(Object.entries(s.categories || {}).map(([k, v]) => [k, { ...(v as object), slug: CATEGORY_SLUGS[k] }])), slugged_endpoints: slugs.byId.size, site_badge: DETAIL_SITE + "/badge/site.svg" };
}
