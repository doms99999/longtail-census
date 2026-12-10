// LongTail Census — pure statistics over a CoinGecko markets snapshot.
// No I/O here: server and tests feed it rows, it returns the census.

export const EXCLUDED_IDS = new Set([
  // Stablecoins and wrapped/bridged majors pollute a Solana-native census:
  // they are dollars and other chains' assets wearing a Solana address.
  "tether", "usd-coin", "dai", "usds", "ethena-usde", "paypal-usd",
  "first-digital-usd", "true-usd", "paxos-standard", "usdd", "frax",
  "wrapped-bitcoin", "wrapped-ether", "wrapped-solana", "weth", "wbtc",
  "coinbase-wrapped-btc", "binance-bridged-usdt-bnb-smart-chain",
  "staked-sol", "marinade-staked-sol", "jito-staked-sol", "binance-staked-sol",
  "wrapped-steth", "lido-staked-ether",
  // Tokenized T-bill / money-market funds: dollars in a suit, $0 CEX volume.
  "circle-usyc", "blackrock-usd-institutional-digital-liquidity-fund",
  "superstate-short-duration-us-government-securities-fund-ustb",
  "janus-henderson-anemoy-aaa-clo-fund", "ondo-us-dollar-yield",
  "mountain-protocol-usdm", "openeden-tbill", "matrixdock-short-term-treasury-bill",
]);

