'use strict';

/**
 * link1688-parser — turn messy Chinese marketplace URLs into clean, usable data.
 * Zero dependencies. Works in Node >= 14 and browsers.
 */

const PLATFORMS = {
  '1688': { hosts: ['1688.com', 'detail.1688.com', 'm.1688.com'], idPattern: /\/offer\/(\d+)\.html/i, kind: 'offer' },
  'taobao': { hosts: ['taobao.com', 'item.taobao.com', 'm.taobao.com', 'world.taobao.com'], idPattern: /id=(\d+)/i, kind: 'item' },
  'tmall': { hosts: ['tmall.com', 'detail.tmall.com', 'chaoshi.detail.tmall.com'], idPattern: /id=(\d+)/i, kind: 'item' },
  'jd': { hosts: ['jd.com', 'item.jd.com', 'item.m.jd.com'], idPattern: \/(\d+)\.html/i, kind: 'sku' },
  'pinduoduo': { hosts: ['yangkeduo.com', 'mobile.yangkeduo.com', 'pinduoduo.com'], idPattern: /goods_id=(\d+)/i, kind: 'goods' },
  'xianyu': { hosts: ['goofish.com', '2.taobao.com'], idPattern: /id=(\d+)/i, kind: 'item' }
};

function detectPlatform(input) {
  let url;
  try { url = new URL(input, 'https://placeholder.local'); } catch { return null; }
  const host = url.hostname.toLowerCase();
  for (const [name, p] of Object.entries(PLATFORMS)) {
    if (p.hosts.some((h) => host === h || host.endsWith('.' + h))) return { name, ...p, url };
  }
  return null;
}

/**
 * Parse a product link.
 * @param {string} input - raw URL or copy-pasted text containing one
 * @returns {{platform:string, id:string, canonicalUrl:string, kind:string}|null}
 */
function parse(input) {
  if (!input || typeof input !== 'string') return null;
  // Accept "free" text around the link (e.g. copied from WeChat with title prefix)
  const m = String(input).match(/https?:\/\/[^\s"'<>]+/i);
  const raw = m ? m[0] : String(input).trim();
  const p = detectPlatform(raw);
  if (!p) return null;
  const idMatch = raw.match(p.idPattern) || (p.url.pathname + p.url.search).match(p.idPattern);
  if (!idMatch) return null;
  const id = idMatch[1];
  const canonical = {
    '1688': `https://detail.1688.com/offer/${id}.html`,
    'taobao': `https://item.taobao.com/item.htm?id=${id}`,
    'tmall': `https://detail.tmall.com/item.htm?id=${id}`,
    'jd': `https://item.jd.com/${id}.html`,
    'pinduoduo': `https://mobile.yangkeduo.com/goods.html?goods_id=${id}`,
    'xianyu': `https://2.taobao.com/item.htm?id=${id}`
  }[p.name];
  return { platform: p.name, id, kind: p.kind, canonicalUrl: canonical };
}

/** Extract all product links found in a block of text (chat exports, spreadsheets). */
function parseMany(text) {
  const out = [];
  const re = /https?:\/\/[^\s"'<>]+/gi;
  let m;
  const seen = new Set();
  while ((m = re.exec(String(text || '')))) {
    const r = parse(m[0]);
    if (r && !seen.has(r.platform + r.id)) { seen.add(r.platform + r.id); out.push(r); }
  }
  return out;
}

/** Remove tracking junk and mobile redirects, keep only what identifies the item. */
function canonicalize(input) {
  const r = parse(input);
  return r ? r.canonicalUrl : null;
}

// ---------- Landed cost helpers ----------

/**
 * Volumetric (dimensional) weight in kg. Couriers use whichever is larger: actual or volumetric.
 * @param {{l:number,w:number,h:number}} cm - package dimensions in cm
 * @param {number} divisor - 5000 for cm³/kg (air express), 6000 for some road/sea lines
 */
function volumetricWeight(cm, divisor = 5000) {
  const v = (Number(cm.l) * Number(cm.w) * Number(cm.h)) / divisor;
  return Number.isFinite(v) && v > 0 ? +v.toFixed(3) : null;
}

/** Chargeable weight = max(actual, volumetric), rounded up to the carrier's step (0.5 kg typical). */
function chargeableWeight(actualKg, cm, divisor = 5000, step = 0.5) {
  const vol = cm ? volumetricWeight(cm, divisor) : 0;
  const w = Math.max(Number(actualKg) || 0, vol || 0);
  return Math.ceil(w / step) * step;
}

/**
 * Landed cost in USD for a China → destination shipment.
 * All inputs are gross numbers; returns an itemised breakdown.
 *
 * @param {object} o
 * @param {number} o.goodsCNY          item price on the marketplace (CNY)
 * @param {number} [o.domesticShipCNY] seller → China warehouse (CNY), 0 if free
 * @param {number} o.actualKg          packed actual weight
 * @param {{l:number,w:number,h:number}} [o.cm] packed dimensions
 * @param {number} o.ratePerKgUSD      freight line price per chargeable kg
 * @param {number} o.usdCny            FX rate, e.g. 7.1
 * @param {number} [o.servicePct=8]    agent service fee % of goods value
 * @param {number} [o.serviceMinCNY=70]
 * @param {number} [o.dutyPct=0]       destination duty % applied to goods value
 * @param {number} [o.platformPct=0]   marketplace commission (e.g. Fiverr 20) baked into the quote
 */
function landedCost(o) {
  const goods = Number(o.goodsCNY) || 0;
  const domestic = Number(o.domesticShipCNY) || 0;
  const fx = Number(o.usdCny) || 7.1;
  const servicePct = Number(o.servicePct) || 8;
  const serviceMin = Number(o.serviceMinCNY) || 70;
  const service = Math.max(goods * servicePct / 100, serviceMin);
  const cw = chargeableWeight(o.actualKg, o.cm);
  const freightUSD = cw * (Number(o.ratePerKgUSD) || 0);
  const dutyUSD = (goods / fx) * ((Number(o.dutyPct) || 0) / 100);
  const platformPct = Number(o.platformPct) || 0;
  const subtotalCNY = goods + domestic + service;
  const platformCNY = subtotalCNY * platformPct / 100;
  const totalUSD = (subtotalCNY + platformCNY) / fx + freightUSD + dutyUSD;
  return {
    chargeableKg: cw,
    cny: { goods, domesticShip: domestic, serviceFee: +service.toFixed(2), platformFee: +platformCNY.toFixed(2), subtotal: +(subtotalCNY + platformCNY).toFixed(2) },
    usd: {
      goods: +(goods / fx).toFixed(2), domesticShip: +(domestic / fx).toFixed(2), serviceFee: +(service / fx).toFixed(2),
      platformFee: +(platformCNY / fx).toFixed(2), freight: +freightUSD.toFixed(2), duty: +dutyUSD.toFixed(2),
      total: +totalUSD.toFixed(2)
    }
  };
}

module.exports = { parse, parseMany, canonicalize, detectPlatform, volumetricWeight, chargeableWeight, landedCost, PLATFORMS };
