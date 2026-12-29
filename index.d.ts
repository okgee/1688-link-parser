export interface ParsedLink { platform: '1688'|'taobao'|'tmall'|'jd'|'pinduoduo'|'xianyu'; id: string; kind: string; canonicalUrl: string; }
export function parse(input: string): ParsedLink | null;
export function parseMany(text: string): ParsedLink[];
export function canonicalize(input: string): string | null;
export function detectPlatform(input: string): { name: string; hosts: string[]; idPattern: RegExp; kind: string; url: URL } | null;
export function volumetricWeight(cm: { l: number; w: number; h: number }, divisor?: number): number | null;
export function chargeableWeight(actualKg: number, cm?: { l: number; w: number; h: number }, divisor?: number, step?: number): number;
export interface LandedCostInput { goodsCNY: number; domesticShipCNY?: number; actualKg: number; cm?: { l: number; w: number; h: number }; ratePerKgUSD: number; usdCny?: number; servicePct?: number; serviceMinCNY?: number; dutyPct?: number; platformPct?: number; }
export function landedCost(o: LandedCostInput): { chargeableKg: number; cny: Record<string, number>; usd: Record<string, number> };
export const PLATFORMS: Record<string, { hosts: string[]; idPattern: RegExp; kind: string }>;
