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
