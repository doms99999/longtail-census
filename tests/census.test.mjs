import { test } from "node:test";
import assert from "node:assert/strict";
import { census, cleanUniverse, gini, median, shareThread } from "../shared/census.mjs";

const row = (id, mcap, vol, chg) => ({ id, symbol: id, name: id, market_cap: mcap, total_volume: vol, current_price: 1, price_change_percentage_24h_in_currency: chg });

test("stablecoins and wrapped majors are excluded", () => {
  const u = cleanUniverse([row("tether", 1e11, 1e10, 0), row("solana", 5e10, 2e9, 2), row("bonk", 1e9, 1e8, -3)]);
  assert.deepEqual(u.map((t) => t.id), ["solana", "bonk"]);
});

test("concentration shares add up", () => {
  const rows = Array.from({ length: 100 }, (_, i) => row(`t${i}`, 100 - i, 10, i % 2 ? 1 : -1));
  const c = census(rows);
  assert.equal(c.count, 100);
  assert.ok(Math.abs(c.top50Mcap + c.tailMcap - 1) < 1e-9);
  assert.ok(c.top10Mcap > c.tailMcap / 5);
  assert.equal(c.breadth, 0.5);
});

test("gini: equal distribution ~0, monopoly ~1", () => {
  assert.ok(gini([10, 10, 10, 10]) < 0.01);
  assert.ok(gini([1000, 1, 1, 1]) > 0.7);
});

test("median handles even counts and junk", () => {
  assert.equal(median([1, 3, 2, 4]), 2.5);
  assert.equal(median([]), null);
});

test("zombies need capital but no turnover", () => {
  const c = census([row("alive", 1e8, 1e7, 1), row("zombie", 5e7, 100, 0), row("dust", 100, 0, 0)]);
  assert.equal(c.zombieCount, 1);
  assert.equal(c.zombies[0].id, "zombie");
});

test("attention gap ranks loud small tokens first", () => {
  const c = census([row("big", 1e10, 1e8, 0), row("loud", 1e7, 5e7, 9), row("mid", 1e8, 1e6, 0)]);
  assert.equal(c.loudest[0].id, "loud");
  assert.ok(c.loudest[0].gap > 1);
});

test("tiers partition the universe", () => {
  const c = census([row("a", 2e9, 1, 0), row("b", 5e8, 1, 0), row("c", 5e7, 1, 0), row("d", 5e6, 1, 0)]);
  assert.equal(c.tiers.reduce((s, t) => s + t.count, 0), 4);
  assert.ok(Math.abs(c.tiers.reduce((s, t) => s + t.mcapShare, 0) - 1) < 1e-9);
});

test("share thread contains the headline numbers", () => {
  const c = census([row("solana", 5e10, 2e9, 2), row("bonk", 1e9, 3e8, -1)]);
  const s = shareThread(c, "11 Dec 2026");
  assert.match(s, /LongTail Census/);
  assert.match(s, /Top 1:/);
  assert.match(s, /CoinGecko/);
});
