# BTC 15-Minute Signal Desk

A free, browser-based, read-only Bitcoin technical signal dashboard.

## Run locally
Open `index.html` in a browser, or enable GitHub Pages in the repository settings to publish it.

## Data and method
- Reads public BTC/USDT ticker and 1-minute candles from Binance.
- Refreshes every five seconds.
- Displays EMA(9)/EMA(21), RSI(14), and 15-minute momentum.
- Combines those inputs into a transparent directional heuristic.

The confidence display is a signal-strength score, **not** a calibrated probability or a claim of AI accuracy. It does not connect to Kalshi or place trades. Public market-data availability can vary by region and network.


## Kalshi BTC 15-minute paper research
- The dashboard includes a public aggregate-flow panel for the active KXBTC15M market.
- It summarizes recent public YES/NO taker volume, large prints (25+ contracts), and the top five levels of resting bid depth.
- Public trade data is anonymous at this endpoint: it does not identify individual traders or establish who is profitable.
- The flow relay is read-only. It does not authenticate to a Kalshi account or submit orders.

### Deploy the updated relay
After updating this repository, redeploy `cloudflare-worker.js` to the existing Worker named in `wrangler.toml` (for example, from the repository directory with `npx wrangler deploy`). The dashboard's new flow panel requires this Worker update; until it is deployed, the panel will show that flow data is unavailable.
