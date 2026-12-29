'use strict';
const assert = require('assert');
const { parse, parseMany, canonicalize, chargeableWeight, volumetricWeight, landedCost } = require('./index');

// ---- link parsing ----
assert.deepStrictEqual(
  parse('https://detail.1688.com/offer/678901234567.html?spm=a360q.8274423.0.0'),
  { platform: '1688', id: '678901234567', kind: 'offer', canonicalUrl: 'https://detail.1688.com/offer/678901234567.html' }
);
assert.strictEqual(parse('https://m.1688.com/offer/678901234567.html').platform, '1688');
assert.strictEqual(parse('https://item.taobao.com/item.htm?id=654321098765&spm=a2170.8051557.n42.1').id, '654321098765');
assert.strictEqual(parse('https://detail.tmall.com/item.htm?id=600000000001').platform, 'tmall');
assert.strictEqual(parse('https://item.jd.com/100012043978.html').platform, 'jd');
assert.strictEqual(parse('https://item.m.jd.com/product/100012043978.html').id, '100012043978');
assert.strictEqual(parse('https://mobile.yangkeduo.com/goods.html?goods_id=3456789012').platform, 'pinduoduo');
// Link embedded in pasted text with a title prefix (WeChat / Taobao share format)
const embedded = parse('[taobao] limited-time offer https://item.taobao.com/item.htm?id=998877665544 click to open');
assert.strictEqual(embedded && embedded.id, '998877665544');
// Unsupported / empty
assert.strictEqual(parse('https://www.google.com/'), null);
assert.strictEqual(parse('https://m.tb.cn/h.xyz'), null, 'short links need a redirect resolver, not supported');
assert.strictEqual(parse(''), null);
assert.strictEqual(parse(null), null);
assert.strictEqual(canonicalize('see this https://detail.1688.com/offer/123.html?from=share'), 'https://detail.1688.com/offer/123.html');

const many = parseMany('order1 https://detail.1688.com/offer/1.html order2 https://item.taobao.com/item.htm?id=2 order1-dup https://detail.1688.com/offer/1.html');
assert.strictEqual(many.length, 2, 'dedupes repeated links');
assert.deepStrictEqual(many.map((x) => x.platform), ['1688', 'taobao']);

// ---- weights ----
assert.strictEqual(volumetricWeight({ l: 40, w: 30, h: 20 }), 4.8);        // 24000 cm3 / 5000
assert.strictEqual(chargeableWeight(1.2, { l: 40, w: 30, h: 20 }), 5);      // volumetric 4.8 wins, rounded up to 0.5 step
assert.strictEqual(chargeableWeight(6.3), 6.5);                             // no dims, actual weight rounded up
assert.strictEqual(chargeableWeight(0.4), 0.5);                             // minimum step

// ---- landed cost ----
const q = landedCost({ goodsCNY: 320, domesticShipCNY: 12, actualKg: 1.2, cm: { l: 40, w: 30, h: 20 }, ratePerKgUSD: 8, usdCny: 7.1, servicePct: 8, serviceMinCNY: 70, dutyPct: 0, platformPct: 20 });
// CNY: goods 320 + domestic 12 + service max(25.6,70)=70 = 402 ; platform 20% = 80.4 ; subtotal 482.4
assert.strictEqual(q.cny.serviceFee, 70);
assert.strictEqual(q.cny.platformFee, 80.4);
assert.strictEqual(q.cny.subtotal, 482.4);
// USD: 482.4/7.1 = 67.94 ; freight 5kg*8 = 40 ; duty 0 ; total 107.94
assert.strictEqual(q.usd.freight, 40);
assert.strictEqual(q.usd.total, 107.94);

// No platform fee, duty applied
const q2 = landedCost({ goodsCNY: 1000, actualKg: 2, ratePerKgUSD: 6, usdCny: 7.1, servicePct: 8, serviceMinCNY: 70, dutyPct: 10, platformPct: 0 });
// service = max(80,70)=80 ; subtotal CNY 1080 -> 152.11 ; freight 12 ; duty 1000/7.1*0.1=14.08 ; total 178.20
assert.strictEqual(q2.usd.total, 178.2);

console.log('All tests passed.');
