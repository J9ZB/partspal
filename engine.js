/* PartsPal engine: compatibility rules + build search. No network, no AI service. */
(function (root) {
  var D = root.PP_DATA || require('./data.js');
  var SLOTS = ['cpu', 'board', 'ram', 'gpu', 'ssd', 'cooler', 'psu', 'case'];
  var NAMES = { cpu: 'Processor', board: 'Motherboard', ram: 'Memory', gpu: 'Graphics card', ssd: 'Storage', cooler: 'CPU cooler', psu: 'Power supply', case: 'Case' };
  var HEADROOM = 1.3, REST = 75;               // watts for board, memory, drives and fans

  var USES = {
    gaming: { label: 'Gaming', needGpu: true, minRam: 16, k: { gg: .58, cg: .22, cw: .04, ram: .06, ssd: .10 } },
    study: { label: 'Study and coding', needGpu: false, minRam: 16, cap: 450, k: { gg: .02, cg: .03, cw: .50, ram: .28, ssd: .17 } },
    creative: { label: 'Video and design', needGpu: true, minRam: 16, k: { gw: .34, cw: .32, ram: .24, ssd: .10 } }
  };

  function demand(b) { return (b.cpu ? b.cpu.w : 0) + (b.gpu ? b.gpu.w : 0) + REST; }
  function needW(b) { return Math.max(Math.ceil(demand(b) * HEADROOM / 10) * 10, b.gpu ? b.gpu.psu : 0); }
  function total(b) { return Math.round(SLOTS.reduce(function (s, k) { return s + (b[k] ? b[k].bhd : 0); }, 0) * 10) / 10; }

  /* Every rule returns {id, ok, title, text, slots}. */
  function check(b) {
    var r = [];
    function add(id, ok, title, text, slots) { r.push({ id: id, ok: ok, title: title, text: text, slots: slots }); }
    if (b.cpu && b.board) {
      var s = b.cpu.sock === b.board.sock;
      add('socket', s, 'Processor fits the motherboard', s ? 'Both use the ' + b.cpu.sock + ' socket.'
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
      var t = !!b.cooler && b.cooler.max >= b.cpu.w;
      add('cooling', t, 'Cooler can handle the processor', !b.cooler ? 'These processors are sold without a cooler in the box, so you need one.'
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
    var k = USES[use].k, g = b.gpu;
    var gg = g ? g.game : 22, gw = g ? g.work : 22;
    var ram = b.ram.gb / 16 * 100, ssd = Math.pow(b.ssd.gb / 512, .6) * 100;
    var v = (k.gg || 0) * Math.log(gg) + (k.gw || 0) * Math.log(gw) + (k.cg || 0) * Math.log(b.cpu.game) +
      (k.cw || 0) * Math.log(b.cpu.work) + k.ram * Math.log(ram) + k.ssd * Math.log(ssd);
    if (b.ram.gb === 16 && b.ram.n.indexOf('6000') > -1) v += .002;
    return v;
  }

  function byPrice(a, b) { return a.bhd - b.bhd; }
  var asc = {};
  SLOTS.forEach(function (k) { asc[k] = D[k].slice().sort(byPrice); });

  /* Try every processor x graphics x memory x storage, add the cheapest supporting parts that pass
     every rule, and keep the best score inside the budget. `lock` pins parts the user chose. */
  function solve(budget, use, lock) {
    lock = lock || {};
    var U = USES[use];
    if (U.cap) budget = Math.min(budget, U.cap);   // past this point a study PC gains almost nothing
    var best = null, bestS = -1e9, cheapest = null;
    function pool(k) { return lock[k] ? [lock[k]] : asc[k]; }
    var gpus = lock.gpu ? [lock.gpu] : U.needGpu ? asc.gpu : lock.gpu === null ? [null] : [null].concat(use === 'study' ? [] : asc.gpu);
    pool('cpu').forEach(function (cpu) {
      gpus.forEach(function (gpu) {
        if (!gpu && !cpu.igpu) return;
        var minTier = cpu.w > 200 ? 3 : cpu.w > 120 ? 2 : 1;
        pool('ram').forEach(function (ram) {
          if (ram.gb < U.minRam && !lock.ram) return;
          var boards = pool('board').filter(function (x) { return x.sock === cpu.sock && x.ram === ram.type && (lock.board || x.tier >= minTier); });
          if (!boards.length) return;
          var found = null;
          for (var bi = 0; bi < boards.length && !found; bi++) {
            var cs = pool('case');
            for (var ci = 0; ci < cs.length && !found; ci++) {
              var co = pool('cooler');
              for (var k = 0; k < co.length && !found; k++) {
                var base = { cpu: cpu, board: boards[bi], ram: ram, gpu: gpu, cooler: co[k], case: cs[ci] };
                if (fails(base).length) continue;
                var ps = pool('psu').filter(function (p) { return p.w >= needW(base) && (lock.psu || p.grade !== 'White'); });
                if (ps.length) { base.psu = ps[0]; found = base; }
              }
            }
          }
          if (!found) return;
          pool('ssd').forEach(function (ssd) {
            var b = Object.assign({}, found, { ssd: ssd }), t = total(b);
            if (!cheapest || t < total(cheapest)) cheapest = b;
            if (t > budget) return;
            var s = score(b, use) - t * 0.0002;       // small push towards leaving money in the student's pocket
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
      asc[free[i]].forEach(function (p) { if (free[i] === 'psu' && p.grade === 'White') return; var t = Object.assign({}, b); t[free[i]] = p; go(i + 1, t); });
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
    if (slot === 'gpu' && !p) return 'Not needed. The processor has graphics built in, which saves you at least BHD ' + asc.gpu[0].bhd + '.';
    if (!p) return '';
    var pct = Math.round(p.bhd / total(b) * 100);
    switch (slot) {
      case 'cpu': return use === 'gaming' ? 'Fast enough to keep up with the graphics card without taking its money.' : 'Does the heavy lifting for ' + (use === 'study' ? 'compiling, browser tabs and office work.' : 'exports and previews.');
      case 'board': return 'Least expensive board in our list that matches the ' + b.cpu.sock + ' socket and ' + b.ram.type + (p.wifi ? ', with WiFi built in.' : '. No WiFi, so plan for a cable or a USB adapter.');
      case 'ram': return p.gb + ' GB. Memory is expensive right now, so it takes ' + pct + '% of this build.';
      case 'gpu': return (use === 'gaming' ? 'The part that matters most for games. ' : 'Speeds up effects and 3D work. ') + 'It is ' + pct + '% of the total cost.';
      case 'ssd': return (p.gb >= 1000 ? p.gb / 1000 + ' TB' : p.gb + ' GB') + ', fast NVMe type' + (p.gb < 1000 ? '. Enough for Windows and a few big games; add more later.' : '.');
      case 'cooler': return 'Needed because the processor is sold without one.';
      case 'psu': return p.w + ' W with a ' + p.grade + ' rating. The build needs ' + needW(b) + ' W.';
      case 'case': return b.gpu ? 'Holds cards up to ' + p.gpuMax + ' mm. Yours is ' + b.gpu.len + ' mm.' : 'Fits a ' + b.board.form + ' board and leaves room for a graphics card later.';
    }
  }

  function encode(b, budget, use) { return [budget, use].concat(SLOTS.map(function (k) { return b[k] ? b[k].id : 0; })).join('.'); }
  function decode(str) {
    var a = String(str).split('.'); if (a.length !== 2 + SLOTS.length || !USES[a[1]] || !(+a[0] > 0)) return null;
    var b = {}, bad = false;
    SLOTS.forEach(function (k, i) {
      var id = +a[i + 2];
      b[k] = id ? D[k].filter(function (p) { return p.id === id; })[0] : null;
      if (id && !b[k]) bad = true;
    });
    if (bad || !complete(b, a[1])) return null;
    return { budget: +a[0], use: a[1], build: b };
  }

  var E = { SLOTS: SLOTS, NAMES: NAMES, USES: USES, check: check, fails: fails, total: total, demand: demand, needW: needW, solve: solve, options: options, repair: repair, why: why, encode: encode, decode: decode, complete: complete, score: score };
  root.PP = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
