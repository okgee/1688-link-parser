# link1688-parser

Parse **1688 / Taobao / Tmall / JD / Pinduoduo / Xianyu** product links into clean IDs and canonical URLs, plus volumetric-weight and landed-cost helpers for China sourcing. Zero dependencies, Node >= 14, browser-safe.

Built for sourcing agents, dropshipping tools and anyone who receives a wall of pasted Chinese marketplace links in chat.

**Try it in your browser (free, no sign-up):** [www.aipayminder.com/guide/tool.html](https://www.aipayminder.com/guide/tool.html) — paste a batch of links, get canonical URLs and a landed-cost estimate.

## Install

```bash
npm install link1688-parser
```

Or straight from GitHub:

```bash
npm install github:okgee/1688-link-parser
```

## Usage

```js
const { parse, parseMany, canonicalize, chargeableWeight, landedCost } = require('link1688-parser');

// Messy link with tracking params, clean identity
parse('https://detail.1688.com/offer/678901234567.html?spm=a360q.8274423.0.0');
// { platform: '1688', id: '678901234567', kind: 'offer', canonicalUrl: 'https://detail.1688.com/offer/678901234567.html' }

// WeChat / Taobao share text with a title prefix, still works
parse('[taobao] limited-time https://item.taobao.com/item.htm?id=998877665544 click to open').id;
// '998877665544'

// Pull every product link out of a chat export, deduped
parseMany('order1 https://detail.1688.com/offer/1.html order2 https://item.taobao.com/item.htm?id=2');
// [ {platform:'1688', id:'1', ...}, {platform:'taobao', id:'2', ...} ]

canonicalize('https://item.jd.com/100012043978.html#crumb');
// 'https://item.jd.com/100012043978.html'

// Chargeable weight: max(actual, volumetric), rounded up to the carrier's 0.5 kg step
chargeableWeight(1.2, { l: 40, w: 30, h: 20 }); // 5  (volumetric 4.8 kg wins)

// Itemised landed cost quote in USD
landedCost({
  goodsCNY: 320, domesticShipCNY: 12,          // marketplace price + seller->warehouse freight
  actualKg: 1.2, cm: { l: 40, w: 30, h: 20 },  // packed weight / dims
  ratePerKgUSD: 8, usdCny: 7.1,                // freight line + FX
  servicePct: 8, serviceMinCNY: 70,            // agent fee
  dutyPct: 0, platformPct: 20                  // destination duty, marketplace commission
});
// { chargeableKg: 5, cny: {...}, usd: { goods, domesticShip, serviceFee, platformFee, freight, duty, total } }
```

## Supported URL shapes

| Platform | Example | Extracts |
|---|---|---|
| 1688 | `detail.1688.com/offer/{id}.html`, `m.1688.com/offer/{id}.html` | offer id |
| Taobao | `item.taobao.com/item.htm?id={id}` | item id |
| Tmall | `detail.tmall.com/item.htm?id={id}` | item id |
| JD | `item.jd.com/{id}.html`, `item.m.jd.com/product/{id}.html` | sku id |
| Pinduoduo | `mobile.yangkeduo.com/goods.html?goods_id={id}` | goods id |
| Xianyu | `2.taobao.com/item.htm?id={id}`, `goofish.com/item?id={id}` | item id |

Short links (`m.tb.cn`, `s.click.taobao.com`, `u.jd.com`) need an HTTP redirect to resolve and are intentionally **not** handled. Resolve them first, then pass the final URL.

## API

See `index.d.ts`. All functions are pure and never throw on bad input (`parse` returns `null`).

## Tests

```bash
npm test
```

## Examples

- [`examples/rl-env-ci-fix/`](examples/rl-env-ci-fix/) — a Harbor-style reinforcement-learning environment built on this library: the model is dropped into a repository where `npm test` fails and the GitHub Actions workflow is misconfigured, and must fix both. Includes a deterministic scorer and a golden reference solution.

## Who uses this

Built and maintained by [EastBridge Sourcing](https://www.aipayminder.com/guide/), a Shenzhen-based purchasing agent for 1688 / Taobao / JD. We use this library to turn a client's pasted links into an itemised quote (product price, domestic freight, service fee, int'l freight, duty) in minutes. If you need someone on the ground in China to buy, QC and ship, [get in touch](https://www.aipayminder.com/eastbridge/contact) — or write to `admin@aipayminder.com`.

## License

MIT


## Related: 1688 Listing Decoder

The parser tells you what a link *is*. [The 1688 Listing Decoder](https://www.aipayminder.com/guide/decoder.html) tells you what a **search page** is hiding: 387 real 1688 listings across 17 categories (street lights, conduit, manhole covers, slipform pavers, container anti-mould, squishy kits), each tagged MAIN / BAIT / HIGH MOQ / OFF-SPEC with price, MOQ, seller and offer ID. The ¥3.19 "6m street light" is a galvanised pole. The ¥13 "traffic signal" is a shoulder lamp. 20% of the rows on a 1688 search page are not the product the search named. PDF + CSV, $19.
