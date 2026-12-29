// Cloudflare Worker: read-only Kalshi public market-data relay.
// Deploy this file as a Worker, then copy its workers.dev URL into the dashboard setup.
const ALLOWED_ORIGIN = "https://goldustt2.github.io";

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "GET") {
      return Response.json({ error: "GET only" }, { status: 405, headers: cors });
    }

    const incoming = new URL(request.url);
    const series = incoming.searchParams.get("series_ticker") || "KXBTC15M";
    if (!/^[A-Z0-9_-]{2,40}$/.test(series)) {
      return Response.json({ error: "Invalid series_ticker" }, { status: 400, headers: cors });
    }

    const upstreams = [
      "https://api.elections.kalshi.com/trade-api/v2",
      "https://external-api-read.kalshi.com/trade-api/v2",
      "https://external-api.kalshi.com/trade-api/v2"
    ];
    const failures = [];

    for (const base of upstreams) {
      try {
        const upstream = await fetch(
          base + "/markets?series_ticker=" + encodeURIComponent(series) + "&status=open&limit=100",
          { headers: { "Accept": "application/json" } }
        );
        if (!upstream.ok) {
          failures.push(new URL(base).hostname + " HTTP " + upstream.status);
          continue;
        }
        const body = await upstream.json();
        return Response.json(body, {
          headers: {
            ...cors,
            "Cache-Control": "public, max-age=5",
            "X-Data-Source": new URL(base).hostname
          }
        });
      } catch (error) {
        failures.push(new URL(base).hostname + " " + String(error?.message || error));
      }
    }

    return Response.json(
      { error: "All public Kalshi endpoints failed", details: failures },
      { status: 502, headers: { ...cors, "Cache-Control": "no-store" } }
    );
  }
};
