/* PartsPal screens. Reads parts from data.js and all rules from engine.js. */
(function () {
  var D = PP_DATA, E = PP, C = PP_CONFIG, $ = function (s) { return document.querySelector(s); };
  var S = { budget: 800, use: 'gaming', build: null, changed: null, prev: null };
  window.PP_STATE = S;

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function money(n) { n = Math.round(n * 100) / 100; return 'BHD ' + n.toLocaleString('en', { minimumFractionDigits: n % 1 ? 1 : 0, maximumFractionDigits: 2 }); }
  function log(type, data) { document.dispatchEvent(new CustomEvent('pp', { detail: { type: type, data: data || {} } })); }
  function toast(t) {
    var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t;
    ($('#dlg').open ? $('#dlg') : document.body).appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }

  $('#uses').innerHTML = Object.keys(E.USES).map(function (u) {
    return '<label><input type="radio" name="use" value="' + u + '"' + (u === S.use ? ' checked' : '') + '><span>' + E.USES[u].label + '</span></label>';
  }).join('');
  var SAVED = /[?&](saved|test)\b/.test(location.search), NPARTS = E.SLOTS.reduce(function (n, k) { return n + D[k].length; }, 0);
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - new Date(t)) / 60000));
    return m < 2 ? 'just now' : m < 60 ? m + ' minutes ago' : m < 2880 ? Math.round(m / 60) + (Math.round(m / 60) === 1 ? ' hour ago' : ' hours ago') : Math.round(m / 1440) + ' days ago';
  }
  function day(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); }
  var SHOPS = Object.keys(D.shops).filter(function (k) { return D.shops[k].at; });
  var names = SHOPS.map(function (k) { return D.shops[k].name; }), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  $('#live').innerHTML = SAVED ? '<i class="off"></i>Saved prices from ' + day(D.updated) + '. <a href="index.html">See today\'s prices</a>'
    : '<i' + (Date.now() - new Date(D.updated) > 36 * 36e5 ? ' class="off"' : '') + '></i>' + NPARTS + ' parts from ' + list + '. Prices read ' + ago(D.updated) + '.';
  $('#src').innerHTML = 'We read the prices and stock on the shops\' own websites, normally four times a day. ' + SHOPS.map(function (k) { return D.shops[k].name + ' was last read ' + ago(D.shops[k].at) + '.'; }).join(' ') +
    ' For every PC we show you, Gamers Point prices are checked again in your browser at that moment. Prices can still change, so confirm with the shop before you pay.';

  $('#shops').innerHTML = SHOPS.map(function (k) { return '<label><input type="checkbox" name="shop" value="' + k + '" checked><span>' + D.shops[k].name + '</span></label>'; }).join('');
  function readOptions() {
    var on = [].map.call(document.querySelectorAll('[name=shop]:checked'), function (x) { return x.value; });
    E.filter({ shops: on.length === SHOPS.length ? null : on, wifi: $('#wifi').checked, tb: $('#tb').checked });
  }
  $('#more').addEventListener('change', function (e) {
    if (e.target.name === 'shop' && !document.querySelector('[name=shop]:checked')) { e.target.checked = true; toast('Keep at least one shop'); return; }
    readOptions(); solve(); log('options');
  });

  /* Solve for what is in the form. Runs while the person drags or types. */
  function solve() {
    var old = S.build; S.budget = Math.floor(+$('#budget').value); S.use = $('[name=use]:checked').value; S.changed = S.prev = null;
    if (!(S.budget > 0)) { S.build = S.low = null; render(old); return false; }
    var r = E.solve(S.budget, S.use); S.build = r.build; S.low = r.cheapest; S.live = null; S.own = false;
    render(old); save(); later(); return true;
  }
  function setForm(budget, use) { $('#budget').value = budget; $('#slide').value = budget; if (use) $('[name=use][value=' + use + ']').checked = true; }
  var typing;
  $('#slide').addEventListener('input', function () { $('#budget').value = this.value; solve(); });
  $('#budget').addEventListener('input', function () { $('#slide').value = this.value || 0; clearTimeout(typing); typing = setTimeout(solve, 300); });
  $('#uses').addEventListener('change', solve);
  $('#ask').addEventListener('submit', function (e) {
    e.preventDefault(); clearTimeout(typing);
    if (!solve()) { $('#budget').focus(); return; }
    log('build', { budget: S.budget, use: S.use, ok: !!S.build }); show();
  });
  /* On a phone the drawing sits above the list, so go to the drawing first. */
  function show() { var phone = matchMedia('(max-width:900px)').matches; $(phone && S.build && E.fails(S.build).length ? '#stage' : '#out').scrollIntoView({ block: 'start' }); }

  function save() { if (S.build) { try { history.replaceState(null, '', location.pathname + location.search + '#' + E.encode(S.build, S.budget, S.use)); } catch (e) { /* file:// in some browsers */ } } }

  function stage(b, old) {
    var bad = E.fails(b), need = E.needW(b), load = E.demand(b), short = b.psu.w < need, m = Math.max(b.psu.w, need);
    $('#stage').innerHTML = '<div class="status' + (bad.length ? ' no' : '') + '">' + (bad.length ? (b.gpu && b.gpu.len > b.case.gpuMax ? r1(b.gpu.len - b.case.gpuMax) + ' mm too long' : 'Something doesn\'t fit') : 'Everything fits') + '</div>' + PP_DRAW.pc(b, old) +
      '<div class="watts"><div class="wbar"><span style="width:' + Math.min(load, m) / m * 100 + '%"' + (short ? ' class="no"' : '') + '></span><i style="left:' + need / m * 100 + '%"></i></div><p>Uses about ' + load + ' W at full load. ' + (short ? 'It needs a ' + need + ' W supply and this one is ' + b.psu.w + ' W.' : 'We recommend ' + need + ' W and it has ' + b.psu.w + ' W.') + '</p></div>';
    $('#stage').querySelectorAll('[data-slot]').forEach(function (g) { g.onclick = function () { if (S.build) choose(g.dataset.slot); }; });
  }
  var TICK = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Passed"><circle cx="11" cy="11" r="10" fill="#17714f"/><path d="M6 11.5l3.4 3.4L16 8" fill="none" stroke="#fff" stroke-width="2.4"/></svg>';
  var CROSS = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Failed"><circle cx="11" cy="11" r="10" fill="#b3261e"/><path d="M7 7l8 8M15 7l-8 8" stroke="#fff" stroke-width="2.4"/></svg>';

  function renderLow(old) {
    if (!S.low && S.budget > 0) { $('#stage').innerHTML = ''; $('#out').innerHTML = '<div class="empty"><h2>Those shops can\'t complete a PC</h2><p>At least one part is missing from the shops and options you picked. Turn another shop back on under "Shops and extras".</p></div>'; return; }
    if (!S.low) { $('#out').innerHTML = '<div class="empty"><h2>Enter your budget first</h2><p>Type how many dinars you can spend on the PC itself, for example 600.</p></div>'; return; }
    stage(S.low, old); $('#stage').firstChild.textContent = 'From ' + money(E.total(S.low)); $('#stage').firstChild.className = 'status low';
    var t = E.total(S.low), up = Math.ceil(t / 5) * 5;
    $('#out').innerHTML = '<div class="empty"><h2>' + money(S.budget) + ' is not enough for a new ' + E.USES[S.use].label.toLowerCase() + ' PC</h2><p>The least expensive complete build from our list is <b>' + money(t) + '</b>. ' +
      (S.use === 'creative' ? 'Video work needs a graphics card, and those start at ' + money(E.asc.gpu[0].bhd) + '. ' : '') + ('A second-hand PC may suit you better at this budget, or you could wait and save the difference.') +
      '</p><div class="row"><button class="btn" id="raise">Show the ' + money(up) + ' build</button></div></div>';
    $('#raise').onclick = function () { setForm(up); $('#ask').requestSubmit(); };
  }

  function render(old) {
    var b = S.build, U = E.USES[S.use];
    if (!b) return renderLow(old);
    stage(b, old);
    var all = E.check(b), bad = all.filter(function (x) { return !x.ok; }), t = E.total(b), left = r1(S.budget - t), badSlots = {};
    bad.forEach(function (x) { x.slots.forEach(function (s) { badSlots[s] = true; }); });

    var h = '<div class="sum"><h2>' + money(t) + '</h2><p>' + money(Math.abs(left)) + (left >= 0 ? ' under' : ' over') + ' your ' + money(S.budget) + ' budget for ' + U.label.toLowerCase() + '. ' +
      (U.cap && S.budget > U.cap ? 'Spending more than ' + money(U.cap) + ' would barely help for this use. ' : '') + 'Screen, keyboard and Windows are not included.</p></div>';
    if (bad.length) {
      h += '<div class="alert" role="alert"><h3>' + (bad.length === 1 ? 'One thing does not fit' : bad.length + ' things do not fit') + '</h3><p>' + bad.map(function (x) { return esc(x.text); }).join(' ') + '</p><div class="row">' +
        (S.changed && b[S.changed] ? '<button class="btn" id="fix">Keep my ' + E.NAMES[S.changed].toLowerCase() + ' and fix the rest</button>' : '') + (S.prev ? '<button class="link" id="undo">Undo my change</button>' : '') + '</div></div>';
    }
    h += split(b, t) + '<div class="cols"><section aria-label="Parts">' + E.SLOTS.map(function (s) {
      var p = b[s];
      return '<div class="part' + (badSlots[s] ? ' bad' : '') + '"><div class="ico">' + PP_DRAW.icon(s) + '</div><div><div class="slot">' + E.NAMES[s] + '</div><b>' +
        (p ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(E.link(p.offers[0])) + '">' + esc(p.n) + '</a>' : 'None') + '</b><p>' + esc(E.why(b, s, S.use)) + '</p>' + (p ? offers(p) : '') + '</div><div><div class="price">' + (p ? money(p.bhd) : '') +
        '</div><div class="act"><button class="link" data-slot="' + s + '" aria-label="Change ' + E.NAMES[s].toLowerCase() + '">Change</button></div></div></div>';
    }).join('') + '</section>' + buy(b) + better(b, t, bad.length) + '<section class="side"><h3>' +
      (bad.length ? (all.length - bad.length) + ' of ' + all.length + ' checks passed' : 'All ' + all.length + ' checks passed') + '</h3><ul class="checks">' +
      all.slice().sort(function (x, y) { return x.ok - y.ok; }).map(function (x) { return '<li class="' + (x.ok ? '' : 'no') + '">' + (x.ok ? TICK : CROSS) + '<div><b>' + x.title + '</b><span>' + esc(x.text) + '</span></div></li>'; }).join('') +
      '</ul></section></div><section class="next"><div><h3>Want a person to check it before you buy?</h3><p>One of us reviews your build, confirms the latest prices and stock, and replies with a final shopping list. It will cost ' + money(C.checkPrice) +
      '. It\'s free while we\'re testing.</p></div><div class="row"><button class="btn" id="req"' + (bad.length ? ' disabled' : '') + '>Request a build check</button><button class="link" id="keep">Save to compare</button><button class="link" id="copy">Copy my build</button></div></section>';
    $('#out').innerHTML = h;

    document.querySelectorAll('#out [data-slot]').forEach(function (x) { x.onclick = function () { choose(x.dataset.slot); }; });
    if ($('#fix')) $('#fix').onclick = function () {
      var r = E.repair(b, S.changed, S.use); log('fix', { slot: S.changed, ok: !!r });
      if (!r) { toast('Nothing on our list works with that part. Undo it or pick another.'); return; }
      S.build = r; S.prev = S.changed = null; render(b); save(); toast('Fixed. Everything fits now.');
    };
    if ($('#undo')) $('#undo').onclick = function () { S.build = S.prev; S.prev = S.changed = null; log('undo'); render(b); save(); };
    $('#keep').onclick = function () { document.dispatchEvent(new CustomEvent('pp-keep')); };
    $('#recheck').onclick = function () { recheck(false); };
    if ($('#upg')) $('#upg').onclick = function () { setForm($('#upg').dataset.to); solve(); toast('Budget raised to ' + money(S.budget)); };
    $('#req').onclick = request;
    $('#copy').onclick = function () { copy(summary()); log('copy'); };
  }

  /* Every shop that sells this part, cheapest first. */
  function offers(p) {
    return '<p class="of">' + p.offers.map(function (o, i) {
      var l = S.live && S.live[o.v];
      return '<a target="_blank" rel="noopener noreferrer" href="' + esc(E.link(o)) + '"' + (o.h ? ' data-v="' + o.v + '"' : '') + (i ? '' : ' class="best"') + '>' + D.shops[o.s].name + ' ' + money(o.p) + (l ? (l.ok ? ' <em>checked now</em>' : ' <em class="gone">sold out now</em>') : '') + '</a>';
    }).join('') + (p.was && p.was[0] > p.bhd ? '<span class="was">Was ' + money(p.was[0]) + ' before ' + day(p.was[1]) + '</span>' : '') + (p.odd ? '<span class="was">Much cheaper than similar parts (about ' + money(p.odd) + '). Ask the shop before you count on it.</span>' : '') + '</p>';
  }
  /* The shopping list, grouped by shop. */
  function buy(b) {
    var by = {}; E.SLOTS.forEach(function (s) { if (b[s]) { var o = b[s].offers[0]; (by[o.s] = by[o.s] || []).push(s); } });
    var keys = Object.keys(by), most = E.SLOTS.reduce(function (n, s) { var o = b[s] && b[s].offers; return n + (o && o.length > 1 ? o[o.length - 1].p - o[0].p : 0); }, 0);
    return '<section class="buy"><h3>Where to buy it</h3><div class="shops3">' + keys.map(function (k) {
      return '<div><b>' + D.shops[k].name + '</b><span>' + money(by[k].reduce(function (n, s) { return n + b[s].bhd; }, 0)) + '</span><p>' + by[k].map(function (s) { return E.NAMES[s]; }).join(', ') + '</p></div>';
    }).join('') + '</div>' + (most >= 1 ? '<p>Picking the lowest price for each part saves you up to ' + money(most) + ' on this list.</p>' : '') +
      '<div class="row"><button class="btn ghost" id="recheck">Check prices now</button><span id="rmsg" role="status">' + (S.liveMsg && S.live ? S.liveMsg : 'Delivery is not included. Ask each shop.') + '</span></div></section>';
  }
  /* What a little more money changes, found by running the same search again. */
  function better(b, t, bad) {
    if (bad) return '';
    var U = E.USES[S.use], now = E.score(b, S.use), hit = null;
    if (!U.cap || S.budget < U.cap) [25, 50, 100].some(function (x) {
      var n = E.solve(S.budget + x, S.use).build; if (!n) return false;
      var ch = E.SLOTS.filter(function (s) { return ['gpu', 'cpu', 'ram', 'ssd'].indexOf(s) > -1 && n[s] && (!b[s] || n[s].id !== b[s].id) && big(s, n[s], b[s]); });
      if (E.score(n, S.use) > now + .05 && ch.length) { hit = { to: S.budget + x, x: x, n: n, s: ch[0] }; return true; } return false;
    });
    if (!hit) return '';
    var s = hit.s, p = hit.n[s], was = b[s];
    return '<section class="upg"><h3>' + money(hit.x) + ' more gets you</h3><p><b>' + esc(s === 'gpu' ? p.chip : s === 'cpu' ? p.n : s === 'ram' ? p.gb + ' GB of memory' : size(p.gb) + ' of storage') + '</b> instead of ' + esc(s === 'gpu' ? (was ? 'the ' + was.chip : 'built-in graphics') : s === 'cpu' ? 'the ' + was.n : s === 'ram' ? was.gb + ' GB' : size(was.gb)) + '.</p><button class="btn ghost" id="upg" data-to="' + hit.to + '">Show the ' + money(hit.to) + ' build</button></section>';
  }
  function size(gb) { return gb >= 1000 ? gb / 1000 + ' TB' : gb + ' GB'; }
  function big(s, n, o) { return !o || (s === 'gpu' ? n.game > o.game * 1.05 : s === 'cpu' ? n.game > o.game * 1.04 : n.gb > o.gb * 1.2); }
  /* Gamers Point lets a visitor's browser read a product, so its prices are confirmed on the spot, by themselves.
     The other two do not, so for them we say when we last read the page. If something is sold out, the search runs again. */
  var seen = {}, waiting, MIN10 = 6e5;
  function later() { clearTimeout(waiting); if (!SAVED) waiting = setTimeout(function () { recheck(true); }, 900); }
  function recheck(auto) {
    var b = S.build, jobs = [], btn = $('#recheck'), round = auto && auto.round || 1; if (!b) return;
    E.SLOTS.forEach(function (s) { if (b[s]) b[s].offers.forEach(function (o) { if (o.h) jobs.push({ s: s, o: o }); }); });
    if (btn) btn.disabled = true; if ($('#rmsg')) $('#rmsg').textContent = 'Checking…';
    var changed = 0, failed = 0;
    Promise.all(jobs.map(function (j) {
      var old = seen[j.o.v]; if (auto && old && Date.now() - old.t < MIN10) return 0;
      return fetch(E.link(j.o) + '.js').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) {
        var v = x.variants.filter(function (q) { return q.id === j.o.v; })[0]; if (!v) throw 0;
        var pr = v.price / 100; if (Math.abs(pr - j.o.p) > .011) { changed++; j.o.p = pr; }
        if (!v.available) { changed++; j.o.gone = true; }
        seen[j.o.v] = { t: Date.now() };
      }).catch(function () { failed++; });
    })).then(function () {
      if (S.build !== b) return;
      S.live = {}; jobs.forEach(function (j) { if (seen[j.o.v]) S.live[j.o.v] = { ok: !j.o.gone }; });
      var good = Object.keys(S.live).length, live = S.live, others = SHOPS.filter(function (k) { return k !== 'gp'; });
      S.liveMsg = (good ? 'Gamers Point: ' + good + (good === 1 ? ' price' : ' prices') + ' checked just now' + (changed ? ', ' + changed + ' changed. ' : '. ') : '') + (failed ? failed + ' could not be checked right now. ' : '') +
        (others.length ? others.map(function (k) { return D.shops[k].name + ' was read ' + ago(D.shops[k].at); }).join(', ') + '.' : '');
      if (changed) {
        readOptions();
        if (S.own) { S.build = Object.assign({}, b); E.SLOTS.forEach(function (s) { if (b[s]) S.build[s] = E.find(s, b[s].id) || b[s]; }); }
        else { var r = E.solve(S.budget, S.use), msg = S.liveMsg; S.build = r.build; S.low = r.cheapest; S.live = live; S.liveMsg = msg; }
        render(b); save(); if (round < 4) { clearTimeout(waiting); waiting = setTimeout(function () { recheck({ round: round + 1 }); }, 500); }
        toast('A shop changed a price or sold out, so your list was updated');
      } else if (auto) { if ($('#recheck')) { $('#recheck').disabled = false; $('#rmsg').textContent = S.liveMsg; } marks(); } else render(b);
      log('recheck', { good: good, changed: changed });
    });
  }
  function marks() {
    document.querySelectorAll('#out .of a[data-v]').forEach(function (x) { if (S.live[x.dataset.v] && !x.querySelector('em')) x.insertAdjacentHTML('beforeend', ' <em>checked now</em>'); });
  }

  /* Where the money goes: one bar, labelled only where there is room. */
  function split(b, t) {
    return '<div class="split" role="img" aria-label="Share of the price for each part">' + E.SLOTS.filter(function (s) { return b[s]; }).map(function (s) {
      var pc = b[s].bhd / t * 100; return '<div class="s-' + s + '" style="flex:' + b[s].bhd + '" title="' + E.NAMES[s] + ', ' + Math.round(pc) + '%">' + (pc > 13 ? '<b>' + Math.round(pc) + '%</b><span>' + E.NAMES[s] + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function openDialog(title, sub, body) {
    var d = $('#dlg');
    d.innerHTML = '<div class="dh"><div><h2 id="dlgT">' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div><button class="link" data-x>Close</button></div><div class="db">' + body + '</div>';
    d.querySelector('[data-x]').onclick = function () { d.close(); };
    if (!d.open) d.showModal(); d.scrollTop = 0; return d;
  }
  /* Put one part in, even if it does not fit. Returns how many checks fail. */
  function put(slot, p) {
    S.prev = S.build; S.build = Object.assign({}, S.build); S.build[slot] = p; S.changed = slot;
    S.own = true; S.live = null; render(S.prev); save(); return E.fails(S.build).length;
  }
  function choose(slot) {
    var removable = slot === 'gpu' && !E.USES[S.use].needGpu && S.build.gpu, all = E.options(S.build, slot), max = 40; log('open', { slot: slot });
    var d = openDialog('Change the ' + E.NAMES[slot].toLowerCase(), 'You can pick a part that doesn\'t fit. We\'ll show you why and offer to fix it.',
      '<div class="find"><input class="field" id="q" type="search" placeholder="Search ' + all.length + ' parts" aria-label="Search parts"><label><input type="checkbox" id="fitq"> Only what fits</label></div><div id="opts"></div>');
    function draw() {
      var q = d.querySelector('#q').value.toLowerCase().split(/\s+/).filter(Boolean), fit = d.querySelector('#fitq').checked;
      var L = all.filter(function (o) { var n = o.part.n.toLowerCase(); return (!fit || o.ok) && q.every(function (w) { return n.indexOf(w) > -1; }); });
      d.querySelector('#opts').innerHTML = (removable && !q.length ? '<div class="opt"><div><div class="n">No graphics card</div><div class="yes">Uses the graphics built into the processor, if it has any</div></div><div class="p"><small>-' + S.build.gpu.bhd + '</small></div><button class="btn ghost" data-id="0">Remove</button></div>' : '') +
        L.slice(0, max).map(function (o) {
          var of = o.part.offers;
          return '<div class="opt"><div><div class="n">' + esc(o.part.n) + '</div><div class="' + (o.ok ? 'yes' : 'no') + '">' + (o.current ? 'In your build' : o.ok ? 'Fits your build' : esc(o.why)) + '</div><div class="yes">' + of.map(function (x) { return D.shops[x.s].name + (of.length > 1 ? ' ' + x.p : ''); }).join(', ') + (o.part.odd ? '. Unusually cheap, ask the shop first' : '') + '</div></div><div class="p">' + money(o.part.bhd) +
            (o.current ? '' : '<small>' + (o.diff > 0 ? '+' : '') + o.diff + '</small>') + '</div>' + (o.current ? '<span></span>' : '<button class="btn ghost" data-id="' + o.part.id + '" aria-label="Use ' + esc(o.part.n) + '">Use this</button>') + '</div>';
        }).join('') + (L.length > max ? '<p><button class="link" id="all">Show all ' + L.length + '</button></p>' : L.length ? '' : '<p>No part matches. Try fewer words.</p>');
      if (d.querySelector('#all')) d.querySelector('#all').onclick = function () { max = 999; draw(); };
    }
    d.querySelector('#q').oninput = d.querySelector('#fitq').onchange = draw; draw();
    d.querySelector('#opts').onclick = function (e) {
      var x = e.target.closest('[data-id]'); if (!x) return;
      var f = put(slot, x.dataset.id === '0' ? null : E.find(slot, x.dataset.id)); d.close(); log('swap', { slot: slot, conflicts: f });
      if (f) show(); else { S.prev = null; toast('Changed. Everything still fits.'); }
      later();
    };
  }

  function summary() {
    var b = S.build, code = E.encode(b, S.budget, S.use);
    return 'PartsPal build for ' + E.USES[S.use].label.toLowerCase() + ', budget ' + money(S.budget) + '\n' +
      E.SLOTS.filter(function (s) { return b[s]; }).map(function (s) { return E.NAMES[s] + ': ' + b[s].n + ' (' + money(b[s].bhd) + ', ' + D.shops[b[s].offers[0].s].name + ')'; }).join('\n') +
      '\nTotal: ' + money(E.total(b)) + ', prices read ' + day(D.updated) + '\n' + (/^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#' + code : 'Build code: ' + code);
  }
  function copy(t) {
    function old() {
      var a = document.createElement('textarea'); a.value = t; ($('#dlg').open ? $('#dlg') : document.body).appendChild(a); a.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove();
      toast(ok ? 'Copied' : 'Could not copy. Select the text and copy it yourself.');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast('Copied'); }, old); else old();
  }
  function whatsapp(t) { window.open('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(t), '_blank', 'noopener'); }
  function request() {
    log('request_open');
    var d = openDialog('Request a build check', 'Add anything we should know, then send it on WhatsApp.', '<label class="lab" for="msg">Your message</label><textarea id="msg">' + esc('Hi PartsPal, please check this build for me.\n\n' + summary()) +
      '</textarea><div class="row" style="margin-top:14px"><button class="btn" id="wa">Send on WhatsApp</button><button class="btn ghost" id="cp">Copy instead</button></div>');
    d.querySelector('#wa').onclick = function () { log('request_send'); whatsapp(d.querySelector('#msg').value); };
    d.querySelector('#cp').onclick = function () { log('request_copy'); copy(d.querySelector('#msg').value); };
  }

  /* Real mistakes, worked out from today's list so they are always true. Each one loads into the builder. */
  var M = [];
  (function () {
    var hit = null;
    D.gpu.forEach(function (g) { D.case.forEach(function (c) { var o = r1(g.len - c.gpuMax); if (o > 0 && g.bhd < 400 && (!hit || o < hit.o || o === hit.o && c.bhd < hit.c.bhd)) hit = { o: o, g: g, c: c }; }); });
    if (hit) M.push({ put: [['case', hit.c]], gpu: hit.g, big: hit.o + ' mm', slot: 'case', t: 'The card that almost fits', p: 'The ' + hit.g.n + ' is ' + hit.g.len + ' mm long. The ' + hit.c.n + ' case takes ' + hit.c.gpuMax + ' mm.' });
    var trap = null;
    SHOPS.forEach(function (k) {
      function here(p) { return p.offers.filter(function (o) { return o.s === k; })[0]; }
      var bs = D.board.filter(here); if (bs.length < 10) return;
      D.cpu.forEach(function (c) { var o = here(c); if (o && (!trap || o.p < trap.p) && !bs.some(function (x) { return x.sock === c.sock; })) trap = { p: o.p, c: c, k: k, n: bs.length }; });
    });
    if (trap) M.push({ put: [['cpu', trap.c]], big: '0 of ' + trap.n, slot: 'cpu', t: 'The bargain processor', p: 'The ' + trap.c.n + ' is ' + money(trap.p) + ' at ' + D.shops[trap.k].name + ', but none of the ' + trap.n + ' motherboards we list from that shop take it.' });
    var f = E.solve(500, 'gaming').build; if (f && f.gpu && f.cpu.igpu) f = null;
    if (f) M.push({ put: [['gpu', null]], big: 'No picture', slot: 'gpu', t: 'Skipping the graphics card', p: 'Many processors, like the ' + f.cpu.n + ', can\'t show anything on a screen by themselves.' });
    var ps = D.psu.slice().sort(function (a, b) { return a.bhd - b.bhd; })[0], bg = D.gpu.filter(function (g) { return g.psu >= 600; })[0];
    if (ps && bg && ps.w < bg.psu) M.push({ put: [['psu', ps]], gpu: bg, big: ps.w + ' W', slot: 'psu', t: 'The ' + money(ps.bhd) + ' power supply', p: 'A PC with an ' + bg.chip + ' needs about ' + bg.psu + ' W. This one can\'t keep up when a game starts.' });
  })();
  $('#mlist').innerHTML = M.map(function (m, i) {
    return '<div class="mis"><div class="mico">' + PP_DRAW.icon(m.slot) + '</div><p class="mbig">' + m.big + '</p><div><h3>' + m.t + '</h3><p>' + m.p + '</p></div><button class="btn pink" data-m="' + i + '" aria-label="Try it: ' + m.t + '">Try it</button></div>';
  }).join('');
  $('#mlist').onclick = function (e) {
    var x = e.target.closest('[data-m]'); if (!x) return; var m = M[+x.dataset.m];
    S.use = 'gaming'; var lock = m.gpu ? { gpu: m.gpu } : {}, low = E.solve(1, 'gaming', lock).cheapest, b = m.gpu ? Math.max(500, Math.ceil(E.total(low) / 50) * 50) : 500;
    setForm(b, 'gaming'); solve(); if (m.gpu) { S.build = E.solve(b, 'gaming', lock).build; } m.put.forEach(function (q) { put(q[0], q[1]); }); show();
  };

  /* Worked out by the same engine when the page opens, so it always matches the builder. */
  $('#blist').innerHTML = [[180, 'study'], [200, 'gaming'], [350, 'gaming'], [500, 'gaming'], [800, 'gaming'], [1000, 'creative']].map(function (q) {
    var b = E.solve(q[0], q[1]).build; if (!b) return '';
    return '<button class="brow" data-b="' + q[0] + '" data-u="' + q[1] + '"><span class="bb">' + money(q[0]) + '</span><span class="bu">' + E.USES[q[1]].label + '</span><span><b>' + esc(b.cpu.n) + '</b><br>' + (b.gpu ? esc(b.gpu.n) : 'Graphics built into the processor') + '</span><span>' + b.ram.gb + ' GB memory<br>' + (b.ssd.gb >= 1000 ? b.ssd.gb / 1000 + ' TB' : b.ssd.gb + ' GB') + ' storage</span><span class="bt">' + money(E.total(b)) + '</span></button>';
  }).join('');
  $('#blist').onclick = function (e) { var x = e.target.closest('[data-b]'); if (!x) return; setForm(+x.dataset.b, x.dataset.u); solve(); window.scrollTo(0, 0); };
  $('#req2').onclick = function () {
    if (!S.build || E.fails(S.build).length) { show(); toast('Finish a build that fits first, then request the check.'); return; }
    request();
  };

  window.PP_UI = { put: put, show: show, render: render, save: save, setForm: setForm, money: money, size: size, day: day, log: log, summary: summary, esc: esc, toast: toast, openDialog: openDialog, copy: copy, whatsapp: whatsapp };
  var raw = ''; try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  var got = E.decode(raw);
  if (got) { S.budget = got.budget; S.use = got.use; S.build = got.build; S.own = true; setForm(S.budget, S.use); render(); later(); } else { solve(); if (/^\d+\.[a-z]+\./.test(raw)) toast('A part in that link is no longer sold, so here is a fresh build.'); }
})();
