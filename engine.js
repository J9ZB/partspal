/* PartsPal engine: compatibility rules + build search. No network, no AI service. */
(function (root) {
  var D = root.PP_DATA || require('./data.js');
  var SLOTS = ['cpu', 'board', 'ram', 'gpu', 'ssd', 'cooler', 'psu', 'case'];
  var NAMES = { cpu: 'Processor', board: 'Motherboard', ram: 'Memory', gpu: 'Graphics card', ssd: 'Storage', cooler: 'CPU cooler', psu: 'Power supply', case: 'Case' };
  var HEADROOM = 1.3, REST = 75;               // watts for board, memory, drives and fans

  var USES = {
    gaming: { label: 'Gaming', needGpu: false, light: true, minRam: 8, k: { gg: .58, cg: .22, cw: .04, ram: .06, ssd: .10 } },
    study: { label: 'Study and coding', needGpu: false, minRam: 8, cap: 450, k: { gg: .02, cg: .03, cw: .50, ram: .28, ssd: .17 } },
    creative: { label: 'Video and design', needGpu: true, minRam: 8, k: { gw: .34, cw: .32, ram: .24, ssd: .10 } }
  };

  function demand(b) { return (b.cpu ? b.cpu.w : 0) + (b.gpu ? b.gpu.w : 0) + REST; }
  function needW(b) { return Math.max(Math.ceil(demand(b) * HEADROOM / 10) * 10, b.gpu ? b.gpu.psu : 0); }
  function total(b) { return Math.round(SLOTS.reduce(function (s, k) { return s + (b[k] ? b[k].bhd : 0); }, 0) * 10) / 10; }

  /* Every rule returns {id, ok, title, text, slots}. */
  function check(b) {
    var r = [];
    function add(id, ok, title, text, slots) { r.push({ id: id, ok: ok, title: title, text: text, slots: slots }); }
    if (b.cpu && b.board) {
      var s = b.cpu.sock === b.board.sock, old = s && (b.cpu.no || []).indexOf(b.board.chip) > -1;
      if (old) add('socket', false, 'Processor fits the motherboard', 'The socket is right, but ' + b.board.chip + ' boards do not officially support this older processor. Pick a B450 board.', ['cpu', 'board']);
      else add('socket', s, 'Processor fits the motherboard', s ? 'Both use the ' + b.cpu.sock + ' socket.'
        : 'The processor needs a ' + b.cpu.sock + ' socket. This motherboard has ' + b.board.sock + '.', ['cpu', 'board']);
    }
    if (b.board && b.ram) {
      var m = b.board.ram === b.ram.type;
      add('ram', m, 'Memory fits the motherboard', m ? 'Both are ' + b.ram.type + '.'
        : 'The motherboard takes ' + b.board.ram + '. This memory is ' + b.ram.type + ' and will not go in.', ['board', 'ram']);
    }
    if (b.board && b.case) {
      var f = b.case.forms.indexOf(b.board.form) > -1;
      add('form', f, 'Motherboard fits the case', f ? 'The case accepts ' + b.board.form + ' boards.'
        : 'The case only accepts ' + b.case.forms.join(' and ') + ' boards. This one is ' + b.board.form + '.', ['board', 'case']);
    }
    if (b.gpu && b.case) {
      var gap = Math.round((b.case.gpuMax - b.gpu.len) * 10) / 10, g = gap >= 0;
      add('gpulen', g, 'Graphics card fits the case', g ? b.gpu.len + ' mm card, ' + b.case.gpuMax + ' mm of space. ' + gap + ' mm to spare.'
        : 'The card is ' + b.gpu.len + ' mm long and the case has ' + b.case.gpuMax + ' mm. It is ' + (-gap) + ' mm too long.', ['gpu', 'case']);
    }
    if (b.cooler && b.case) {
      var c = b.cooler.rad ? b.case.rad >= b.cooler.rad : b.cooler.h <= b.case.coolMax;
      add('coolh', c, 'Cooler fits the case', b.cooler.rad
        ? (c ? 'The case has room for a ' + b.cooler.rad + ' mm radiator.' : 'This case has no confirmed space for a ' + b.cooler.rad + ' mm radiator.')
        : (c ? b.cooler.h + ' mm tall, ' + b.case.coolMax + ' mm of space.' : 'The cooler is ' + b.cooler.h + ' mm tall and the case has ' + b.case.coolMax + ' mm.'), ['cooler', 'case']);
    }
    if (b.cpu) {
      var mount = !b.cooler || !b.cooler.socks || b.cooler.socks.indexOf(b.cpu.sock) > -1, t = !!b.cooler && mount && b.cooler.max >= b.cpu.w;
      add('cooling', t, 'Cooler can handle the processor', !b.cooler ? 'The processor needs a cooler.'
        : !mount ? 'The maker does not confirm the ' + b.cpu.sock + ' socket for this cooler. It lists ' + b.cooler.socks.join(' and ') + '.'
        : t ? 'Processor peaks at ' + b.cpu.w + ' W. We trust this cooler up to ' + b.cooler.max + ' W.'
          : 'Processor peaks at ' + b.cpu.w + ' W. We only trust this cooler up to ' + b.cooler.max + ' W.', ['cpu', 'cooler']);
      var v = !!b.gpu || b.cpu.igpu;
      add('display', v, 'You will get a picture', b.gpu ? 'The graphics card drives your monitor.'
        : v ? 'This processor has graphics built in, so no graphics card is needed.'
          : 'This processor has no built-in graphics. Without a graphics card the screen stays black.', ['cpu', 'gpu']);
    }
    if (b.psu && b.cpu) {
      var n = needW(b), p = b.psu.w >= n;
      add('power', p, 'Enough power', p ? 'About ' + demand(b) + ' W at full load. We ask for ' + n + ' W and you have ' + b.psu.w + ' W.'
        : 'This build needs a ' + n + ' W power supply. This one is ' + b.psu.w + ' W.', ['psu', 'cpu', 'gpu']);
    }
    return r;
  }
  function fails(b) { return check(b).filter(function (x) { return !x.ok; }); }
  function complete(b, use) {
    return SLOTS.every(function (k) { return b[k] || (k === 'gpu' && !USES[use].needGpu); });
  }

  function score(b, use) {
    var k = USES[use].k, g = b.gpu, ig = b.cpu.ig || 5;
    var gg = g ? g.game : ig, gw = g ? g.work : ig;
    if (use === 'study') gg = 22;
    var ram = b.ram.gb / 16 * 100, ssd = Math.pow(b.ssd.gb / 512, .6) * 100 * (b.ssd.sata ? .9 : 1);
    var v = (k.gg || 0) * Math.log(gg) + (k.gw || 0) * Math.log(gw) + (k.cg || 0) * Math.log(b.cpu.game) +
      (k.cw || 0) * Math.log(b.cpu.work) + k.ram * Math.log(ram) + k.ssd * Math.log(ssd);
    if (b.ram.gb < 16) v -= .22;                    // 8 GB works, but only when the budget allows nothing better
    if (b.ram.sticks === 2) v += .012;              // two sticks run faster than one
    if (b.ram.mhz && b.ram.mhz < 3000) v -= .01;
    return v;
  }

  function byPrice(a, b) { return a.bhd - b.bhd; }
  var asc = {}, best4 = {};
  /* Hundreds of parts are on sale, but most are beaten by another part that costs the same or less and is at least as good
     at everything we measure. Those can never be in the best build, so the search skips them. */
  function keepBest(list, up, down, same) {
    var kept = [];
    list.forEach(function (p) {
      if (p.odd) return;                            // price looks like an old listing: shown in the list, never picked for you
      if (!kept.some(function (q) {
        return same.every(function (f) { return String(q[f]) === String(p[f]); }) &&
          up.every(function (f) { return (+q[f] || 0) >= (+p[f] || 0); }) && down.every(function (f) { return (+q[f] || 0) <= (+p[f] || 0); });
      })) kept.push(p);
    });
    return kept;
  }
  /* Rebuild the lists for the shops and options the person picked. */
  var ALL = {}, opt = { shops: null, wifi: false, tb: false };
  SLOTS.forEach(function (k) { ALL[k] = D[k]; });
  function real(x) { return x.p + (D.shops && D.shops[x.s] && D.shops[x.s].abroad ? 4 : 0); } // same rule as update/refresh.mjs
  function use(o) {
    opt = { shops: o && o.shops && o.shops.length ? o.shops : null, wifi: !!(o && o.wifi), tb: !!(o && o.tb) };
    SLOTS.forEach(function (k) {
      asc[k] = ALL[k].map(function (p) {
        // "gone" is set when the page finds out that a shop has just sold out
        var of = p.offers.filter(function (x) { return !x.gone && (!opt.shops || opt.shops.indexOf(x.s) > -1); }).sort(function (x, y) { return real(x) - real(y); });
        return of.length === p.offers.length && of[0] === p.offers[0] && of[0].p === p.bhd ? p : of.length ? Object.assign({}, p, { offers: of, bhd: of[0].p }) : null;
      }).filter(Boolean).sort(byPrice);
    });
    var boards = opt.wifi ? asc.board.filter(function (p) { return p.wifi; }) : asc.board, drives = opt.tb ? asc.ssd.filter(function (p) { return p.gb >= 960; }) : asc.ssd;
    best4.cpu = keepBest(asc.cpu, ['game', 'work', 'ig'], ['w'], ['sock', 'no']);
    best4.gpu = keepBest(asc.gpu, ['game', 'work'], ['len', 'w', 'psu'], []);
    best4.ram = keepBest(asc.ram.filter(function (p) { return p.mhz; }), ['sticks', 'mhz'], [], ['type', 'gb']);
    best4.ssd = keepBest(drives, ['gb'], [], ['sata']);
    best4.board = keepBest(boards, ['tier'], [], ['sock', 'ram', 'form', 'chip']);
    best4.cooler = keepBest(asc.cooler, ['max'], ['h'], ['rad', 'socks']);
    best4.psu = keepBest(asc.psu.filter(function (p) { return p.grade !== 'None'; }), ['w'], [], ['grade']);
    best4.case = keepBest(asc.case, ['gpuMax', 'coolMax', 'rad'], [], ['forms']);
  }
  use();
  function goodPsu(p, gpu) { return p.grade !== 'None' && (p.grade !== 'White' || !gpu); }

  /* Try every processor x graphics x memory x storage, add the cheapest supporting parts that pass
     every rule, and keep the best score inside the budget. `lock` pins parts the user chose. */
  function solve(budget, use, lock) {
    lock = lock || {};
    var U = USES[use];
    if (U.cap) budget = Math.min(budget, U.cap);   // past this point a study PC gains almost nothing
    var best = null, bestS = -1e9, cheapest = null, cheapT = 1e9;
    function pool(k) { return lock[k] ? [lock[k]] : best4[k]; }
    var gpus = lock.gpu ? [lock.gpu] : lock.gpu === null || use === 'study' ? [null] : U.needGpu ? best4.gpu : [null].concat(best4.gpu);
    var pairs = [];                                // every cooler that fits every case, cheapest pair first
    pool('case').forEach(function (c) { pool('cooler').forEach(function (k) { if (!fails({ case: c, cooler: k }).length) pairs.push({ case: c, cooler: k, bhd: c.bhd + k.bhd }); }); });
    pairs.sort(byPrice);
    pool('cpu').forEach(function (cpu) {
      var minTier = cpu.w > 200 ? 3 : cpu.w > 120 ? 2 : 1;
      var mine = pairs.filter(function (p) { return !fails({ cpu: cpu, cooler: p.cooler, gpu: {} }).length; });
      gpus.forEach(function (gpu) {
        if (!gpu && !cpu.igpu) return;
        var fit = gpu ? mine.filter(function (p) { return p.case.gpuMax >= gpu.len; }) : mine;
        if (!fit.length) return;
        var n = needW({ cpu: cpu, gpu: gpu }), psu = pool('psu').filter(function (p) { return p.w >= n && (lock.psu || goodPsu(p, gpu)); })[0];
        if (!psu) return;
        var byType = {};
        pool('ram').forEach(function (ram) {
          if (ram.gb < U.minRam && !lock.ram) return;
          var f = byType[ram.type];
          if (f === undefined) {
            f = null;
            pool('board').forEach(function (bd) {
              if (bd.ram !== ram.type || !lock.board && bd.tier < minTier || fails({ cpu: cpu, board: bd, gpu: {}, cooler: fit[0].cooler }).length || f && bd.bhd >= f.t) return;
              for (var i = 0; i < fit.length; i++) if (fit[i].case.forms.indexOf(bd.form) > -1) {
                if (!f || bd.bhd + fit[i].bhd < f.t) f = { t: bd.bhd + fit[i].bhd, board: bd, case: fit[i].case, cooler: fit[i].cooler };
                break;
              }
            });
            byType[ram.type] = f;
          }
          if (!f) return;
          var part = cpu.bhd + (gpu ? gpu.bhd : 0) + psu.bhd + f.t + ram.bhd;
          pool('ssd').forEach(function (ssd) {
            var t = Math.round((part + ssd.bhd) * 10) / 10;
            if (t >= cheapT && t > budget) return;
            var b = { cpu: cpu, board: f.board, ram: ram, gpu: gpu, ssd: ssd, cooler: f.cooler, psu: psu, case: f.case };
            if (t < cheapT) { cheapest = b; cheapT = t; }
            if (t > budget) return;
            var s = score(b, use) - t * 0.0002;       // small push towards leaving money in the buyer's pocket
            if (s > bestS) { bestS = s; best = b; }
          });
        });
      });
    });
    return { build: best, cheapest: cheapest };
  }

  /* Options for one slot: does each part fit the rest of the build, and if not, why. */
  function options(b, slot) {
    return asc[slot].map(function (p) {
      var t = Object.assign({}, b); t[slot] = p;
      var f = fails(t).filter(function (x) { return x.slots.indexOf(slot) > -1; });
      return { part: p, ok: !f.length, why: f.length ? f[0].text : '', diff: Math.round((p.bhd - (b[slot] ? b[slot].bhd : 0)) * 10) / 10, current: !!b[slot] && b[slot].id === p.id };
    });
  }

  /* Keep the part the user just chose, change as few of the others as possible. */
  function repair(b, keep, use) {
    var others = SLOTS.filter(function (s) { return s !== keep; }), best = null;
    var n = others.length;
    for (var size = 1; size <= 4 && !best; size++) {
      combos(others, size).forEach(function (free) {
        var lock = {};
        SLOTS.forEach(function (s) { if (free.indexOf(s) < 0) lock[s] = b[s] || null; });
        if (lock.gpu === null && USES[use].needGpu) delete lock.gpu;
        var c = fill(lock, free, b, use);
        if (c && (!best || Math.abs(total(c) - total(b)) < Math.abs(total(best) - total(b)))) best = c;
      });
    }
    return best;
  }
  function fill(lock, free, orig, use) {
    var out = null, gap = 1e9, T = total(orig);
    (function go(i, b) {
      var conflict = fails(b).some(function (x) { return x.slots.every(function (s) { return s === 'gpu' || b[s]; }) && !(x.id === 'cooling' && !b.cooler) && !(x.id === 'display' && free.indexOf('gpu') >= i); });
      if (conflict) return;
      if (i === free.length) {
        if (fails(b).length || !complete(b, use)) return;
        var d = Math.abs(total(b) - T); if (d < gap) { gap = d; out = b; } return;
      }
      (i === 0 && free.length === 1 ? asc : best4)[free[i]].forEach(function (p) { if (free[i] === 'psu' && !goodPsu(p, b.gpu)) return; var t = Object.assign({}, b); t[free[i]] = p; go(i + 1, t); });
    })(0, Object.assign({}, lock));
    return out;
  }
  function combos(a, k) {
    if (k === 0) return [[]]; if (a.length < k) return [];
    return combos(a.slice(1), k - 1).map(function (c) { return [a[0]].concat(c); }).concat(combos(a.slice(1), k));
  }

  /* Plain-language reason for each part, generated from the same numbers the rules use. */
  function why(b, slot, use) {
    var p = b[slot];
    if (slot === 'gpu' && !p) return (use === 'gaming' ? 'This budget uses the graphics built into the processor. Good for Minecraft, Roblox, Valorant and older games. You can add a card later.' : 'Not needed. The processor has graphics built in, which saves you at least BHD ' + asc.gpu[0].bhd + '.');
    if (!p) return '';
    var pct = Math.round(p.bhd / total(b) * 100);
    switch (slot) {
      case 'cpu': return use === 'gaming' ? (b.gpu ? 'Fast enough to keep up with the graphics card without taking its money.' : 'Has graphics built in, so you can play light games without buying a card.') : 'Does the heavy lifting for ' + (use === 'study' ? 'compiling, browser tabs and office work.' : 'exports and previews.');
      case 'board': return 'Takes the ' + b.cpu.sock + ' socket and ' + b.ram.type + (p.wifi ? ', with WiFi built in.' : '. No WiFi, so plan for a cable or a USB adapter.');
      case 'ram': return p.gb + ' GB' + (p.sticks === 2 ? ' in two sticks, which is faster than one.' : ' in one stick, so you can add a second later.') + (pct > 17 ? ' Memory is expensive right now: ' + pct + '% of this build.' : '');
      case 'gpu': return use === 'gaming' ? (p.game >= 200 ? 'For most new games at 1440p with high settings.' : p.game >= 125 ? 'For most new games at 1080p with high settings, and many at 1440p.' : p.game >= 90 ? 'For most new games at 1080p with medium to high settings.' : 'For Fortnite, Valorant and GTA V at 1080p. New heavy games need low settings.') + ' A rough guide, not a promise.' : 'Speeds up effects and 3D work. It is ' + pct + '% of the total cost.';
      case 'ssd': return (p.gb >= 1000 ? p.gb / 1000 + ' TB' : p.gb + ' GB') + (p.sata ? ', SATA type' : ', fast NVMe type') + (p.gb < 1000 ? '. Enough for Windows and a few big games; add more later.' : '.');
      case 'cooler': return p.rad ? 'Liquid cooler with a ' + p.rad + ' mm radiator.' : 'Trusted up to ' + p.max + ' W. This processor peaks at ' + b.cpu.w + ' W.';
      case 'psu': return p.w + ' W' + (p.grade === 'None' ? ', but the shop lists no efficiency rating.' : ' with an 80 Plus ' + p.grade + ' rating.') + ' The build needs ' + needW(b) + ' W.';
      case 'case': return b.gpu ? 'Holds cards up to ' + p.gpuMax + ' mm. Yours is ' + b.gpu.len + ' mm.' : 'Fits a ' + b.board.form + ' board and leaves room for a graphics card later.';
    }
  }

  function encode(b, budget, use) { return [budget, use].concat(SLOTS.map(function (k) { return b[k] ? b[k].id : 0; })).join('.'); }
  function decode(str) {
    var a = String(str).split('.'); if (a.length !== 2 + SLOTS.length || !USES[a[1]] || !(+a[0] > 0)) return null;
    var b = {}, bad = false;
    SLOTS.forEach(function (k, i) {
      var id = a[i + 2] === '0' ? 0 : a[i + 2];
      b[k] = id ? ALL[k].filter(function (p) { return p.id === id; })[0] : null;
      if (id && !b[k]) bad = true;
    });
    if (bad || !complete(b, a[1])) return null;
    return { budget: +a[0], use: a[1], build: b };
  }

  var E = { SLOTS: SLOTS, NAMES: NAMES, USES: USES, check: check, fails: fails, total: total, demand: demand, needW: needW, solve: solve, options: options, repair: repair, why: why, encode: encode, decode: decode, complete: complete, score: score, asc: asc, filter: use,
    find: function (slot, id) { return asc[slot].filter(function (p) { return p.id === id; })[0] || null; },
    link: function (o) { return D.shops[o.s].url + o.u; } };
  root.PP = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
