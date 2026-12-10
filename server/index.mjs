// LongTail Census server: serves the built app + a CoinGecko proxy.
// The API key (optional) lives only in the server environment.
// Keyless mode uses CoinGecko's public API and works fully for this app;
// with COINGECKO_API_KEY set, calls go through the Pro API instead.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const PORT = Number(process.env.PORT || 8793);
const CG_KEY = process.env.COINGECKO_API_KEY || "";

async function cg(path) {
  const base = CG_KEY ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
  const headers = { accept: "application/json" };
  if (CG_KEY) headers["x-cg-pro-api-key"] = CG_KEY;
  const res = await fetch(base + path, { headers });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

let cache = { at: 0, data: null };
async function getCensus() {
  if (Date.now() - cache.at < 120_000 && cache.data) return cache.data;
  const { status, body } = await cg(
    "/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=1&price_change_percentage=24h,7d",
  );
  if (status !== 200 || !Array.isArray(body)) throw new Error(`CoinGecko markets failed (${status})`);
  // Solana onchain pulse via CoinGecko's onchain product (GeckoTerminal).
  let pools = [];
  try {
    const r = await fetch("https://api.geckoterminal.com/api/v2/networks/solana/trending_pools?page=1", { headers: { accept: "application/json" } });
    const j = await r.json();
    pools = (j.data || []).slice(0, 8).map((p) => ({
      name: p.attributes?.name, address: p.attributes?.address,
      reserveUsd: Number(p.attributes?.reserve_in_usd) || 0,
      volume24h: Number(p.attributes?.volume_usd?.h24) || 0,
      change24h: p.attributes?.price_change_percentage?.h24 ?? null,
    }));
  } catch { pools = []; }
  cache = { at: Date.now(), data: { fetchedAt: new Date().toISOString(), keyed: Boolean(CG_KEY), rows: body, pools } };
  return cache.data;
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const json = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  try {
    if (url.pathname === "/api/health") return json(200, { ok: true, keyed: Boolean(CG_KEY) });
    if (url.pathname === "/api/census") return json(200, await getCensus());
    const file = normalize(join(DIST, url.pathname === "/" ? "index.html" : url.pathname));
    if (file.startsWith(DIST) && existsSync(file)) {
      res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
      return res.end(await readFile(file));
    }
    res.writeHead(200, { "content-type": "text/html" });
    res.end(await readFile(join(DIST, "index.html")));
  } catch (e) { json(502, { error: String(e.message || e) }); }
}).listen(PORT, () => console.log(`LongTail Census on :${PORT} (keyed=${Boolean(CG_KEY)})`));
