import { useEffect, useMemo, useState } from "react";
// @ts-ignore shared pure-math module, typed via census.d.mts
import { census, verdict, shareThread } from "../shared/census.mjs";

interface Pool { name: string; address: string; reserveUsd: number; volume24h: number; change24h: string | null }
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const usd = (x: number) => x >= 1e9 ? `$${(x / 1e9).toFixed(2)}B` : x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${(x / 1e3).toFixed(1)}K` : `$${x.toFixed(0)}`;
const chg = (x: number | null) => x == null ? "—" : `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;

export default function App() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    fetch("/api/census").then((r) => r.json()).then((j) => j.error ? setErr(j.error) : setData(j)).catch((e) => setErr(String(e)));
  }, []);
  const c = useMemo(() => data ? census(data.rows) : null, [data]);
  if (err) return <div className="wrap"><div className="err">Could not load CoinGecko data: {err}. Refresh in a minute — the public API rate-limits.</div></div>;
  if (!c) return <div className="wrap"><p className="muted">Counting Solana's long tail…</p></div>;
  const dateStr = new Date(data.fetchedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const thread = shareThread(c, dateStr);

  const downloadCard = () => {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1350;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#060a11"; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = "#2f81f7"; g.fillRect(0, 0, 1080, 14);
    g.fillStyle = "#e6edf3"; g.font = "800 64px system-ui"; g.fillText("LongTail Census", 70, 150);
    g.fillStyle = "#8b98a9"; g.font = "400 36px system-ui"; g.fillText(`Solana · ${dateStr} · ${c.count} tokens counted`, 70, 210);
    const lines: [string, string][] = [
      ["Top 10 share of market cap", pct(c.top10Mcap)],
      ["Entire tail beyond #50", pct(c.tailMcap)],
      ["Tokens green (24h)", `${c.greenCount}/${c.changeCount}`],
      ["Median token (24h)", chg(c.medianChange24h)],
      ["Zombie tokens", `${c.zombieCount} (${pct(c.zombieShare)})`],
      ["Gini concentration", c.gini.toFixed(3)],
    ];
    lines.forEach(([k, v], i) => {
      const y = 360 + i * 140;
      g.fillStyle = "#8b98a9"; g.font = "400 34px system-ui"; g.fillText(k, 70, y);
      g.fillStyle = "#e6edf3"; g.font = "800 72px system-ui"; g.fillText(v, 70, y + 78);
    });
    g.fillStyle = "#8b98a9"; g.font = "400 30px system-ui";
    g.fillText("Data by CoinGecko API · stables, wrapped, staked, treasury excluded", 70, 1280);
    const a = document.createElement("a"); a.download = "longtail-census.png"; a.href = cv.toDataURL("image/png"); a.click();
  };

  return (
    <div className="wrap">
      <header>
        <div><div className="logo">LongTail <span>Census</span></div>
        <div className="tag">Solana's market, counted — not just priced.</div></div>
        <div className="badge">{c.count} tokens · {dateStr} · Data by CoinGecko</div>
      </header>

      <div className="hero">
        <h1>{verdict(c)}</h1>
        <p>Every day this page counts the top {c.count} Solana-ecosystem tokens on CoinGecko
        (stablecoins, wrapped/staked and treasury tokens excluded) and answers one question most dashboards skip:
        how much of this market is actually the long tail?</p>
      </div>

      <div className="grid">
        <div className="card"><div className="k">Top 10 share</div><div className="v">{pct(c.top10Mcap)}</div><div className="s">of {usd(c.totalMcap)} market cap</div></div>
        <div className="card"><div className="k">The tail (#51+)</div><div className="v">{pct(c.tailMcap)}</div><div className="s">{c.count - 50} tokens combined</div></div>
        <div className="card"><div className="k">Breadth</div><div className="v">{pct(c.breadth, 0)} green</div><div className="s">{c.greenCount}/{c.changeCount} up in 24h</div></div>
        <div className="card"><div className="k">Median token</div><div className="v">{chg(c.medianChange24h)}</div><div className="s">mean {chg(c.meanChange24h)} — whales skew it</div></div>
        <div className="card"><div className="k">Zombies</div><div className="v">{c.zombieCount}</div><div className="s">{pct(c.zombieShare)} barely traded (&lt;0.1% turnover)</div></div>
        <div className="card"><div className="k">Gini</div><div className="v">{c.gini.toFixed(3)}</div><div className="s">0 = equal · 1 = one token owns all</div></div>
      </div>

      <section>
        <h2>Where the money sits</h2>
        <p>Market-cap share by rank. The long tail is long in count, short in capital.</p>
        <div className="bar">
          <div style={{ width: pct(c.top10Mcap), background: "#2f81f7" }}>Top 10 · {pct(c.top10Mcap)}</div>
          <div style={{ width: pct(c.top50Mcap - c.top10Mcap), background: "#1f6feb" }}>#11–50 · {pct(c.top50Mcap - c.top10Mcap)}</div>
          <div style={{ width: pct(c.tailMcap), background: "#2b3646" }}>Tail · {pct(c.tailMcap)}</div>
        </div>
        <div className="legend"><span>Volume tells the same story: top 10 = {pct(c.top10Vol)} of {usd(c.totalVol)} traded in 24h; the tail = {pct(c.tailVol)}.</span></div>
        <table><thead><tr><th>Tier</th><th>Tokens</th><th>Market-cap share</th><th>Volume share</th></tr></thead>
        <tbody>{c.tiers.map((t: any) => <tr key={t.label}><td>{t.label}</td><td>{t.count}</td><td>{pct(t.mcapShare)}</td><td>{pct(t.volShare)}</td></tr>)}</tbody></table>
      </section>

      <section>
        <h2>Attention gap: loud vs quiet</h2>
        <p>Volume share divided by market-cap share. Above 1× a token is punching above its size today;
        below 1× its capital is sitting quiet. This is where tomorrow's rotation usually shows up first.</p>
        {c.loudest.map((t: any) => (
          <div className="row" key={t.id}><span><b>${t.symbol}</b> <span className="muted">{t.name} · {usd(t.marketCap)}</span></span>
          <span><b>{t.gap.toFixed(1)}×</b> <span className={t.change24h >= 0 ? "pos" : "neg"}>{chg(t.change24h)}</span></span></div>
        ))}
        <p className="muted" style={{ marginTop: 14 }}>Quietest capital: {c.quietest.map((t: any) => `$${t.symbol} (${t.gap.toFixed(2)}×)`).join(" · ")}</p>
      </section>

      <section>
        <h2>The zombie ward</h2>
        <p>{c.zombieCount} tokens hold at least $1M of market cap yet turned over less than 0.1% of it in 24 hours.
        Listed, capitalised — and effectively untradeable at size. Median turnover across the census is {pct(c.medianTurnover ?? 0, 2)}.</p>
        {c.zombies.map((t: any) => (
          <div className="row" key={t.id}><span><b>${t.symbol}</b> <span className="muted">{t.name}</span></span>
          <span className="muted">{usd(t.marketCap)} cap · {usd(t.volume24h)} traded</span></div>
        ))}
      </section>

      {data.pools?.length > 0 && (
        <section>
          <h2>Onchain pulse (Solana pools)</h2>
          <p>Trending Solana DEX pools right now, from CoinGecko's onchain data — where the tail is actually being traded, not just listed.</p>
          {data.pools.map((p: Pool) => (
            <div className="row" key={p.address}><span><b>{p.name}</b></span>
            <span className="muted">{usd(p.reserveUsd)} liquidity · {usd(p.volume24h)} vol 24h</span></div>
          ))}
        </section>
      )}

      <section>
        <h2>Share today's census</h2>
        <p>Built for writers and posters: copy the thread, or download the card image. Numbers regenerate from live data every visit.</p>
        <pre>{thread}</pre>
        <div className="btns">
          <button onClick={() => { navigator.clipboard.writeText(thread); setCopied(true); }}>{copied ? "Copied ✓" : "Copy thread"}</button>
          <button className="ghost" onClick={downloadCard}>Download card PNG</button>
        </div>
      </section>

      <footer>
        Methodology: top 250 CoinGecko “Solana ecosystem” coins by market cap, stablecoins and wrapped/staked
        majors excluded ({c.count} counted), snapshot {new Date(data.fetchedAt).toLocaleString()}.
        Zombie = market cap ≥ $1M and 24h volume &lt; 0.1% of market cap. Attention gap = volume share ÷ market-cap share.
        This is a census, not financial advice. Market data by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>;
        onchain pool data via CoinGecko's GeckoTerminal. Built for the CoinGecko × Superteam Long Tail hackathon, Analytics track.
      </footer>
    </div>
  );
}
