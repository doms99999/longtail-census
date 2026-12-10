# LongTail Census — Solana's market, counted

**Most dashboards tell you prices. LongTail Census tells you the shape of the market:**
every day it counts the top Solana-ecosystem tokens on CoinGecko and shows how much of
Solana is really the long tail — who holds the capital, who is awake, and who is a zombie.

Live example (11 Dec 2026 snapshot): the top 10 tokens held **75.2%** of market cap while
the entire tail beyond #50 held **9.3%**; only **14%** of tokens were green, and **29 listed
tokens barely traded at all**. That is a story a writer can quote and a reader can share —
so the page generates the shareable artifact for you: a copy-ready X thread and a PNG census card.

![Desktop](docs/screenshots/01-desktop.png)
![Attention gap](docs/screenshots/02-attention.png)
![Mobile](docs/screenshots/03-mobile.png)

## What it shows

- **Concentration** — top 1/5/10/50 market-cap and volume shares, tail share, Gini coefficient, tier table.
- **Breadth** — % of tokens green in 24h, median vs mean change (whales skew the mean; the median is the typical token).
- **Attention gap** — volume share ÷ market-cap share per token: who is punching above their size today, whose capital sits quiet.
- **Zombie ward** — tokens with ≥$1M market cap but <0.1% daily turnover: listed, capitalised, effectively untradeable at size.
- **Onchain pulse** — trending Solana DEX pools (liquidity + 24h volume) from CoinGecko's onchain data.
- **Share kit** — auto-written census thread (copy button) and a downloadable 1080×1350 census card PNG, regenerated from live data.

## Run it

```bash
npm install
npm run build
npm start          # http://localhost:8793
npm test           # 8 unit tests for the census math
```

No API key needed: keyless mode uses CoinGecko's public API. To use a key
(e.g. the hackathon Analyst plan), copy `.env.example` to your environment and set
`COINGECKO_API_KEY` — it is read server-side only and never reaches the browser.

## How CoinGecko API is used

CoinGecko is the entire data engine. The server proxy calls
`GET /coins/markets?category=solana-ecosystem&per_page=250&price_change_percentage=24h,7d`
(public API keyless, Pro API `pro-api.coingecko.com` with `x-cg-pro-api-key` when a key is set),
cached for 2 minutes. Every statistic on the page — concentration, breadth, Gini, tiers,
attention gap, zombies — is computed from that snapshot in `shared/census.mjs` (pure, unit-tested).
Trending Solana pools come from CoinGecko's onchain product (GeckoTerminal API).
Attribution ("Data by CoinGecko") is shown in the header, share thread, card and footer.

## How Solana is used

The census universe is the Solana ecosystem itself: CoinGecko's `solana-ecosystem` category,
cleaned of stablecoins, wrapped/staked majors and tokenized-treasury tokens so the count
reflects native Solana market structure, plus live Solana DEX pool data (network `solana`)
for the onchain pulse. It is a read-only analytics/media tool — no wallet, no transactions.

## Methodology & honest limitations

- Universe = top 250 Solana-ecosystem coins by market cap; after exclusions ~199 counted.
  Tokens ranked below 250 are not in the census, so "the tail" means ranks 51–250, stated on the page.
- Exclusions are explicit in `shared/census.mjs` (`EXCLUDED_IDS` + name/symbol filters for
  staked/wrapped/treasury tokens) — dollars in a suit would otherwise dominate the zombie list.
- Snapshot, not history: each visit recounts from live data; there is no stored time series yet.
- Volume is CoinGecko's aggregated 24h volume; a token trading only onchain may look quieter than it is.
- Not financial advice. Built from 11 Dec 2026 during the CoinGecko × Superteam Long Tail hackathon (Analytics, Data & Media track).
