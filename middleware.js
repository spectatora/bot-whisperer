// middleware.js — Vercel Routing Middleware (Edge runtime, the default).
//
// Why this exists: index.html is served as a STATIC file, so a passive reader
// that fetches the raw HTML without running JavaScript (most server-side AI
// agents, scrapers, link unfurlers) never triggers the page's /api/log ping
// and slips through unlogged. Middleware runs on the server for EVERY request
// — including the static page — so those silent readers finally show up.
//
// Placement: this file must sit at the project root, next to vercel.json.
// No package.json or dependencies are required.
//
// Critical behavior: if a middleware returns a Response, that Response REPLACES
// the page. We only want to observe, so we log and then return nothing, which
// lets the request continue to its real destination untouched.

export const config = {
  // Edge is the default runtime; stated here for clarity.
  runtime: "edge"
};

export default function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const h = request.headers;

  // The /api/* functions already log themselves (source "log" / "beacon").
  // Skip them here so each visit produces one clean middleware line, and skip
  // obvious static noise so the log stays readable.
  if (
    path.startsWith("/api/") ||
    path === "/favicon.ico" ||
    path === "/robots.txt"
  ) {
    return; // continue, no extra log
  }

  // First entry in x-forwarded-for is the client IP; Vercel sets this header.
  const fwd = (h.get("x-forwarded-for") || "").split(",")[0].trim();
  const ua = h.get("user-agent") || "";

  const record = {
    tag: "[AGENT-LOG]",
    source: "middleware",        // distinguishes server-side hits from the JS ping
    time: new Date().toISOString(),
    method: request.method,
    path: path + (url.search || ""),
    ip: fwd || h.get("x-real-ip") || null,
    userAgent: ua || null,
    referer: h.get("referer") || h.get("referrer") || null,
    acceptLanguage: h.get("accept-language") || null,
    // Some agents send a "from" header or custom signals — capture if present.
    from: h.get("from") || null,
    looksLikeBot: isLikelyBot(ua)
  };

  // One line per request. Filter for [AGENT-LOG] in Vercel's runtime logs.
  console.log("[AGENT-LOG]", JSON.stringify(record));

  // Return nothing => the request proceeds to index.html unchanged.
}

function isLikelyBot(ua) {
  if (!ua) return true; // a missing user-agent is itself a strong signal
  const s = ua.toLowerCase();
  const markers = [
    "bot", "crawl", "spider", "slurp", "fetch", "python", "node",
    "go-http", "java", "curl", "wget", "headless", "puppeteer",
    "playwright", "scrapy", "gpt", "openai", "claude", "anthropic",
    "perplexity", "gemini", "bingpreview", "facebookexternalhit",
    "bytespider", "ccbot", "google-extended"
  ];
  return markers.some((m) => s.includes(m));
}
