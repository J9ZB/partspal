/* Reads public prices from Bahrain shops and writes ../data.js, the parts list the website uses.
   Runs by itself on GitHub every three hours (.github/workflows/prices.yml). To run it by hand: node update/refresh.mjs
   A part is only listed when its size, power and socket are known, so the fit checks never guess.
   If a shop cannot be read, its last prices are kept with their original date: two days for most shops, three weeks for
   Gamers Point, because the website checks every Gamers Point price it shows again in the visitor's browser. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CPU, GPU, CHIP, COOLER, GPULEN, CASE, NO_OLD } from './specs.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '..', 'data.js'), SAVED = path.join(HERE, 'shops.json');
const NOW = new Date(), KEEP = { co: 48, cz: 48, gp: 24 * 21, gg: 48 }, only = process.argv.includes('--offline');
const SLOTS = ['cpu', 'board', 'ram', 'gpu', 'ssd', 'cooler', 'psu', 'case'];
const SHOPS = { co: { name: 'Computia', url: 'https://computia.me', note: 'Delivery in Bahrain is BHD 2.' }, gp: { name: 'Gamers Point', url: 'https://gamerspoint.bh' }, cz: { name: 'Cazasouq', url: 'https://www.cazasouq.com' }, gg: { name: 'GCC Gamers', url: 'https://gccgamers.com', abroad: 1, note: 'Ships from Dubai in 3 to 7 working days. This includes 10% import VAT. Customs may charge more.' } };
const VAT = 1.1; // GCC Gamers ships from Dubai, and its shipping policy says the customer pays Bahrain's import VAT.
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'PartsPal price checker' }, signal: AbortSignal.timeout(40000) });
      // A busy shop says how long to wait. Wait that long, once, then leave it for the next run.
      if (r.status === 429 && i < 1) { await wait(Math.min(90, +r.headers.get('retry-after') || 60) * 1000 + 5000); continue; }
      if (!r.ok) throw new Error(r.status + ' ' + url); return await r.text();
    } catch (e) { if (i > 1 || /^(403|404|429)/.test(e.message)) throw e; await wait(3000 * (i + 1)); }
  }
}
function plain(h) {
  return String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
}

/* ---------- Reading the shops. Each returns [{k, t, body, price, url, h}] for parts in stock. ---------- */
async function computia() {
  const out = [], cats = { cpu: 75, board: 21, ram: 50, ssd: 22, gpu: 33, psu: 32, case: 80, cooler: 53 };
  for (const k of SLOTS) for (let p = 1; ; p++) {
    const L = JSON.parse(await get(`${SHOPS.co.url}/wp-json/wc/store/v1/products?category=${cats[k]}&per_page=100&page=${p}&stock_status=instock`));
    for (const x of L) if (x.is_in_stock && x.prices.currency_code === 'BHD') out.push({ k, t: plain(x.name), body: plain(x.short_description + ' ' + x.description), price: x.prices.price / 10 ** x.prices.currency_minor_unit, url: x.permalink, h: 1, v: x.id });
    await wait(1000); if (L.length < 100) break;
  }
  return out;
}
async function gamersPoint() {
  const out = [], seen = new Set(), cols = { cpu: ['processor-cpu', 'amd-ryzen-cpu'], board: ['gp-motherboards'], ram: ['pc-rams', 'ddr5-desktop-laptop-ram'], ssd: ['m-2-nvme-ssd', 'storage-for-pc'], gpu: ['gpu-graphic-cards', 'graphics-cards', 'nvidia-geforce-graphics-cards'], psu: ['psu'], case: ['gpc-case'], cooler: ['gp-cpu-air-coolers', 'gp-cpu-liquid-coolers'] };
  for (const k of SLOTS) for (const c of cols[k]) {
    const L = JSON.parse(await get(`${SHOPS.gp.url}/collections/${c}/products.json?limit=250`)).products;
    for (const x of L) if (!seen.has(x.id)) {
      seen.add(x.id);
      for (const v of x.variants) if (v.available) out.push({ k, t: plain(x.title) + (x.variants.length > 1 ? ' @' + plain(v.title) : ''), body: plain(x.body_html), price: +v.price, url: `${SHOPS.gp.url}/products/${x.handle}`, h: x.handle, v: v.id });
    }
    await wait(3000);
  }
  return out;
}
/* GCC Gamers shows name, stock and price in BHD on each category page. */
async function gccGamers() {
  const out = [], seen = new Set(), cats = { cpu: 'processors', board: 'motherboards', ram: 'ram', ssd: 'internal-ssds', gpu: 'graphics-cards', psu: 'power-supplies', case: 'cases', cooler: 'liquid-coolers' };
  for (const k of SLOTS) for (let p = 1; p < 20; p++) {
    const html = await get(`${SHOPS.gg.url}/bh/category/${cats[k]}?page=${p}`), L = ggList(html), fresh = L.filter(x => !seen.has(x.url));
    for (const x of fresh) { seen.add(x.url); if (x.stock) out.push({ k: k === 'cooler' ? k : null, t: x.t, body: '', price: x.price, url: x.url }); }
    await wait(1000); if (!fresh.length || p * 40 >= (+(/"numberOfItems":(\d+)/.exec(html) || [])[1] || 0)) break;
  }
  return out;
}
export function ggList(html) {
  return html.split('<h3 ').slice(1).map(s => {
    const a = /href="(\/bh\/product\/[^"]+)">([^<]+)<\/a><\/h3>/.exec(s), p = /class="tabular-nums"[^>]*>([\d,.]+)<\/span><span[^>]*>\.د\.ب/.exec(s.slice(0, 2500));
    return a && p && { t: plain(a[2]).replace(/\s*\|[^|]*$/, '').replace(/\s+[-–]\s+(?=[A-Z0-9/.-]*\d)[A-Z0-9][A-Z0-9/.-]{5,}$/, '').replace(/\((?!\d+\s*x\s*\d)[^()]*\)/g, ' '), url: SHOPS.gg.url + a[1], price: +p[1].replace(/,/g, ''), stock: />In Stock</.test(s.slice(0, 2500)) };
  }).filter(Boolean);
}
/* Cazasouq publishes each product's price in the page itself. The page list comes from its sitemap, and only names that look like parts are opened. */
const CZ_IN = /ryzen-\d|core-i\d|core-ultra|motherboard|\b[abhxz]\d{3}[a-z]?\b|ddr[45]|\brtx|\brx-?\d|graphics|psu|power-supply|\d{3,4}w\b|case|tower|nvme|m-2|ssd|cooler/;
const CZ_OUT = /laptop|sodimm|mouse|headset|keyboard|keycap|mousepad|monitor|chair|case-fan|fan-kit|custom-pc|gaming-pc|pc-build|prebuilt|light|panel|phone|switch|controller|thermal-paste|bracket|holder|riser|cable|portable|external|ps5|enclosure|charger|power-bank|service|bundle/;
async function cazasouq(prev) {
  const map = (await get(`${SHOPS.cz.url}/sitemaps/products-1.xml`)).match(/<loc>[^<]+/g).map(s => s.slice(5)).filter(u => !u.includes('lang=ar') && u.includes('/product/'));
  const all = [...new Set(map)].filter(u => { const s = u.split('/').pop(); return CZ_IN.test(s) && !CZ_OUT.test(s); });
  // Open every page once a day. In between, only pages that were in stock or are new.
  const old = prev && prev.pages || {}, full = !prev || NOW - new Date(prev.full || 0) > 22 * 3600e3;
  const todo = full ? all : all.filter(u => !(u in old) || old[u]), out = [], pages = { ...old };
  let bad = 0;
  async function worker(i) {
    for (; i < todo.length; i += 3) {
      const u = todo[i];
      try {
        const x = czProduct(await get(u)); pages[u] = x && x.stock ? 1 : 0;
        if (x && x.stock) out.push({ k: null, t: x.name, body: x.desc, price: x.price, url: u });
      } catch (e) { if (++bad > 40) throw new Error('too many errors: ' + e.message); }
      await wait(500);
    }
  }
  await Promise.all([0, 1, 2].map(worker));
  out.pages = pages; out.full = full ? NOW.toISOString() : prev.full; return out;
}
export function czProduct(html) {
  for (const m of html.matchAll(/ld\+json"[^>]*>(.*?)<\/script>/gs)) if (m[1].includes('"Product"')) {
    const d = JSON.parse(m[1]), o = [].concat(d.offers || {})[0];
    return { name: plain(d.name), desc: plain(d.description), price: +o.price, stock: /InStock/.test(o.availability) && o.priceCurrency === 'BHD' };
  }
  return null;
}

/* ---------- Turning a listing into a part with known measurements ---------- */
const NOT = /pre-?owned|\bused\b|refurb|open box|without box|\bbundle\b|combo|mining|server|epyc|xeon|threadripper|laptop|so-?dimm|workstation|quadro|tray of/i;
export function kind(t) {
  if (/cooler|freezer|liquid|\baio\b/i.test(t) && !/case|chassis/i.test(t)) return 'cooler';
  if (/motherboard|\b(A520|B450|B550|X570|A620|B650|B840|B850|X670|X870|H610|B660|B760|H770|Z690|Z790|H810|B860|Z890)[EM]?/i.test(t) && !/case|ram\b/i.test(t)) return 'board';
  if (/\b(rtx|gtx|rx ?\d{4}|arc [ab]\d{3}|radeon rx|geforce)\b/i.test(t) && !/psu|power/i.test(t)) return 'gpu';
  if (/psu|power supply|80 ?(\+|plus)|\b\d{3,4} ?w\b/i.test(t) && !/case/i.test(t)) return 'psu';
  if (/ryzen|core ultra|core i\d|\bi[3579]-\d{4}/i.test(t) && !/pc\b/i.test(t)) return 'cpu';
  if (/nvme|m\.2|\bssd\b/i.test(t)) return 'ssd';
  if (/ddr[45]/i.test(t)) return 'ram';
  if (/case|tower|chassis/i.test(t)) return 'case';
  return null;
}
function cleanTitle(t) {
  return t.replace(/\|.*$/, '').replace(/[؀-ۿ]+/g, ' ').replace(/[™®]/g, '').replace(/[‘’“”"]/g, '').replace(/[–—]/g, '-')
    .replace(/\b(gamers point|games store|bahrain|gcc)\b/gi, '').replace(/[-\s]*\b(gph|gpc)\b\s*$/i, '').replace(/[-,\s(]+$/, '').replace(/\s+/g, ' ').trim();
}
const num = (re, s) => { const m = re.exec(s); return m ? +m[1] : 0; };
const gbOf = s => { const m = /(\d+(?:\.\d+)?)\s*(TB|GB)\b/i.exec(s); return m ? Math.round(m[1] * (/tb/i.test(m[2]) ? 1000 : 1)) : 0; };
const BRANDS = ['ASUS', 'MSI', 'Gigabyte', 'ZOTAC', 'Palit', 'PNY', 'INNO3D', 'PowerColor', 'Sapphire', 'XFX', 'ASRock', 'Manli', 'Colorful', 'Galax', 'Gainward', 'Intel', 'Sparkle', 'Biostar', 'Maxsun', 'NZXT'];

const PARSE = {
  cpu(t) {
    let m, n;
    if ((m = /ryzen\s*([3579])\s*(?:pro\s*)?(?:r\d\s*)?(\d{4}(?:x3d|xt|gt|[xgf])?)\b/i.exec(t))) n = `Ryzen ${m[1]} ${m[2].toUpperCase()}`;
    else if ((m = /ultra\s*([579])\s*(?:processor\s*)?(\d{3}(?:kf|k|f)?)\b\s*(plus)?/i.exec(t))) n = `Core Ultra ${m[1]} ${m[2].toUpperCase()}${m[3] ? ' Plus' : ''}`;
    else if ((m = /\bi([3579])[\s-]*(\d{5}(?:kf|ks|k|f)?)\b/i.exec(t))) n = `Core i${m[1]}-${m[2].toUpperCase()}`;
    const c = CPU[n]; if (!c) return null;
    return { key: n, n: (n[0] === 'R' ? 'AMD ' : 'Intel ') + n, sock: c[0], w: c[1], igpu: !!c[2], ig: c[2] || undefined, game: c[3], work: c[4], no: /3[24]00G/.test(n) ? NO_OLD : undefined };
  },
  board(t, body) {
    const m = /\b(A520|B450|B550|X570|A620|B650|B840|B850|X670|X870|H610|B660|B760|H770|Z690|Z790|H810|B860|Z890)(E)?(M|I)?/i.exec(t); if (!m) return null;
    const chip = m[1].toUpperCase(), c = CHIP[chip]; let ram = c[1], s = t + ' ' + body;
    if (!ram) { const a = /ddr4|\bD4\b/i.test(t), b = /ddr5|\bD5\b/i.test(t); ram = a && !b ? 'DDR4' : b && !a ? 'DDR5' : a && b ? null : /ddr5/i.test(body) && !/ddr4/i.test(body) ? 'DDR5' : /ddr4/i.test(body) && !/ddr5/i.test(body) ? 'DDR4' : null; }
    if (!ram || /e-?atx/i.test(t)) return null;
    const form = /mini[- ]?itx|\bitx\b/i.test(t) || /^i$/i.test(m[3] || '') ? 'Mini-ITX' : /micro[- ]?atx|\bm-?atx\b/i.test(t) || /^m$/i.test(m[3] || '') ? 'Micro-ATX' : /micro[- ]?atx|\bm-?atx\b/i.test(body) ? 'Micro-ATX' : 'ATX';
    const strong = /tuf|strix|aorus|tomahawk|mortar|eagle|steel legend|gaming (x|plus|wifi)|pro rs|elite|livemixer/i.test(t);
    const n = cleanTitle(t).replace(/\b(motherboard|desktop|amd|intel|am4|am5|lga ?1[78]\d\d|socket|atx|micro-?atx|m-?atx|e-?atx|micro atx|gaming motherboard|without.*|supports.*|w\/o.*)\b/gi, ' ').replace(/[()|,]/g, ' ').replace(/\s+-\s+/g, ' ').replace(new RegExp('(' + chip + '\\w*.*?)\\s' + chip + '\\b', 'i'), '$1').replace(/\bDDR[45]\b|\bD[45]\b/g, ' ').replace(/\bWI-?FI\b/g, 'WiFi').replace(/\s+/g, ' ').trim() + (chip[0] === 'H' || chip[0] === 'B' || chip[0] === 'Z' ? c[1] ? '' : ' ' + ram : '');
    return { n, sock: c[0], ram, form, chip, tier: Math.min(3, c[2] + (c[2] === 2 && strong ? 1 : 0)), wifi: /wi-?fi|(?<!battle-)\bax\b/i.test(t) || undefined };
  },
  ram(t) {
    const type = /ddr5/i.test(t) ? 'DDR5' : /ddr4/i.test(t) ? 'DDR4' : null; if (!type || /\becc\b(?<!non-ecc)/i.test(t.replace(/non-?ecc/i, ''))) return null;
    let s = t.replace(/×|\*/g, 'x'), gb, sticks = 1, m;
    if ((m = /(\d)\s*x\s*(\d+)\s*gb/i.exec(s))) { sticks = +m[1]; gb = sticks * m[2]; } else if ((m = /(\d+)\s*gb\s*x\s*(\d)/i.exec(s))) { sticks = +m[2]; gb = sticks * m[1]; } else gb = gbOf(s);
    if (![8, 16, 32, 64, 96].includes(gb) || sticks > 2) return null;
    const speeds = [...s.matchAll(/\b(\d{4})\s*(?:mhz|mt\/s|mt)?/gi)].map(x => +x[1]).filter(x => type === 'DDR5' ? x >= 4800 && x <= 8400 : x >= 2400 && x <= 4400), mhz = speeds.length ? Math.min(...speeds) : 0;
    const brand = cleanTitle(s).replace(/\d\s*x\s*\d+\s*gb|\d+\s*gb\s*x\s*\d/gi, ' ').replace(/\b(desktop|memory|ram|kit|module|non-ecc|dimm|udimm|dram|single|series|high-performance|\d+\s*gb|ddr[45]|\d{4}\s*(mhz|mt\/s|mt)?|cl\d+|c\d\d|\(.*?\)|\d\s*x\s*\d*|dual|channel|for|pc|only)\b/gi, ' ').replace(/[()[\]\/,+]|\s-\s/g, ' ').replace(/\s+/g, ' ').replace(/[-\s]+$/, '').trim().split(' ').slice(0, 5).join(' ');
    return { n: `${brand} ${gb}GB (${sticks}x${gb / sticks}GB) ${type}${mhz ? '-' + mhz : ''}`, type, gb, sticks, mhz };
  },
  gpu(t, body) {
    const s = t.replace(/\s+/g, ' '); let chip, m, v = num(/\b(4|6|8|10|12|16|20|24|32)\s*gb?\b/i, s.replace(/\d+\s*gbps/gi, ''));
    if (/pro r\d{4}|blower|ai pro/i.test(s)) return null;
    if ((m = /\b(rtx|gtx)\s*(\d{4})\s*(ti\s*super|ti|super)?/i.exec(s))) chip = `${m[1].toUpperCase()} ${m[2]}${m[3] ? ' ' + m[3].replace(/ti/i, 'Ti').replace(/super/i, 'Super').replace(/\s+/g, ' ') : ''}`;
    else if ((m = /\brx\s*-?(\d{4})\s*(xtx|xt|gre)?/i.exec(s))) chip = `RX ${m[1]}${m[2] ? ' ' + m[2].toUpperCase() : ''}`;
    else if ((m = /\barc\s*([ab]\d{3})/i.exec(s))) chip = 'Arc ' + m[1].toUpperCase(); else return null;
    const c = GPU[chip] || GPU[`${chip} ${v}GB`]; if (!c) return null;
    const label = GPU[chip] ? chip : `${chip} ${v}GB`;
    const known = GPULEN.find(g => g[0].test(s.toLowerCase()));
    const d = known ? [known[1]] : [...body.matchAll(/(\d{3}(?:\.\d+)?)\s*(?:mm)?\s*(?:\([^)]*\))?\s*(?:x|×|\*)\s*\d{2,3}(?:\.\d+)?/gi)].map(x => +x[1]).concat([...body.matchAll(/(?:length|long)[^0-9]{0,20}(\d{3}(?:\.\d+)?)\s*mm/gi)].map(x => +x[1])).filter(x => x >= 140 && x <= 380);
    const brand = BRANDS.find(b => new RegExp('\\b' + b + '\\b', 'i').test(s)) || cleanTitle(s).split(' ')[0];
    const line = (s.match(/twin edge|twin x2|windforce|eagle|gaming oc|aero|ventus 2x|ventus 3x|shadow 2x|shadow 3x|gaming x slim|gaming trio|dual|prime|tuf|strix|proart|reaper|hellhound|red devil|pulse|pure|nitro|swift|quicksilver|mercury|amp|trinity|solid|nebula v2|nebula|duo|jetstream|gamingpro|infinity 2|infinity 3|challenger|steel legend|verto|x3|ichill|battle ax duo|dual fan/i) || [''])[0];
    const ln = line.replace(/\b\w/g, a => a.toUpperCase()).replace(/Oc\b/, 'OC').replace(/^Tuf/, 'TUF'), white = /white|\bice\b/i.test(t);
    return { n: `${brand} ${chip} ${ln}${/\boc\b/i.test(t) && !/OC/.test(ln) ? ' OC' : ''}${white ? ' White' : ''} ${v || ''}${v ? 'GB' : ''}`.replace(/\s+/g, ' ').trim(), chip: label, w: c[0], psu: c[1], len: d.length ? Math.max(...d) : 0, game: c[2], work: c[3] };
  },
  ssd(t, body) {
    if (/external|portable|flash drive|hdd|\bWD\d\dE|5400|\bWD red (?!s)|hard (disk|drive)|rpm|enclosure|heatsink only|usb|adapter|\bps5\b/i.test(t)) return null;
    const nv = /nvme|m\.2|pcie|gen ?[345]/i.test(t) || /nvme/i.test(body), sata = /sata|2\.5/i.test(t); if (!nv && !sata) return null;
    const gb = gbOf(t); if (gb < 240 || gb > 8100) return null;
    const n = cleanTitle(t).replace(/@.*$/, '').replace(/\b(m\.2|nvme|pcie|gen ?\d(\.0)?(x4)?|[345]\.0|2280|internal|ssd|solid state drive|high-speed|x4|sata( iii)?|2\.5(-| )?inch|\d+(\.\d+)?\s*(tb|gb)|\d+\s*mb\/s|desktop|laptop|for|up to)\b/gi, ' ').replace(/[(),|]|\s-\s|\s-$/g, ' ').replace(/\s+/g, ' ').replace(/[-\s]+$/, '').trim().split(' ').slice(0, 5).join(' ');
    return { n: `${n} ${gb >= 1000 ? gb / 1000 + 'TB' : gb + 'GB'} ${sata && !/nvme/i.test(t) ? 'SATA' : 'NVMe'}`, gb, sata: sata && !/nvme/i.test(t) || undefined };
  },
  psu(t) {
    if (/sfx|tfx|flex|cable|ups\b/i.test(t)) return null;
    const v = t.includes('@') ? t.split('@')[1] : '', W = s => [...s.matchAll(/(?<![\d.])(\d{3,4})\s*w(?:atts?)?\b/gi)].map(x => +x[1]).filter(x => x >= 300 && x <= 1650);
    let w = W(v); if (!w.length) w = [...new Set(W(t.split('@')[0]))]; if (w.length !== 1) return null;
    const g = (/titanium|platinum|gold|silver|bronze/i.exec(v + ' ' + t) || [/white|standard/i.test(t) && /80/.test(t) ? 'White' : 'None'])[0], grade = g[0].toUpperCase() + g.slice(1).toLowerCase();
    const n = cleanTitle(t.split('@')[0]).replace(/\b(power supply|psu|\(psu\)|unit|80 ?(\+|plus)?(?=\s)|non-?modular|fully?[- ]modular|semi-?modular|modular|atx\d*v?|\d\.\d\d?|pcie|5\.\d|titanium|platinum|gold|silver|bronze|230v|eu|series|certified|gaming|black|\d{3,4}\s*w(\/\d{3,4}\s*w)*|pc case|for|ready)\b/gi, ' ').replace(/[()|,+]|\s[-—\/]\s|\s-$/g, ' ').replace(/\s+/g, ' ').replace(/[-\s\/]+$/, '').trim().split(' ').slice(0, 5).join(' ');
    const m = n.replace(/\b80\b/g, '').replace(grade === 'White' ? /\bwhite\b/i : /$^/, '').replace(/\s+/g, ' ').replace(/[-\s]+$/, '').trim();
    return { n: `${m} ${w[0]}W${grade === 'None' ? '' : ' 80+ ' + grade}`, w: w[0], grade };
  },
  case(t, body) {
    if (/fan pack|fans? only|panel kit|bag|stand\b|psu case|hard case/i.test(t)) return null;
    const fixed = CASE.find(c => c[0].test(t.toLowerCase()));
    const s = body, G = [...s.matchAll(/(?:gpu|graphics? cards?|vga)(?:(?!cooler|psu|power|height|radiator)[^0-9]){0,45}(\d{3}(?:\.\d)?)\s*mm/gi)].map(x => +x[1]).filter(x => x >= 200 && x <= 520);
    const K = [...s.matchAll(/(?:cpu (?:air )?cooler|cooler height|cpu height|cpu cooler height|air cooler)(?:(?!gpu|graphic|vga|psu|radiator)[^0-9]){0,40}(\d{2,3}(?:\.\d)?)\s*mm/gi)].map(x => +x[1]).filter(x => x >= 60 && x <= 210);
    if (!fixed && (!G.length || !K.length)) return null;
    const forms = []; if (/mini-?itx|\bitx\b/i.test(s)) forms.push('Mini-ITX'); if (/micro[- ]?atx|\bm-?atx\b|matx/i.test(s)) forms.unshift('Micro-ATX');
    if (/(^|[\s,\/(:])atx\b(?! ?(psu|power|12v))/i.test((s.match(/(motherboard|mainboard|supports?)[^.]{0,160}/gi) || []).join(' ').replace(/\batx ?ps2/gi, '').replace(/(micro|mini|m|e)[- ]?atx/gi, '')) && !/micro[- ]?atx|\bm-?atx\b|itx/i.test(t)) forms.unshift('ATX');
    if (/mini-?itx/i.test(t)) forms.splice(0, 9, 'Mini-ITX');
    if (!forms.length && !fixed) return null;
    const rad = [360, 280, 240].find(r => new RegExp('(radiator|aio|liquid|water)[^.]{0,120}' + r + '\\s*mm|' + r + '\\s*mm[^.]{0,40}(radiator|aio)', 'i').test(s)) || 0;
    const n = cleanTitle(t).replace(/@/, '').replace(/\b(pc|gaming|computer|case|mid[- ]?tower|full[- ]?tower|mini[- ]?tower|micro[- ]?tower|chassis|tempered glass|e-?atx|micro-?atx|m-?atx|matx|atx|desktop|with|and|\d\s*(x|\*)?\s*\d*(mm)?\s*(a?rgb)?\s*fans?|glass|panel|side|argb|rgb|led|fans?|pre-?installed|black)\b/gi, ' ').replace(/[()|,&+]|\s[-\/]\s|\s-$/g, ' ').replace(/\s+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '').trim().split(' ').slice(0, 6).join(' ');
    if (fixed) return { n, ...fixed[1] };
    return { n, gpuMax: Math.min(...G), coolMax: Math.min(...K), forms, rad };
  },
  cooler(t, body) {
    if (/lga ?4677|str5|\bsp[356]\b|thermal paste|bracket|fan pack|case fan|kit only|\bssd\b|ram cooler/i.test(t)) return null;
    const s = t + ' ' + body, low = t.toLowerCase(), k = COOLER.find(c => c[0].test(low)), n0 = cleanTitle(t).replace(/@/, '').replace(/\b(cpu|air|cooler|cooling|liquid|aio|water|tower|single|dual|processor|for|and|with|\d+\s*heat ?pipes?|black|argb|a-rgb|rgb|non-rgb|fan|all-in-one|intel|amd|edition)\b/gi, ' ').replace(/[()|,&]|\s-\s|\s-$/g, ' ').replace(/\s+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '').trim().split(' ').slice(0, 6).join(' ');
    const liquid = /liquid|aio|water|radiator/i.test(t);
    if (liquid) {
      const r = num(/\b(240|280|360|420)\b/, t) || num(/\b(?:[A-Za-z]+-?)(240|360)\b/, t); if (![240, 280, 360].includes(r)) return null;
      return { n: n0 + (n0.includes(r) ? '' : ' ' + r) + ' (liquid)', h: 0, rad: r, max: r === 360 ? 300 : 250 };
    }
    if (k) return { n: n0, ...k[1] };
    const h = [...body.matchAll(/(?:height)[^0-9]{0,30}(\d{2,3}(?:\.\d)?)\s*mm|(\d{2,3}(?:\.\d)?)\s*mm\s*(?:cooler |overall |installation |tall)?height|[x×]\s*(\d{3}(?:\.\d)?)\s*mm/gi)].map(x => +(x[1] || x[2] || x[3])).filter(x => x >= 40 && x <= 175);
    if (!h.length || !/AM[45]/i.test(body) || !/1700/.test(body)) return null;
    return { n: n0, h: Math.max(...h), max: /dual[- ]tower|twin tower/i.test(s) ? 220 : 140 };
  }
};
const NOISE = /^(the|for|with|and|in|edition|new|genuine|original|series|gaming|rev|v|1|0|led|rgb|argb|oc|ddr[45]|d[45]|black|gddr\dx?)$/;
function keyOf(k, p) {
  if (p.key) return p.key;
  const tok = [...new Set(p.n.toLowerCase().replace(/wi-?fi\s*(\d?e?)/g, 'wifi').replace(/[^a-z0-9.]+/g, ' ').split(' ').filter(x => x && !NOISE.test(x)))].sort().join(' ');
  return tok + (k === 'board' ? ' ' + p.ram : k === 'gpu' ? ' ' + p.chip.toLowerCase() : k === 'psu' ? ' ' + p.w : '');
}
function hash(s) { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); }

/* Keep only what we need from a listing: the part it describes, the price and the link. */
export function digest(x) {
  if (!(x.price > 3) || NOT.test(x.t)) return null;
  const t = x.t.replace(/[™®]/g, ''), k = x.k && x.k !== 'ram' ? x.k : kind(t); if (!k) return null;
  const o = { k, t: t.slice(0, 120), price: x.price, url: x.url, h: x.h, v: x.v };
  try { o.d = PARSE[k](t, x.body || ''); if (k === 'case' && !o.d) o.q = PARSE.case(t, 'GPU 300 mm. CPU cooler 160 mm. Supports ATX'); } catch { }
  return o;
}
// An order from Dubai has its own delivery and a longer wait, so it has to be at least BHD 4 cheaper to be picked first.
const real = o => o.p + (SHOPS[o.s].abroad ? 4 : 0);
export function build(shops) {
  const P = {}, lack = {}; SLOTS.forEach(k => P[k] = new Map());
  for (const pass of [0, 1]) for (const s of Object.keys(shops)) for (const x of shops[s].items) {
    const k = x.k; let p = x.d ? { ...x.d } : null;
    const offer = { s, p: Math.round(x.price * (SHOPS[s].abroad ? VAT : 1) * 100) / 100, u: x.url.replace(SHOPS[s].url, ''), h: x.h ? 1 : undefined, v: x.v };
    if (k === 'case' && !p && pass === 1) { // a shop that gives no sizes can still offer a case we already know
      const q = x.q; if (!q) continue; const e = P.case.get(keyOf(k, q)); if (e) addOffer(e, offer); else lack[k] = (lack[k] || 0) + 1; continue;
    }
    if (!p || !p.n) continue;
    const key = keyOf(k, p), e = P[k].get(key);
    if (pass === 0) {
      if (k === 'gpu' && !p.len) continue;
      if (e) { addOffer(e, offer); if (k === 'gpu') e.len = Math.max(e.len, p.len); if (k === 'case') { e.gpuMax = Math.min(e.gpuMax, p.gpuMax); e.coolMax = Math.min(e.coolMax, p.coolMax); } }
      else { delete p.key; P[k].set(key, { id: hash(k + key), ...p, offers: [offer] }); }
    } else if (k === 'gpu' && !p.len) { if (e) addOffer(e, offer); else lack.gpu = (lack.gpu || 0) + 1; }
  }
  const out = {};
  SLOTS.forEach(k => out[k] = [...P[k].values()].map(p => { p.offers.sort((a, b) => real(a) - real(b)); p.bhd = p.offers[0].p; return p; }).sort((a, b) => a.bhd - b.bhd));
  // A price far under the others for the same size is often an old listing, so the site tells people to ask first.
  for (const k of ['ssd', 'ram']) for (const p of out[k]) {
    const same = out[k].filter(q => q.gb === p.gb && q.type === p.type && !q.sata === !p.sata).map(q => q.bhd).sort((a, b) => a - b);
    if (same.length > 3 && p.bhd < same[same.length >> 1] * .55) p.odd = same[same.length >> 1];
  }
  out.lack = lack; return out;
}
function addOffer(e, o) { const i = e.offers.findIndex(x => x.s === o.s); if (i < 0) e.offers.push(o); else if (o.p < e.offers[i].p) e.offers[i] = o; }

async function main() {
  let saved = {}; try { saved = JSON.parse(fs.readFileSync(SAVED, 'utf8')); } catch { }
  const one = (process.argv.find(a => a.startsWith('--shop=')) || '').slice(7);
  if (!only) for (const [s, f] of [['co', computia], ['gp', gamersPoint], ['cz', cazasouq], ['gg', gccGamers]]) {
    if (one && one !== s) continue;
    try {
      const items = await f(saved[s]), was = saved[s] ? saved[s].items.length : 0;
      if (items.length < Math.max(20, was * .5)) throw new Error('only ' + items.length + ' listings, expected about ' + was);
      saved[s] = { at: NOW.toISOString(), items: items.map(digest).filter(Boolean), pages: items.pages, full: items.full };
      console.log(SHOPS[s].name, items.length, 'in stock');
    } catch (e) { console.log(SHOPS[s].name, 'could not be read:', e.message); if (saved[s]) saved[s].failed = e.message; }
  }
  for (const s of Object.keys(saved)) if (NOW - new Date(saved[s].at) > KEEP[s] * 3600e3) { console.log('dropping old prices from', s); saved[s].items = []; }
  const D = build(saved), prev = readOld();
  // Remember the last different price, so the site can say when something got cheaper.
  SLOTS.forEach(k => D[k].forEach(p => { const o = prev[k + p.id]; if (!o) return; if (o.bhd !== p.bhd) p.was = [o.bhd, NOW.toISOString().slice(0, 10)]; else if (o.was && NOW - new Date(o.was[1]) < 30 * 864e5) p.was = o.was; }));
  const n = SLOTS.map(k => k + ' ' + D[k].length).join(', '); console.log(n, '| no sizes given:', JSON.stringify(D.lack)); delete D.lack;
  if (SLOTS.some(k => D[k].length < 3)) throw new Error('too few parts, keeping the old list');
  const shops = {}; for (const s of Object.keys(SHOPS)) shops[s] = { ...SHOPS[s], at: saved[s] ? saved[s].at : null, n: saved[s] ? saved[s].items.length : 0 };
  fs.writeFileSync(SAVED, JSON.stringify(saved));
  fs.writeFileSync(OUT, '/* Written by update/refresh.mjs. Do not edit by hand. */\n(function (root) {\n  var D = ' + JSON.stringify({ updated: NOW.toISOString(), shops, ...D }).replace(/\},\{"id"/g, '},\n{"id"') + ';\n  root.PP_DATA = D;\n  if (typeof module !== \'undefined\') module.exports = D;\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
}
function readOld() {
  const m = {}; try { const s = fs.readFileSync(OUT, 'utf8'), D = JSON.parse(s.slice(s.indexOf('var D = ') + 8, s.indexOf(';\n  root.PP_DATA'))); SLOTS.forEach(k => D[k].forEach(p => m[k + p.id] = p)); } catch { } return m;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
