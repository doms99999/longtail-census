export interface Token { id: string; symbol: string; name: string; image: string | null; price: number; marketCap: number; volume24h: number; change24h: number | null; change7d: number | null; rank: number | null; gap?: number }
export interface Tier { label: string; count: number; mcapShare: number; volShare: number }
export interface Census {
  count: number; totalMcap: number; totalVol: number;
  top1Mcap: number; top5Mcap: number; top10Mcap: number; top50Mcap: number;
  tailMcap: number; top10Vol: number; tailVol: number; gini: number;
  breadth: number; greenCount: number; changeCount: number;
  medianChange24h: number | null; meanChange24h: number | null; medianTurnover: number | null;
  zombieCount: number; zombieShare: number; zombies: Token[]; tiers: Tier[];
  loudest: Token[]; quietest: Token[]; leaders: Token[]; universe: Token[];
}
export declare const EXCLUDED_IDS: Set<string>;
export declare function cleanUniverse(rows: unknown[]): Token[];
export declare function share(part: number, total: number): number;
export declare function median(xs: number[]): number | null;
export declare function gini(values: number[]): number;
export declare function census(rows: unknown[]): Census;
export declare function verdict(c: Census): string;
export declare function shareThread(c: Census, dateStr: string): string;
