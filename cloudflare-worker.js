// Read-only public Kalshi market-data relay plus anonymous aggregate flow analytics.
const ALLOWED_ORIGIN = "https://goldustt2.github.io";
const BASES = [
  "https://external-api-read.kalshi.com/trade-api/v2",
  "https://api.elections.kalshi.com/trade-api/v2",
  "https://external-api.kalshi.com/trade-api/v2"
];
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
async function getJson(base, path) {
  const response = await fetch(base + path, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(new URL(base).hostname + " HTTP " + response.status);
  return response.json();
}
function levelsTotal(levels) {
  return (levels || []).slice(-5).reduce((sum, row) => sum + Number(row[1] || 0), 0);
}
export default {
 async fetch(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "GET") return Response.json({ error: "GET only" }, { status: 405, headers: cors });
  const url = new URL(request.url);
  const series = url.searchParams.get("series_ticker") || "KXBTC15M";
  if (!/^[A-Z0-9_-]{2,40}$/.test(series)) return Response.json({ error: "Invalid series_ticker" }, { status: 400, headers: cors });
  const failures = [];
  for (const base of BASES) {
   try {
    const marketData = await getJson(base, "/markets?series_ticker=" + encodeURIComponent(series) + "&status=open&limit=100");
    if (url.searchParams.get("mode") !== "flow") {
     return Response.json(marketData, { headers: { ...cors, "Cache-Control": "public, max-age=5", "X-Data-Source": new URL(base).hostname } });
    }
    const now = Date.now();
    const markets = (marketData.markets || []).filter(m => m.close_time && Date.parse(m.close_time) > now).sort((a,b) => Date.parse(a.close_time)-Date.parse(b.close_time));
    if (!markets.length) throw new Error("No open markets found");
    const market = markets[0], ticker = market.ticker;
    const [bookData, tradeData] = await Promise.all([
      getJson(base, "/markets/" + encodeURIComponent(ticker) + "/orderbook?depth=10"),
      getJson(base, "/markets/trades?ticker=" + encodeURIComponent(ticker) + "&limit=100")
    ]);
    const book = bookData.orderbook_fp || bookData.orderbook || {};
    const yesLevels = book.yes_dollars || book.yes || [];
    const noLevels = book.no_dollars || book.no || [];
    const trades = tradeData.trades || [];
    const cutoff = now - 5 * 60 * 1000;
    const recent = trades.filter(t => {
      const ts = Date.parse(t.created_time || t.ts || "");
      return Number.isFinite(ts) && ts >= cutoff;
    });
    let yes = 0, no = 0, large = 0, largeContracts = 0;
    for (const t of recent) {
      const side = String(t.taker_side || t.taker_outcome_side || "").toLowerCase();
      const qty = Number(t.count_fp ?? t.count ?? t.quantity ?? 0);
      if (side === "yes") yes += qty;
      if (side === "no") no += qty;
      if (qty >= 25) { large++; largeContracts += qty; }
    }
    const yesDepth = levelsTotal(yesLevels), noDepth = levelsTotal(noLevels);
    const totalDepth = yesDepth + noDepth;
    const tradeTilt = yes > no * 1.15 ? "YES" : no > yes * 1.15 ? "NO" : "NEUTRAL";
    const bookTilt = totalDepth > 0 && yesDepth > noDepth * 1.15 ? "YES" : totalDepth > 0 && noDepth > yesDepth * 1.15 ? "NO" : "NEUTRAL";
    return Response.json({
      markets: marketData.markets,
      flow: {
        ticker, tradeCount: recent.length, yesTakerContracts: yes, noTakerContracts: no,
        largeTradeCount: large, largeTradeContracts: largeContracts,
        yesBidDepth: yesDepth, noBidDepth: noDepth, tradeTilt, bookTilt,
        sampledAt: new Date(now).toISOString()
      }
    }, { headers: { ...cors, "Cache-Control": "public, max-age=5", "X-Data-Source": new URL(base).hostname } });
   } catch (error) { failures.push(String(error?.message || error)); }
  }
  return Response.json({ error: "Kalshi public market-data request failed", details: failures }, { status: 502, headers: { ...cors, "Cache-Control": "no-store" } });
 }
};
