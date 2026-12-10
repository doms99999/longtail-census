# SUBMISSION — Long Tail: Analytics, Data & Media

## Project name
LongTail Census — Solana's market, counted

## One-liner / description
Most dashboards tell you prices. LongTail Census tells you the shape of Solana's market: it counts the top ~200 native Solana-ecosystem tokens on CoinGecko every day and shows how concentrated the market really is — top-10 vs tail share, breadth, Gini, an "attention gap" ranking (volume share ÷ market-cap share), and a zombie ward of listed tokens that barely trade. On 11 Dec it found the top 10 holding 75.2% of market cap while the entire tail beyond #50 held 9.3%, only 14% of tokens green, and 29 zombies. Because this track is about insight people share, the page generates the artifact: a copy-ready X thread and a downloadable census-card PNG, regenerated from live data on every visit.

## How CoinGecko API is used
CoinGecko is the entire data engine. A server-side proxy calls GET /coins/markets?category=solana-ecosystem&per_page=250&price_change_percentage=24h,7d (public API keyless; Pro API with x-cg-pro-api-key from server env when set, key never reaches the browser), cached 2 minutes. All statistics — concentration shares, breadth, median vs mean, Gini, tiers, attention gap, zombie detection — are computed from that snapshot in a pure, unit-tested module (8 tests). Trending Solana DEX pools come from CoinGecko's onchain data (GeckoTerminal). "Data by CoinGecko" attribution appears in the header, share thread, card and footer.

## How Solana is used
The census universe is Solana itself: CoinGecko's solana-ecosystem category cleaned of stablecoins, wrapped/staked majors and tokenized-treasury tokens so the count reflects native Solana market structure, plus live Solana DEX pool liquidity/volume (network: solana) for the onchain pulse. Read-only analytics/media — no wallet or transactions, by design.

## Links
- Repo: https://github.com/doms99999/longtail-census
- Demo video (Shorts, 40s): <paste YouTube link after upload — file: demo/longtail-census-short.mp4>
- Live app: run from README (npm install && npm run build && npm start → localhost:8793), keyless.

## Feedback for CoinGecko
The solana-ecosystem category mixes native tokens with stablecoins, wrapped/staked majors and tokenized T-bill funds; a native-only flag or sub-category would make ecosystem analytics much cleaner. Category markets with a platform-address filter would also help.

## Anything else
Built 11 Dec 2026 during the hackathon window. Fifth Long Tail entry from our team, a different project per track as the rules allow (Seeker: LongTail Radar, AI Agents: LongTail Scout, Consumer: Patungan, Trading: Can I Exit?). Methodology and limitations are stated on the page and in the README; no fabricated numbers — every figure regenerates from the live CoinGecko snapshot. X: @briaYZ99
