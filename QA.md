# QA — LongTail Census (11 Dec 2026, keyless)

- Unit tests: 8/8 pass (exclusions, concentration sums, Gini bounds, median, zombie rule, attention ranking, tier partition, share thread).
- Build: tsc + vite clean. Server on :8793, /api/health ok keyed=false.
- Live data: /api/census returned 250 CoinGecko rows + 8 trending Solana pools.
- Census computed live: 199 native tokens counted, top-10 = 75.2% of market cap, tail (#51+) = 9.3%,
  breadth 14% green (28/195), median -2.6% class, Gini ~0.84, 29 zombies. Hero verdict rendered from the same numbers.
- Browser QA (Chromium via Playwright): desktop + mobile + attention screenshots in docs/screenshots/,
  0 console/page errors. Mobile hero visually checked.
- Bug found & fixed during QA: zombie ward was dominated by tokenized T-bill/stable-like tokens
  (USYC, BUIDL, USTB…) and deep-tail tier was empty at the top-250 cutoff. Exclusions expanded
  (staked/wrapped/treasury/name+symbol filters) and tiers re-cut to $25M; numbers above are post-fix.
- Video: demo/longtail-census-short.mp4, 40s, 720x1280, H.264 yuv420p, frames of the real running app with captions.
- Secret scan: no API key in repo; .env.example empty; keyless run verified.
- Honest limits: snapshot not time series; universe capped at CoinGecko top-250 category rows;
  aggregated volume may understate purely-onchain tokens.
