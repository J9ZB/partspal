/* PartsPal screens. Reads parts from data.js and all rules from engine.js. */
(function () {
  var D = PP_DATA, E = PP, C = PP_CONFIG, P = PP_PLAIN, $ = function (s) { return document.querySelector(s); };
  var S = { budget: 800, use: 'gaming', build: null, changed: null, prev: null, view: 'build', step: 'ask', tab: 'overview' };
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
  $('#src').innerHTML = 'We read the prices and stock on the shops\' own websites about twice a day. ' + SHOPS.map(function (k) { return D.shops[k].name + ' was last read ' + ago(D.shops[k].at) + '.'; }).join(' ') +
    ' When a PC comes up, we check its Computia and Gamers Point prices again at that moment. The other shops don\'t allow that, so confirm their prices before you pay.';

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
    log('build', { budget: S.budget, use: S.use, ok: !!S.build }); show('overview');
  });
  /* One section at a time. The address keeps the section, so Back and links work. */
  var VIEWS = ['build', 'budgets', 'prices', 'mistakes', 'kept', 'help'];
  function hist(push, hash) { try { history[push ? 'pushState' : 'replaceState']({ step: S.step }, '', location.pathname + location.search + '#' + hash); } catch (e) { /* file:// in some browsers */ } }
  function paint() {
    document.body.dataset.view = S.view; $('#bench').dataset.step = S.step;
    document.querySelectorAll('#nav a').forEach(function (x) { if (x.hash === '#' + S.view) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function code() { return S.build ? E.encode(S.build, S.budget, S.use) : 'build'; }
  function go(v, step) {
    var moved = S.view !== v || step && S.step !== step; S.view = v; if (step) S.step = step;
    if (moved) hist(true, v === 'build' ? code() : v); paint();
  }
  /* Open the finished PC, on one of its tabs. */
  function show(tab) { if (tab) S.tab = tab; go('build', 'pc'); tabs(); }
  function tabs() {
    var o = $('#out'); if (!S.build) return; $('#bench').dataset.tab = S.tab;
    o.querySelectorAll('[data-p]').forEach(function (x) { x.hidden = x.dataset.p !== S.tab; });
    o.querySelectorAll('[role=tab]').forEach(function (x) { var on = x.dataset.tab === S.tab; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
  }
  $('#nav').onclick = function (e) {
    var a = e.target.closest('a'); if (!a) return; e.preventDefault(); var v = a.hash.slice(1);
    go(v, v === 'build' && S.view === 'build' ? 'ask' : null);
  };
  window.addEventListener('popstate', function (e) {
    var h = location.hash.slice(1); S.view = VIEWS.indexOf(h) > -1 ? h : 'build'; if (e.state && e.state.step) S.step = e.state.step; paint(); tabs();
  });

  function save() { if (S.build && S.view === 'build') hist(false, code()); }

  function stage(b, old) {
    var bad = E.fails(b), need = E.needW(b), load = E.demand(b), short = b.psu.w < need, m = Math.max(b.psu.w, need);
    $('#stage').innerHTML = '<div class="status' + (bad.length ? ' no' : '') + '">' + (bad.length ? (b.gpu && b.gpu.len > b.case.gpuMax ? r1(b.gpu.len - b.case.gpuMax) + ' mm too long' : 'Something doesn\'t fit') : 'Everything fits') + '</div>' + PP_DRAW.pc(b, old) +
      '<div class="watts"><div class="wbar"><span style="width:' + Math.min(load, m) / m * 100 + '%"' + (short ? ' class="no"' : '') + '></span><i style="left:' + need / m * 100 + '%"></i></div><p class="plain">' + (short ? 'The power supply is too weak for this PC.' : 'The power supply is strong enough, with some to spare.') + '</p><p class="spec">Uses about ' + load + ' W at full load. ' + (short ? 'It needs a ' + need + ' W supply and this one is ' + b.psu.w + ' W.' : 'We recommend ' + need + ' W and it has ' + b.psu.w + ' W.') + '</p></div>';
    $('#stage').querySelectorAll('[data-slot]').forEach(function (g) { g.onclick = function () { if (S.build) choose(g.dataset.slot); }; });
  }
  var TICK = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Passed"><circle cx="11" cy="11" r="10" fill="#17714f"/><path d="M6 11.5l3.4 3.4L16 8" fill="none" stroke="#fff" stroke-width="2.4"/></svg>';
  var CROSS = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Failed"><circle cx="11" cy="11" r="10" fill="#b3261e"/><path d="M7 7l8 8M15 7l-8 8" stroke="#fff" stroke-width="2.4"/></svg>';

  function renderLow(old) {
    if (!S.low && S.budget > 0) { $('#stage').innerHTML = ''; $('#out').innerHTML = '<div class="empty"><h2>Those shops can\'t complete a PC</h2><p>At least one part is missing from the shops and options you picked. Turn another shop back on under "Shops and extras".</p><button class="btn" id="again">Change that</button></div>'; $('#again').onclick = function () { go('build', 'ask'); }; return; }
    if (!S.low) { $('#out').innerHTML = '<div class="empty"><h2>Enter your budget first</h2><p>Type how many dinars you can spend on the PC itself, for example 600.</p></div>'; return; }
    stage(S.low, old); $('#stage').firstChild.textContent = 'From ' + money(E.total(S.low)); $('#stage').firstChild.className = 'status low';
    var t = E.total(S.low), up = Math.ceil(t / 5) * 5;
    $('#out').innerHTML = '<div class="empty"><h2>' + money(S.budget) + ' is not enough for a new ' + E.USES[S.use].label.toLowerCase() + ' PC</h2><p>The least expensive complete build from our list is <b>' + money(t) + '</b>. ' +
      (S.use === 'creative' ? 'Video work needs a graphics card, and those start at ' + money(E.asc.gpu[0].bhd) + '. ' : '') + ('A second-hand PC may suit you better at this budget, or you could wait and save the difference.') +
      '</p><div class="row"><button class="btn" id="raise">Show the ' + money(up) + ' build</button><button class="link" id="again">Change budget</button></div></div>';
    $('#again').onclick = function () { go('build', 'ask'); };
    $('#raise').onclick = function () { setForm(up); $('#ask').requestSubmit(); };
  }

  /* Suggested budgets for people who don't know what a PC should cost. */
  var START = { gaming: [['Light games', 200], ['Good', 350], ['Better', 500], ['High end', 800]], study: [['Basic', 180], ['Good', 260], ['Fast', 400]], creative: [['Basic', 350], ['Good', 600], ['High end', 1000]] };
  function caption() {
    $('#hint').innerHTML = S.build ? '<b>' + esc(P.line(S.build, S.use)) + '</b> Comes to ' + money(E.total(S.build)) + ', without a screen.' : S.budget > 0 ? (S.low ? 'Not enough for a complete new PC. They start at ' + money(E.total(S.low)) + '.' : 'Those shops can\'t complete a PC.') : 'Type how much you can spend.';
    $('#starts').innerHTML = '<span>Not sure? Start from</span>' + START[S.use].map(function (q) { return '<button type="button" data-n="' + q[1] + '"' + (S.budget === q[1] ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + q[0] + ' <b>' + q[1] + '</b></button>'; }).join('');
  }
  $('#starts').onclick = function (e) { var x = e.target.closest('[data-n]'); if (!x) return; var n = x.dataset.n; setForm(n); solve(); $('#starts [data-n="' + n + '"]').focus(); };
  /* Specs are one switch away everywhere on the page. The choice is remembered. */
  var specs = false; try { specs = localStorage.getItem('partspal_specs') === '1'; } catch (e) { }
  function showSpecs(on) { specs = on; document.body.classList.toggle('specs', on); try { localStorage.setItem('partspal_specs', on ? '1' : '0'); } catch (e) { } }
  document.body.classList.toggle('specs', specs);

  function render(old) {
    var b = S.build, U = E.USES[S.use]; caption();
    if (!b) return renderLow(old);
    stage(b, old);
    var all = E.check(b), bad = all.filter(function (x) { return !x.ok; }), t = E.total(b), left = r1(S.budget - t), badSlots = {};
    bad.forEach(function (x) { x.slots.forEach(function (s) { badSlots[s] = true; }); });

    if (bad.length && S.tab === 'overview') S.tab = 'fit';
    var h = '<div class="rh"><div class="sum"><h2>' + money(t) + '</h2><p>' + money(Math.abs(left)) + (left >= 0 ? ' under' : ' over') + ' your ' + money(S.budget) + ' budget for ' + U.label.toLowerCase() + '.' +
      (U.cap && S.budget > U.cap ? ' Spending more than ' + money(U.cap) + ' would barely help.' : '') + '</p></div><button class="btn ghost" id="again">Change budget</button></div>';
    if (bad.length) {
      h += '<div class="alert" role="alert"><h3>' + (bad.length === 1 ? 'One thing does not fit' : bad.length + ' things do not fit') + '</h3><p>' + bad.map(function (x) { return esc(x.text + ' ' + P.means(x.id)).trim(); }).join(' ') + '</p><div class="row">' +
        (S.changed && b[S.changed] ? '<button class="btn" id="fix">Keep my ' + E.NAMES[S.changed].toLowerCase() + ' and fix the rest</button>' : '') + (S.prev ? '<button class="link" id="undo">Undo my change</button>' : '') + '</div></div>';
    }
    h += '<div class="tabs" role="tablist" aria-label="This PC">' + [['overview', 'Overview'], ['parts', 'Parts'], ['buy', 'Buy it'], ['fit', bad.length ? 'Fit check: ' + bad.length + (bad.length > 1 ? ' problems' : ' problem') : 'Fit check']].map(function (x) { return bad.length && x[0] === 'overview' ? '' : '<button type="button" role="tab" data-tab="' + x[0] + '"' + (x[0] === 'fit' && bad.length ? ' class="no"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div><div data-p="overview" role="tabpanel">';
    if (!bad.length) h += '<div class="row swap"><button class="btn" data-go="parts">See or change the parts</button><button class="btn ghost" data-go="buy">How to buy it</button></div><section class="does"><h3>What it can do</h3><ul>' + P.does(b, S.use).map(function (x) { return '<li><span>' + x.name + '</span><i class="m' + x.n + '" aria-hidden="true"></i><b>' + x.word + '</b></li>'; }).join('') + '</ul><p>Our estimate from the parts. We have not measured the speed.</p></section><section class="tune" id="tune" aria-label="Quick changes"></section><div class="row end"><button class="link" id="keep">Save to compare</button><button class="link" id="copy">Copy my build</button></div>';
    h += '</div><div data-p="parts" role="tabpanel"><div class="plh"><h3>The ' + E.SLOTS.filter(function (s) { return b[s]; }).length + ' parts</h3><label class="sw"><input type="checkbox" id="specs"' + (specs ? ' checked' : '') + '><span>Show specs</span></label></div>' + split(b, t) + '<section aria-label="Parts">' + E.SLOTS.map(function (s) {
      var p = b[s];
      return '<div class="part' + (badSlots[s] ? ' bad' : '') + '"><div class="ico">' + PP_DRAW.icon(s) + '</div><div><div class="slot">' + E.NAMES[s] + '</div><b>' +
        (p ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(E.link(p.offers[0])) + '">' + esc(p.n) + '</a>' : 'None') + '</b><p>' + esc(badSlots[s] ? E.why(b, s, S.use) : P.part(b, s, S.use)) + '</p>' + (p && !badSlots[s] ? '<p class="spec">' + esc(P.spec(b, s)) + '</p>' : '') + (p ? offers(p) : '') + '</div><div><div class="price">' + (p ? money(p.bhd) : '') +
        '</div><div class="act"><button class="btn ghost ch" data-slot="' + s + '" aria-label="Change ' + E.NAMES[s].toLowerCase() + '">Change</button></div></div></div>';
    }).join('') + '</section><div class="row end"><button class="btn" data-go="buy">How to buy it</button>' + (bad.length ? '' : '<button class="link" id="reqp">Ask a person to check it</button>') + '</div></div><div data-p="fit" role="tabpanel"><section class="side"><h3>' +
      (bad.length ? (all.length - bad.length) + ' of ' + all.length + ' checks passed' : 'All ' + all.length + ' checks passed') + '</h3><ul class="checks">' +
      all.slice().sort(function (x, y) { return x.ok - y.ok; }).map(function (x) { return '<li class="' + (x.ok ? '' : 'no') + '">' + (x.ok ? TICK : CROSS) + '<div><b>' + x.title + '</b><span' + (x.ok ? ' class="spec"' : '') + '>' + esc(x.text) + '</span></div></li>'; }).join('') +
      '</ul></section></div><div data-p="buy" role="tabpanel">' + buy(b) + '<section class="next"><div><h3>Want a person to check it before you buy?</h3><p>One of us goes over the parts and checks the prices and stock. It will cost ' + money(C.checkPrice) + ', but it\'s free while we\'re testing.</p></div><div class="row"><button class="btn" id="req"' + (bad.length ? ' disabled' : '') + '>Request a build check</button></div></section></div>';
    $('#out').innerHTML = h; $('#bench').classList.toggle('clash', !!bad.length); tabs();
    $('#again').onclick = function () { go('build', 'ask'); };
    var T = [].slice.call(document.querySelectorAll('#out [role=tab]'));
    T.forEach(function (x, i) {
      x.onclick = function () { S.tab = x.dataset.tab; tabs(); };
      x.onkeydown = function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { var y = T[(i + d + T.length) % T.length]; y.click(); y.focus(); } };
    });
    document.querySelectorAll('#out [data-go]').forEach(function (x) { x.onclick = function () { show(x.dataset.go); }; });

    document.querySelectorAll('#out [data-slot]').forEach(function (x) { x.onclick = function () { choose(x.dataset.slot); }; });
    if ($('#fix')) $('#fix').onclick = function () {
      var r = E.repair(b, S.changed, S.use); log('fix', { slot: S.changed, ok: !!r });
      if (!r) { toast('Nothing on our list works with that part. Undo it or pick another.'); return; }
      S.build = r; S.prev = S.changed = null; render(b); save(); toast('Fixed. Everything fits now.');
    };
    if ($('#undo')) $('#undo').onclick = undo;
    if ($('#keep')) $('#keep').onclick = function () { document.dispatchEvent(new CustomEvent('pp-keep')); };
    $('#recheck').onclick = function () { recheck(false); };
    $('#specs').onchange = function () { showSpecs(this.checked); };
    document.querySelectorAll('#out [data-list]').forEach(function (x) { x.onclick = function () { copy(shopList(x.dataset.list)); log('shoplist'); }; });
    clearTimeout(tuning); if (!bad.length) tuning = setTimeout(tune, 220);
    $('#req').onclick = request; if ($('#reqp')) $('#reqp').onclick = request;
    if ($('#copy')) $('#copy').onclick = function () { copy(summary()); log('copy'); };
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
    var keys = Object.keys(by), most = E.SLOTS.reduce(function (n, s) { var o = b[s] && b[s].offers; return n + (o ? Math.max.apply(null, o.map(function (x) { return x.p; })) - o[0].p : 0); }, 0);
    return '<section class="buy"><h4>1. Buy the parts</h4><div class="shops3">' + keys.map(function (k) {
      return '<div><b>' + D.shops[k].name + '</b><span>' + money(by[k].reduce(function (n, s) { return n + b[s].bhd; }, 0)) + '</span><p>' + by[k].map(function (s) { return E.NAMES[s]; }).join(', ') + '</p>' + (D.shops[k].note ? '<p class="dn">' + D.shops[k].note + '</p>' : '') + '<button class="link" data-list="' + k + '">Copy this list</button></div>';
    }).join('') + '</div>' + (most >= 1 ? '<p>Picking the lowest price for each part saves you up to ' + money(most) + ' on this list.</p>' : '') +
      '<div class="row"><button class="btn ghost" id="recheck">Check prices now</button><span id="rmsg" role="status">' + (S.liveMsg && S.live ? S.liveMsg : 'Delivery is not in these prices.') + '</span></div>' +
      '<h4>2. Have it put together</h4><p>You can do it yourself, or ask a shop. On 12 December 2026, Computia listed assembly at BHD 12 and Cazasouq at BHD 15. Ask first if they will take parts from another shop.</p>' +
      '<h4>3. Get what is not in the price</h4><ul><li>A screen, keyboard and mouse, if you don\'t have them</li><li>Windows. Ask the shop if installation includes a licence</li><li>' + (b.board.wifi ? 'Nothing for the internet, because WiFi is built in' : 'A network cable or a USB WiFi adapter, because this PC has no WiFi') + '</li></ul></section>';
  }
  /* A message the person can send to the shop as it is. */
  function shopList(k) {
    var b = S.build, mine = E.SLOTS.filter(function (s) { return b[s] && b[s].offers[0].s === k; });
    return 'Hello ' + D.shops[k].name + ', do you have these in stock, and what is the total with delivery?\n' + mine.map(function (s) { return '- ' + b[s].n + ' (' + money(b[s].bhd) + ') ' + E.link(b[s].offers[0]); }).join('\n') +
      '\nListed total: ' + money(mine.reduce(function (n, s) { return n + b[s].bhd; }, 0));
  }
  /* One-press changes, each with its real price. Worked out after the list is on screen, so dragging stays quick. */
  var tuning;
  function tune() {
    var b = S.build, box = $('#tune'); if (!b || !box) return;
    var t = E.total(b), U = E.USES[S.use], L = [], one = document.querySelectorAll('[name=shop]:checked').length === 1 && SHOPS.length > 1;
    function diff(x) { var d = r1(x - t); return d > 0 ? money(d) + ' more' : d < 0 ? money(-d) + ' less' : 'Same price'; }
    function swap(slot, title, ok, note) {              // the cheapest part that does it and still fits
      var o = E.options(b, slot).filter(function (x) { return x.ok && !x.part.odd && ok(x.part); })[0];
      if (o) L.push({ t: title, p: note(o.part), d: diff(t + o.diff), go: function () { put(slot, o.part); later(); toast('Changed. Everything still fits.'); } });
    }
    if (!S.own) {
      var less = E.solve(Math.floor(t * .88), S.use).build;
      if (less) L.push({ t: 'Spend less', p: P.line(less, S.use), d: diff(E.total(less)), go: function () { setForm(Math.ceil(E.total(less))); solve(); } });
      if (S.use !== 'study') [25, 50, 100, 150, 250].some(function (x) {
        var n = E.solve(S.budget + x, S.use).build, k = S.use === 'gaming' ? 'game' : 'work';
        if (!n || !n.gpu || b.gpu && n.gpu[k] < b.gpu[k] * 1.1) return false;
        L.push({ t: S.use === 'gaming' ? 'Faster in games' : 'Faster exports', p: (S.use === 'gaming' && P.option('gpu', n.gpu) !== (b.gpu && P.option('gpu', b.gpu)) ? P.option('gpu', n.gpu) + '. ' : '') + n.gpu.chip + (b.gpu ? ' instead of ' + b.gpu.chip : ' graphics card added'), d: diff(E.total(n)), go: function () { setForm(S.budget + x); solve(); } }); return true;
      });
    }
    if (b.ram.gb < 16) swap('ram', 'More memory', function (p) { return p.gb >= 16 && p.mhz; }, function (p) { return p.gb + ' GB instead of ' + b.ram.gb + ' GB, for more open at once'; });
    if (b.ssd.gb < 2000) swap('ssd', 'More storage', function (p) { return p.gb >= b.ssd.gb * 1.9 && !p.sata; }, function (p) { return size(p.gb) + ' instead of ' + size(b.ssd.gb); });
    if (!b.board.wifi) swap('board', 'Add WiFi', function (p) { return p.wifi && p.tier >= b.board.tier; }, function () { return 'A motherboard with WiFi built in'; });
    if (one) L.push({ t: 'Use all shops again', p: 'Compare every shop for the lowest price', d: '', go: function () { pick(SHOPS); } });
    else if (!S.own) {
      var best = null;
      SHOPS.forEach(function (k) { E.filter({ shops: [k], wifi: $('#wifi').checked, tb: $('#tb').checked }); var n = E.solve(S.budget, S.use).build; if (n && (!best || E.score(n, S.use) > E.score(best.n, S.use))) best = { k: k, n: n }; });
      readOptions();
      if (best && E.SLOTS.some(function (s) { return b[s] && b[s].offers[0].s !== best.k; })) L.push({ t: 'Buy it all from one shop', p: D.shops[best.k].name + (best.n.gpu && b.gpu && best.n.gpu.chip !== b.gpu.chip ? ', with the ' + best.n.gpu.chip + ' instead' : ', so there is only one order'), d: diff(E.total(best.n)), go: function () { pick([best.k]); } });
    }
    var back = S.prev && !E.fails(b).length;
    box.innerHTML = (L.length ? '<h3>Want something different?</h3><div class="tg">' + L.map(function (x, i) { return '<button type="button" data-t="' + i + '"><b>' + x.t + '</b><span>' + esc(x.p) + '</span><em>' + x.d + '</em></button>'; }).join('') + '</div>' : '') + (back ? '<button class="link" id="undo">Undo my last change</button>' : '');
    box.querySelectorAll('[data-t]').forEach(function (x) { x.onclick = function () { log('quick', { what: L[x.dataset.t].t }); L[x.dataset.t].go(); }; });
    if (back) $('#undo').onclick = undo;
  }
  function pick(shops) { document.querySelectorAll('[name=shop]').forEach(function (x) { x.checked = shops.indexOf(x.value) > -1; }); readOptions(); solve(); toast(shops.length === 1 ? 'Now using ' + D.shops[shops[0]].name + ' only' : 'Comparing all shops again'); }
  function undo() { var was = S.build; S.build = S.prev; S.own = S.was; S.prev = S.changed = null; log('undo'); render(was); save(); }
  function size(gb) { return gb >= 1000 ? gb / 1000 + ' TB' : gb + ' GB'; }
  /* Computia and Gamers Point let a visitor's browser read a product, so their prices are confirmed on the spot, by themselves.
     The others do not, so for them we say when we last read the page. If something is sold out, the search runs again. */
  var seen = {}, waiting, MIN10 = 6e5;
  function later() { clearTimeout(waiting); if (!SAVED) waiting = setTimeout(function () { recheck(true); }, 900); }
  function recheck(auto) {
    var b = S.build, jobs = [], btn = $('#recheck'), round = auto && auto.round || 1; if (!b) return;
    E.SLOTS.forEach(function (s) { if (b[s]) b[s].offers.forEach(function (o) { if (o.h) jobs.push({ s: s, o: o }); }); });
    if (btn) btn.disabled = true; if ($('#rmsg')) $('#rmsg').textContent = 'Checking…';
    var changed = 0, failed = 0;
    function fresh(j) { var old = seen[j.o.v]; return auto && old && Date.now() - old.t < MIN10; }
    function apply(j, price, stock) {
      if (Math.abs(price - j.o.p) > .011) { changed++; j.o.p = price; }
      if (!stock) { changed++; j.o.gone = true; }
      seen[j.o.v] = { t: Date.now() };
    }
    var co = jobs.filter(function (j) { return j.o.s === 'co' && !fresh(j); });
    Promise.all(jobs.filter(function (j) { return j.o.s !== 'co' && !fresh(j); }).map(function (j) {
      return fetch(E.link(j.o) + '.js').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) {
        var v = x.variants.filter(function (q) { return q.id === j.o.v; })[0]; if (!v) throw 0; apply(j, v.price / 100, v.available);
      }).catch(function () { failed++; });
    }).concat(co.length ? PP_LIVE(co.map(function (j) { return j.o.v; })).then(function (m) {
      // Computia leaves a product out of its answer when it is no longer for sale.
      if (!Object.keys(m).length) throw 0;
      co.forEach(function (j) { var x = m[j.o.v]; apply(j, x ? x.p : j.o.p, !!x && x.ok); });
    }).catch(function () { failed += co.length; }) : [])).then(function () {
      if (S.build !== b) return;
      S.live = {}; jobs.forEach(function (j) { if (seen[j.o.v]) S.live[j.o.v] = { ok: !j.o.gone }; });
      var good = Object.keys(S.live).length, live = S.live, others = SHOPS.filter(function (k) { return k !== 'gp' && k !== 'co' && E.SLOTS.some(function (x) { return b[x] && b[x].offers[0].s === k; }); });
      S.liveMsg = (good ? good + (good === 1 ? ' price' : ' prices') + ' checked with Computia and Gamers Point just now' + (changed ? ', ' + changed + ' changed. ' : '. ') : '') + (failed ? failed + ' could not be checked right now. ' : '') +
        (others.length ? others.map(function (k) { return D.shops[k].name + ' was read ' + ago(D.shops[k].at); }).join(', ') + '.' : '');
      if (changed) {
        readOptions();
        if (S.own) { S.build = Object.assign({}, b); E.SLOTS.forEach(function (s) { if (b[s]) S.build[s] = E.find(s, b[s].id) || b[s]; }); }
        else { var r = E.solve(S.budget, S.use), msg = S.liveMsg; S.build = r.build; S.low = r.cheapest; S.live = live; S.liveMsg = msg; }
        render(b); save(); if (round < 4) { clearTimeout(waiting); waiting = setTimeout(function () { recheck({ round: round + 1 }); }, 500); }
        toast('A shop changed a price or sold out, so we updated your list');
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
    S.was = S.own; S.own = true; S.live = null; render(S.prev); save(); return E.fails(S.build).length;
  }
  function choose(slot) {
    var removable = slot === 'gpu' && !E.USES[S.use].needGpu && S.build.gpu, all = E.options(S.build, slot), max = 40; log('open', { slot: slot });
    var d = openDialog('Change the ' + E.NAMES[slot].toLowerCase(), 'These all fit your PC. The small number is the change in price.',
      '<div class="find"><input class="field" id="q" type="search" placeholder="Search ' + all.length + ' parts" aria-label="Search parts"><label><input type="checkbox" id="fitq" checked> Only what fits</label></div><div id="opts"></div>');
    function draw() {
      var q = d.querySelector('#q').value.toLowerCase().split(/\s+/).filter(Boolean), fit = d.querySelector('#fitq').checked;
      var hit = all.filter(function (o) { var n = o.part.n.toLowerCase(); return q.every(function (w) { return n.indexOf(w) > -1; }); }), can = hit.filter(function (o) { return o.ok || o.current; }), named = fit && q.length && hit.length > can.length, L = named ? can.concat(hit.filter(function (o) { return can.indexOf(o) < 0; })) : fit ? can : hit, hid = hit.length - L.length;
      d.querySelector('.dh p').textContent = named ? 'Some of these don\'t fit your PC. You can still use one, and we\'ll offer to fix the rest.' : fit ? 'These all fit your PC. The small number is the change in price.' : 'You can pick a part that doesn\'t fit. We\'ll show you why and offer to fix it.';
      d.querySelector('#opts').innerHTML = (removable && !q.length ? '<div class="opt"><div><div class="n">No graphics card</div><div class="yes">Uses the graphics built into the processor, if it has any</div></div><div class="p"><small>-' + S.build.gpu.bhd + '</small></div><button class="btn ghost" data-id="0">Remove</button></div>' : '') +
        L.slice(0, max).map(function (o) {
          var of = o.part.offers;
          return '<div class="opt"><div><div class="n">' + esc(o.part.n) + '</div><div class="' + (o.ok ? 'yes' : 'no') + '">' + (o.current ? 'In your PC now' : o.ok ? (fit && !named ? '' : 'Fits your PC') : esc(o.why)) + (P.option(slot, o.part) ? (o.ok && (o.current || !fit || named) ? '. ' : o.ok ? '' : ' ') + P.option(slot, o.part) : '') + '</div><div class="yes">' + of.map(function (x) { return D.shops[x.s].name + (of.length > 1 ? ' ' + x.p : ''); }).join(', ') + (o.part.odd ? '. Unusually cheap, ask the shop first' : '') + '</div></div><div class="p">' + money(o.part.bhd) +
            (o.current ? '' : '<small>' + (o.diff > 0 ? '+' : '') + o.diff + '</small>') + '</div>' + (o.current ? '<span></span>' : '<button class="btn ghost" data-id="' + o.part.id + '" aria-label="Use ' + esc(o.part.n) + '">Use this</button>') + '</div>';
        }).join('') + (L.length > max ? '<p><button class="link" id="all">Show all ' + L.length + '</button></p>' : L.length || hid ? '' : '<p>No part matches. Try fewer words.</p>') + (hid ? '<p><button class="link" id="nofit">Show ' + hid + ' more that ' + (hid === 1 ? 'doesn\'t' : 'don\'t') + ' fit, and why</button></p>' : '');
      if (d.querySelector('#nofit')) d.querySelector('#nofit').onclick = function () { d.querySelector('#fitq').checked = false; draw(); };
      if (d.querySelector('#all')) d.querySelector('#all').onclick = function () { max = 999; draw(); };
    }
    d.querySelector('#q').oninput = d.querySelector('#fitq').onchange = draw; draw();
    d.querySelector('#opts').onclick = function (e) {
      var x = e.target.closest('[data-id]'); if (!x) return;
      var f = put(slot, x.dataset.id === '0' ? null : E.find(slot, x.dataset.id)); d.close(); log('swap', { slot: slot, conflicts: f });
      show(f || S.step === 'ask' ? 'parts' : null); if (!f) toast('Changed. Everything still fits.');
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
    setForm(b, 'gaming'); solve(); if (m.gpu) { S.build = E.solve(b, 'gaming', lock).build; } m.put.forEach(function (q) { put(q[0], q[1]); }); show('fit');
  };

  /* Worked out by the same engine when the page opens, so it always matches the builder. */
  $('#blist').innerHTML = [[180, 'study'], [200, 'gaming'], [350, 'gaming'], [500, 'gaming'], [800, 'gaming'], [1000, 'creative']].map(function (q) {
    var b = E.solve(q[0], q[1]).build; if (!b) return '';
    return '<button class="brow" data-b="' + q[0] + '" data-u="' + q[1] + '"><span class="bb">' + money(q[0]) + '</span><span class="bu">' + E.USES[q[1]].label + '</span><span><b>' + esc(P.line(b, q[1])) + '</b><small class="spec">' + esc(b.cpu.n) + ', ' + (b.gpu ? esc(b.gpu.n) : 'graphics built in') + '</small></span><span>' + b.ram.gb + ' GB memory<br>' + (b.ssd.gb >= 1000 ? b.ssd.gb / 1000 + ' TB' : b.ssd.gb + ' GB') + ' storage</span><span class="bt">' + money(E.total(b)) + '</span></button>';
  }).join('');
  $('#blist').onclick = function (e) { var x = e.target.closest('[data-b]'); if (!x) return; setForm(+x.dataset.b, x.dataset.u); solve(); show('overview'); };
  $('#req2').onclick = function () {
    if (!S.build || E.fails(S.build).length) { show('fit'); toast('Finish a build that fits first, then request the check.'); return; }
    request();
  };

  window.PP_UI = { put: put, show: show, go: go, render: render, save: save, setForm: setForm, money: money, size: size, day: day, log: log, summary: summary, esc: esc, toast: toast, openDialog: openDialog, copy: copy, whatsapp: whatsapp };
  var raw = ''; try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  var got = E.decode(raw);
  if (got) { S.budget = got.budget; S.use = got.use; S.build = got.build; var mine = E.solve(S.budget, S.use).build; S.own = !mine || E.encode(mine, 1, S.use) !== E.encode(S.build, 1, S.use); setForm(S.budget, S.use); S.step = 'pc'; render(); later(); } else { solve(); if (/^\d+\.[a-z]+\./.test(raw)) toast('A part in that link is no longer sold, so here is a fresh build.'); }
  if (VIEWS.indexOf(raw) > -1) S.view = raw; hist(false, S.view === 'build' ? code() : S.view); paint();
})();
