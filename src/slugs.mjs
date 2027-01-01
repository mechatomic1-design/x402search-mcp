// Deterministic slug logic — kept identical to x402search src/slugs.ts so links resolve to /category/:slug and /api/:slug.
export const CATEGORY_SLUGS = {
  "Public & Gov Data": "public-gov-data",
  "AI & LLMs": "ai-llms",
  "Search & Scraping": "search-scraping",
  "Finance & Markets": "finance-markets",
  "Developer & Infra": "developer-infra",
  "Geo & Weather": "geo-weather",
  "Logistics & Freight": "logistics-freight",
  "Travel & Mobility": "travel-mobility",
  "IoT & Smart Home": "iot-smart-home",
  "Robotics & Industrial": "robotics-industrial",
};
export const CATEGORY_ORDER = Object.keys(CATEGORY_SLUGS);
const LEGACY = { "public & legal data": "Public & Gov Data", "public & gov data": "Public & Gov Data", ai: "AI & LLMs", "ai & llms": "AI & LLMs", crypto: "Finance & Markets", "finance & markets": "Finance & Markets", infrastructure: "Developer & Infra", "developer & infra": "Developer & Infra", "search & scraping": "Search & Scraping", "geo & weather": "Geo & Weather" };
export const canonCategory = (c) => LEGACY[String(c || "").trim().toLowerCase()] || String(c || "");

export function slugify(s) {
  return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
function trimSlug(s, max = 96) {
  if (s.length <= max) return s;
  return s.slice(0, max).replace(/-[^-]*$/, "").replace(/-+$/g, "") || s.slice(0, max);
}
function urlParts(u) {
  try { const x = new URL(u); return { host: x.hostname.replace(/^www\./, ""), tail: (x.pathname + (x.search ? "-" + x.search.slice(1) : "")).replace(/^\/+/, "") }; }
  catch { return { host: "", tail: u }; }
}
function baseSlug(e) { return trimSlug(slugify(String(e.name || "").replace(/\s+[—–-]\s+/g, " "))) || "endpoint"; }

export function buildSlugs(endpoints) {
  const eps = endpoints.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const baseCount = new Map();
  for (const e of eps) { const b = baseSlug(e); baseCount.set(b, (baseCount.get(b) || 0) + 1); }
  const cand = new Map();
  for (const e of eps) {
    const b = baseSlug(e);
    if ((baseCount.get(b) || 0) === 1) { cand.set(e.id, b); continue; }
    const { host, tail } = urlParts(e.url);
    cand.set(e.id, trimSlug([b, slugify(host), slugify(tail)].filter(Boolean).join("-"), 110));
  }
  const candCount = new Map();
  for (const s of cand.values()) candCount.set(s, (candCount.get(s) || 0) + 1);
  const byId = new Map(), bySlug = new Map();
  for (const e of eps) {
    let s = cand.get(e.id);
    if ((candCount.get(s) || 0) > 1) s = s + "-" + fnv1a(e.id);
    if (bySlug.has(s) || s === "site" || s === "v1") { const root = s; let n = 2; while (bySlug.has(s) || s === "site" || s === "v1") s = root + "-" + n++; }
    byId.set(e.id, s); bySlug.set(s, e);
  }
  return { byId, bySlug };
}