export function cleanUniverse(rows) {
  return (rows || [])
    .filter((r) => r && r.id && !EXCLUDED_IDS.has(r.id))
    .filter((r) => Number(r.market_cap) > 0)
    .filter((r) => !/treasury|money market|t-bill|government|bond fund|staked|wrapped|strategy token/i.test(r.name || ""))
    .filter((r) => !/^(usd|usyc|ousg)/i.test(r.symbol || ""))
    .map((r) => ({
      id: r.id,
      symbol: String(r.symbol || "").toUpperCase(),
      name: r.name || r.id,
      image: r.image || null,
      price: Number(r.current_price) || 0,
      marketCap: Number(r.market_cap) || 0,
      volume24h: Number(r.total_volume) || 0,
      change24h: r.price_change_percentage_24h_in_currency ?? r.price_change_percentage_24h ?? null,
      change7d: r.price_change_percentage_7d_in_currency ?? null,
      rank: r.market_cap_rank ?? null,
    }))
    .sort((a, b) => b.marketCap - a.marketCap);
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const share = (part, total) => (total > 0 ? part / total : 0);

export function median(xs) {
  const s = [...xs].filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Gini coefficient of market-cap distribution, 0 (equal) .. 1 (one token owns all). */
export function gini(values) {
  const s = [...values].filter((v) => v > 0).sort((a, b) => a - b);
  const n = s.length;
  if (n < 2) return 0;
  const total = sum(s);
  let cum = 0;
  s.forEach((v, i) => { cum += (i + 1) * v; });
  return (2 * cum) / (n * total) - (n + 1) / n;
}

export function census(rows) {
  const u = cleanUniverse(rows);
  const totalMcap = sum(u.map((t) => t.marketCap));
  const totalVol = sum(u.map((t) => t.volume24h));
  const topShare = (k, key, total) => share(sum(u.slice(0, k).map((t) => t[key])), total);
  const changes = u.map((t) => t.change24h).filter((x) => x != null);
  const green = changes.filter((x) => x > 0).length;
  const turnover = u.map((t) => (t.marketCap > 0 ? t.volume24h / t.marketCap : 0));
  // Zombie: listed and capitalised, but almost nobody traded it in 24h.
  const zombies = u.filter((t) => t.marketCap >= 1e6 && t.volume24h / t.marketCap < 0.001);
  const tiers = [
    { label: "Whales  > $1B", min: 1e9 },
    { label: "Majors  $100M–$1B", min: 1e8 },
    { label: "Mid-tail  $25M–$100M", min: 2.5e7 },
    { label: "Deep tail  < $25M", min: 0 },
  ].map((tier, i, arr) => {
    const max = i === 0 ? Infinity : arr[i - 1].min;
    const members = u.filter((t) => t.marketCap >= tier.min && t.marketCap < max);
    return {
      label: tier.label,
      count: members.length,
      mcapShare: share(sum(members.map((t) => t.marketCap)), totalMcap),
      volShare: share(sum(members.map((t) => t.volume24h)), totalVol),
    };
  });
  // Attention gap: volume share divided by market-cap share.
  // >1 = punching above its weight today; <1 = capital sitting quiet.
  const attention = u
    .filter((t) => t.marketCap >= 1e6 && t.volume24h >= 1e5)
    .map((t) => ({ ...t, gap: share(t.volume24h, totalVol) / Math.max(share(t.marketCap, totalMcap), 1e-12) }))
    .sort((a, b) => b.gap - a.gap);
  return {
    count: u.length,
    totalMcap, totalVol,
    top1Mcap: topShare(1, "marketCap", totalMcap),
    top5Mcap: topShare(5, "marketCap", totalMcap),
    top10Mcap: topShare(10, "marketCap", totalMcap),
    top50Mcap: topShare(50, "marketCap", totalMcap),
    tailMcap: 1 - topShare(50, "marketCap", totalMcap),
    top10Vol: topShare(10, "volume24h", totalVol),
    tailVol: 1 - topShare(50, "volume24h", totalVol),
    gini: gini(u.map((t) => t.marketCap)),
    breadth: changes.length ? green / changes.length : 0,
    greenCount: green, changeCount: changes.length,
    medianChange24h: median(changes),
    meanChange24h: changes.length ? sum(changes) / changes.length : null,
    medianTurnover: median(turnover),
    zombieCount: zombies.length,
    zombieShare: u.length ? zombies.length / u.length : 0,
    zombies: zombies.slice(0, 8),
    tiers,
    loudest: attention.slice(0, 5),
    quietest: attention.slice(-5).reverse(),
    leaders: u.slice(0, 10),
    universe: u,
  };
}

export function verdict(c) {
  const pct = (x) => `${(x * 100).toFixed(1)}%`;
  const mood = c.breadth >= 0.55 ? "broadly green" : c.breadth <= 0.45 ? "broadly red" : "split down the middle";
  return `Solana's market is ${mood} today (${c.greenCount}/${c.changeCount} tokens up), ` +
    `but it is still a whale's pond: the top 10 hold ${pct(c.top10Mcap)} of market cap ` +
    `while the entire tail beyond #50 holds ${pct(c.tailMcap)}. ` +
    `${c.zombieCount} listed tokens (${pct(c.zombieShare)}) barely traded at all.`;
}

export function shareThread(c, dateStr) {
  const pct = (x) => `${(x * 100).toFixed(1)}%`;
  const lines = [
    `🧮 LongTail Census — Solana, ${dateStr}`,
    ``,
    verdict(c),
    ``,
    `• Top 1: ${pct(c.top1Mcap)} of market cap · Top 10: ${pct(c.top10Mcap)} · Tail (#51+): ${pct(c.tailMcap)}`,
    `• Breadth: ${pct(c.breadth)} green, median token ${c.medianChange24h >= 0 ? "+" : ""}${c.medianChange24h?.toFixed(2)}% (24h)`,
    `• Gini ${c.gini.toFixed(3)} · Zombies: ${c.zombieCount} tokens with <0.1% daily turnover`,
  ];
  if (c.loudest[0]) lines.push(`• Loudest vs its size: $${c.loudest[0].symbol} (${c.loudest[0].gap.toFixed(1)}× its market-cap share in volume)`);
  lines.push(``, `Data by @CoinGecko API · ${c.count} Solana-ecosystem tokens, stables/wrapped excluded.`);
  return lines.join("\n");
}
