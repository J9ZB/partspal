/* PartsPal screens. Reads parts from data.js and all rules from engine.js. */
(function () {
  var D = PP_DATA, E = PP, C = PP_CONFIG, $ = function (s) { return document.querySelector(s); };
  var S = { budget: 800, use: 'gaming', build: null, changed: null, prev: null };
  window.PP_STATE = S;

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function money(n) { n = r1(n); return 'BHD ' + n.toLocaleString('en', { minimumFractionDigits: n % 1 ? 1 : 0 }); }
  function log(type, data) { document.dispatchEvent(new CustomEvent('pp', { detail: { type: type, data: data || {} } })); }
  function toast(t) {
    var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t;
    ($('#dlg').open ? $('#dlg') : document.body).appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }

  $('#uses').innerHTML = Object.keys(E.USES).map(function (u) {
    return '<label><input type="radio" name="use" value="' + u + '"' + (u === S.use ? ' checked' : '') + '><span>' + E.USES[u].label + '</span></label>';
  }).join('');
  $('#src').textContent = 'No. We read them from ' + D.priceSource + ' on ' +
    new Date(D.priceDate + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
    '. Shops change prices and stock often, so confirm with the shop before you pay.';

  /* Solve for what is in the form. Runs while the person drags or types. */
  function solve() {
    var old = S.build; S.budget = Math.floor(+$('#budget').value); S.use = $('[name=use]:checked').value; S.changed = S.prev = null;
    if (!(S.budget > 0)) { S.build = S.low = null; render(old); return false; }
    var r = E.solve(S.budget, S.use); S.build = r.build; S.low = r.cheapest;
    render(old); save(); return true;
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
    if (!S.low) { $('#out').innerHTML = '<div class="empty"><h2>Enter your budget first</h2><p>Type how many dinars you can spend on the PC itself, for example 600.</p></div>'; return; }
    stage(S.low, old); $('#stage').firstChild.textContent = 'From ' + money(E.total(S.low)); $('#stage').firstChild.className = 'status low';
    var t = E.total(S.low), up = Math.ceil(t / 5) * 5;
    $('#out').innerHTML = '<div class="empty"><h2>' + money(S.budget) + ' is not enough for a new ' + E.USES[S.use].label.toLowerCase() + ' PC</h2><p>The least expensive complete build from our list is <b>' + money(t) + '</b>. ' +
      (S.use === 'study' ? 'A second-hand PC or laptop may suit you better at this budget.' : 'The graphics card alone starts at ' + money(D.gpu[0].bhd) + '. A study PC costs less, or you could wait and save the difference.') +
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
        (p ? '<a target="_blank" rel="noopener noreferrer" href="' + D.link(p) + '">' + esc(p.n) + '</a>' : 'None') + '</b><p>' + esc(E.why(b, s, S.use)) + '</p></div><div><div class="price">' + (p ? money(p.bhd) : '') +
        '</div><div class="act"><button class="link" data-slot="' + s + '" aria-label="Change ' + E.NAMES[s].toLowerCase() + '">Change</button></div></div></div>';
    }).join('') + '</section><section class="side"><h3>' +
      (bad.length ? (all.length - bad.length) + ' of ' + all.length + ' checks passed' : 'All ' + all.length + ' checks passed') + '</h3><ul class="checks">' +
      all.slice().sort(function (x, y) { return x.ok - y.ok; }).map(function (x) { return '<li class="' + (x.ok ? '' : 'no') + '">' + (x.ok ? TICK : CROSS) + '<div><b>' + x.title + '</b><span>' + esc(x.text) + '</span></div></li>'; }).join('') +
      '</ul></section></div><section class="next"><div><h3>Want a person to check it before you buy?</h3><p>One of us reviews your build, confirms the latest prices and stock, and replies with a final shopping list. It will cost ' + money(C.checkPrice) +
      '. It\'s free while we\'re testing.</p></div><div class="row"><button class="btn" id="req"' + (bad.length ? ' disabled' : '') + '>Request a build check</button><button class="link" id="copy">Copy my build</button></div></section>';
    $('#out').innerHTML = h;

    document.querySelectorAll('#out [data-slot]').forEach(function (x) { x.onclick = function () { choose(x.dataset.slot); }; });
    if ($('#fix')) $('#fix').onclick = function () {
      var r = E.repair(b, S.changed, S.use); log('fix', { slot: S.changed, ok: !!r });
      if (!r) { toast('Nothing on our list works with that part. Undo it or pick another.'); return; }
      S.build = r; S.prev = S.changed = null; render(b); save(); toast('Fixed. Everything fits now.');
    };
    if ($('#undo')) $('#undo').onclick = function () { S.build = S.prev; S.prev = S.changed = null; log('undo'); render(b); save(); };
    $('#req').onclick = request;
    $('#copy').onclick = function () { copy(summary()); log('copy'); };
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
    render(S.prev); save(); return E.fails(S.build).length;
  }
  function choose(slot) {
    var removable = slot === 'gpu' && !E.USES[S.use].needGpu && S.build.gpu; log('open', { slot: slot });
    var d = openDialog('Change the ' + E.NAMES[slot].toLowerCase(), 'You can pick a part that doesn\'t fit. We\'ll show you why and offer to fix it.',
      (removable ? '<div class="opt"><div><div class="n">No graphics card</div><div class="yes">Uses the graphics built into the processor, if it has any</div></div><div class="p"><small>-' + S.build.gpu.bhd + '</small></div><button class="btn ghost" data-id="0">Remove</button></div>' : '') +
      E.options(S.build, slot).map(function (o) {
        return '<div class="opt"><div><div class="n">' + esc(o.part.n) + '</div><div class="' + (o.ok ? 'yes' : 'no') + '">' + (o.current ? 'In your build' : o.ok ? 'Fits your build' : esc(o.why)) + '</div></div><div class="p">' + money(o.part.bhd) +
          (o.current ? '' : '<small>' + (o.diff > 0 ? '+' : '') + o.diff + '</small>') + '</div>' + (o.current ? '<span></span>' : '<button class="btn ghost" data-id="' + o.part.id + '" aria-label="Use ' + esc(o.part.n) + '">Use this</button>') + '</div>';
      }).join(''));
    d.querySelectorAll('[data-id]').forEach(function (x) {
      x.onclick = function () {
        var p = D[slot].filter(function (q) { return q.id === +x.dataset.id; })[0] || null;
        var f = put(slot, p); d.close(); log('swap', { slot: slot, conflicts: f });
        if (f) show(); else { S.prev = null; toast('Changed. Everything still fits.'); }
      };
    });
  }

  function summary() {
    var b = S.build, code = E.encode(b, S.budget, S.use);
    return 'PartsPal build for ' + E.USES[S.use].label.toLowerCase() + ', budget ' + money(S.budget) + '\n' +
      E.SLOTS.filter(function (s) { return b[s]; }).map(function (s) { return E.NAMES[s] + ': ' + b[s].n + ' (' + money(b[s].bhd) + ')'; }).join('\n') +
      '\nTotal: ' + money(E.total(b)) + ' at reference prices from ' + D.priceDate + '\n' + (/^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#' + code : 'Build code: ' + code);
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

  /* Real mistakes from the same catalogue. Each one loads into the builder. */
  function part(slot, id) { return D[slot].filter(function (p) { return p.id === id; })[0]; }
  var M = [
    { slot: 'case', id: 17976, budget: 500, big: '2.1 mm', t: 'The card that almost fits', p: 'This RTX 5060 is 262.1 mm long. The least expensive case takes 260 mm.' },
    { slot: 'cpu', id: 60714, budget: 500, big: '0 of 79', t: 'The bargain processor', p: 'At BHD 39 it was the least expensive in the shop, and none of the 79 motherboards in stock took it.' },
    { slot: 'gpu', id: 0, budget: 500, big: 'No picture', t: 'Skipping the graphics card', p: 'Many processors, like the i5-12400F, can\'t show anything on a screen by themselves.' },
    { slot: 'psu', id: 35223, budget: 600, big: '350 W', t: 'The BHD 9 power supply', p: 'A PC with an RX 9070 needs about 650 W. This one can\'t keep up when a game starts.' }
  ];
  $('#mlist').innerHTML = M.map(function (m, i) {
    return '<div class="mis"><div class="mico">' + PP_DRAW.icon(m.slot) + '</div><p class="mbig">' + m.big + '</p><div><h3>' + m.t + '</h3><p>' + m.p + '</p></div><button class="btn pink" data-m="' + i + '" aria-label="Try it: ' + m.t + '">Try it</button></div>';
  }).join('');
  $('#mlist').onclick = function (e) {
    var x = e.target.closest('[data-m]'); if (!x) return; var m = M[+x.dataset.m];
    setForm(m.budget, 'gaming'); solve(); put(m.slot, m.id ? part(m.slot, m.id) : null); show();
  };

  /* Worked out by the same engine when the page opens, so it always matches the builder. */
  $('#blist').innerHTML = [[300, 'study'], [450, 'gaming'], [600, 'gaming'], [800, 'gaming'], [1000, 'creative']].map(function (q) {
    var b = E.solve(q[0], q[1]).build; if (!b) return '';
    return '<button class="brow" data-b="' + q[0] + '" data-u="' + q[1] + '"><span class="bb">' + money(q[0]) + '</span><span class="bu">' + E.USES[q[1]].label + '</span><span><b>' + esc(b.cpu.n) + '</b><br>' + (b.gpu ? esc(b.gpu.n) : 'Graphics built into the processor') + '</span><span>' + b.ram.gb + ' GB memory<br>' + (b.ssd.gb >= 1000 ? b.ssd.gb / 1000 + ' TB' : b.ssd.gb + ' GB') + ' storage</span><span class="bt">' + money(E.total(b)) + '</span></button>';
  }).join('');
  $('#blist').onclick = function (e) { var x = e.target.closest('[data-b]'); if (!x) return; setForm(+x.dataset.b, x.dataset.u); solve(); window.scrollTo(0, 0); };
  $('#req2').onclick = function () {
    if (!S.build || E.fails(S.build).length) { show(); toast('Finish a build that fits first, then request the check.'); return; }
    request();
  };

  window.PP_UI = { esc: esc, toast: toast, openDialog: openDialog, copy: copy, whatsapp: whatsapp };
  var raw = ''; try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  var got = E.decode(raw);
  if (got) { S.budget = got.budget; S.use = got.use; S.build = got.build; setForm(S.budget, S.use); render(); } else solve();
})();
