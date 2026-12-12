/* PartsPal screens. Reads parts from data.js and all rules from engine.js. */
(function () {
  var D = PP_DATA, E = PP, C = PP_CONFIG, $ = function (s) { return document.querySelector(s); };
  var S = { budget: 600, use: 'gaming', build: null, changed: null, prev: null };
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
  $('#src').textContent = 'Prices are reference prices from ' + D.priceSource + ', read on ' +
    new Date(D.priceDate + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
    '. Shops change prices and stock often, so confirm before you buy. PartsPal is not connected to or endorsed by the shop.';

  $('#ask').addEventListener('submit', function (e) {
    e.preventDefault();
    S.budget = Math.floor(+$('#budget').value); S.use = $('[name=use]:checked').value; S.changed = S.prev = null;
    if (!(S.budget > 0)) {
      S.build = null;
      $('#out').innerHTML = '<div class="empty"><h2>Enter your budget first</h2><p>Type how many dinars you can spend on the PC itself, for example 600.</p></div>';
      $('#budget').focus(); return;
    }
    var r = E.solve(S.budget, S.use); S.build = r.build; S.low = r.cheapest;
    log('build', { budget: S.budget, use: S.use, ok: !!r.build });
    render(); save(); $('#out').scrollIntoView({ block: 'start' });
  });

  function save() { if (S.build) { try { history.replaceState(null, '', location.pathname + location.search + '#' + E.encode(S.build, S.budget, S.use)); } catch (e) { /* file:// in some browsers */ } } }

  /* Side view of the case, to scale in millimetres, plus a power bar. */
  function drawing(b) {
    var c = b.case, INK = '#13241d', BAD = '#b3261e', GREEN = '#0d4f3c';
    var len = b.gpu ? b.gpu.len : 0, over = len > c.gpuMax, k = 400 / Math.max(c.gpuMax, len);
    var top = 30, H = 380 * k, wall = 20 + c.gpuMax * k, bh = (b.board.form === 'ATX' ? 305 : 244) * k, gy = top + 160 * k;
    var label = b.gpu ? r1(Math.abs(c.gpuMax - len)) + (over ? ' mm too long' : ' mm to spare') : 'Room for a graphics card up to ' + c.gpuMax + ' mm';
    var need = E.needW(b), load = E.demand(b), m = Math.max(b.psu.w, need), short = b.psu.w < need, y = top + H + 48;
    function rect(x, yy, w, h, f, extra) { return '<rect x="' + r1(x) + '" y="' + r1(yy) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="' + f + '" ' + (extra || '') + '/>'; }
    function text(x, yy, t, size, f, extra) { return '<text x="' + r1(x) + '" y="' + r1(yy) + '" font-size="' + size + '" fill="' + f + '" ' + (extra || '') + '>' + esc(t) + '</text>'; }
    return '<svg viewBox="0 0 440 ' + Math.round(y + 46) + '" role="img" aria-label="' + esc('Side view of the case drawn to scale. ' + label + '. Power supply ' + b.psu.w + ' watts, recommended ' + need + ' watts.') + '">' +
      text(20, 18, label, 16, over ? BAD : INK, 'font-weight="600"') +
      rect(20, top, c.gpuMax * k, H, '#fff', 'stroke="' + INK + '" stroke-width="3"') +
      rect(24, top + 10, 244 * k, bh, '#cfdcd2') + text(32, top + 26, b.board.form + ' board', 12, GREEN) +
      '<circle cx="' + r1(24 + 130 * k) + '" cy="' + r1(top + 92 * k) + '" r="' + r1(46 * k) + '" fill="#fff" stroke="' + GREEN + '" stroke-width="2"/>' + text(24 + 130 * k, top + 92 * k + 4, 'Cooler', 12, GREEN, 'text-anchor="middle"') +
      rect(24, top + H - 90 * k, 150 * k, 86 * k, '#54665d') + text(24 + 75 * k, top + H - 43 * k, 'Power supply', 12, '#fff', 'text-anchor="middle"') +
      (b.gpu ? rect(20, gy, len * k, 44 * k, over ? BAD : '#b4622a') + text(30, gy + 28 * k, 'Graphics card, ' + len + ' mm', 14, '#fff') : '') +
      '<line x1="' + r1(wall) + '" x2="' + r1(wall) + '" y1="' + top + '" y2="' + r1(top + H) + '" stroke="' + INK + '" stroke-width="3"/>' +
      text(20, y - 10, b.psu.w + ' W supply, ' + need + ' W recommended', 16, short ? BAD : INK, 'font-weight="600"') +
      rect(20, y, b.psu.w / m * 400, 16, '#b9c7bd') + rect(20, y, Math.min(load, m) / m * 400, 16, short ? BAD : GREEN) +
      '<line x1="' + r1(20 + need / m * 400) + '" x2="' + r1(20 + need / m * 400) + '" y1="' + r1(y - 4) + '" y2="' + r1(y + 20) + '" stroke="' + INK + '" stroke-width="3"/>' +
      text(20, y + 36, 'Dark: estimated use at full load, ' + load + ' W. Line: recommended size.', 12.5, '#54665d') + '</svg>';
  }
  var TICK = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Passed"><circle cx="11" cy="11" r="10" fill="#17714f"/><path d="M6 11.5l3.4 3.4L16 8" fill="none" stroke="#fff" stroke-width="2.4"/></svg>';
  var CROSS = '<svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="Failed"><circle cx="11" cy="11" r="10" fill="#b3261e"/><path d="M7 7l8 8M15 7l-8 8" stroke="#fff" stroke-width="2.4"/></svg>';

  function renderLow() {
    var t = E.total(S.low), up = Math.ceil(t / 5) * 5;
    $('#out').innerHTML = '<div class="empty"><h2>' + money(S.budget) + ' is not enough for a new ' + E.USES[S.use].label.toLowerCase() + ' PC</h2><p>The least expensive complete build from our list is <b>' + money(t) + '</b>. ' +
      (S.use === 'study' ? 'A second-hand PC or laptop may suit you better at this budget.' : 'The graphics card alone starts at ' + money(D.gpu[0].bhd) + '. A study PC costs less, or you could wait and save the difference.') +
      '</p><div class="row"><button class="btn" id="raise">Show the ' + money(up) + ' build</button></div></div>';
    $('#raise').onclick = function () { $('#budget').value = up; $('#ask').requestSubmit(); };
  }

  function render() {
    var b = S.build, U = E.USES[S.use];
    if (!b) return renderLow();
    var all = E.check(b), bad = all.filter(function (x) { return !x.ok; }), t = E.total(b), left = r1(S.budget - t), badSlots = {};
    bad.forEach(function (x) { x.slots.forEach(function (s) { badSlots[s] = true; }); });

    var h = '<div class="sum"><h2>' + money(t) + '</h2><p>' + money(Math.abs(left)) + (left >= 0 ? ' under' : ' over') + ' your ' + money(S.budget) + ' budget for ' + U.label.toLowerCase() + '. ' +
      (U.cap && S.budget > U.cap ? 'Spending more than ' + money(U.cap) + ' would barely help for this use. ' : '') + 'Screen, keyboard and Windows are not included.</p></div>';
    if (bad.length) {
      h += '<div class="alert" role="alert"><h3>' + (bad.length === 1 ? 'One thing does not fit' : bad.length + ' things do not fit') + '</h3><p>' + bad.map(function (x) { return esc(x.text); }).join(' ') + '</p><div class="row">' +
        (S.changed && b[S.changed] ? '<button class="btn" id="fix">Keep my ' + E.NAMES[S.changed].toLowerCase() + ' and fix the rest</button>' : '') + (S.prev ? '<button class="link" id="undo">Undo my change</button>' : '') + '</div></div>';
    }
    h += '<div class="cols"><section aria-label="Parts">' + E.SLOTS.map(function (s) {
      var p = b[s];
      return '<div class="part' + (badSlots[s] ? ' bad' : '') + '"><div class="slot">' + E.NAMES[s] + '</div><div><b>' +
        (p ? '<a target="_blank" rel="noopener noreferrer" href="' + D.link(p) + '">' + esc(p.n) + '</a>' : 'None') + '</b><p>' + esc(E.why(b, s, S.use)) + '</p></div><div><div class="price">' + (p ? money(p.bhd) : '') +
        '</div><div class="act"><button class="link" data-slot="' + s + '" aria-label="Change ' + E.NAMES[s].toLowerCase() + '">Change</button></div></div></div>';
    }).join('') + '</section><aside class="side"><div class="fit"><h3>Will it fit? Drawn to scale</h3>' + drawing(b) + '</div><h3>' +
      (bad.length ? (all.length - bad.length) + ' of ' + all.length + ' checks passed' : 'All ' + all.length + ' checks passed') + '</h3><ul class="checks">' +
      all.slice().sort(function (x, y) { return x.ok - y.ok; }).map(function (x) { return '<li class="' + (x.ok ? '' : 'no') + '">' + (x.ok ? TICK : CROSS) + '<div><b>' + x.title + '</b><span>' + esc(x.text) + '</span></div></li>'; }).join('') +
      '</ul></aside></div><section class="next"><div><h3>Want a person to check it before you buy?</h3><p>One of us reviews your build, confirms the latest prices and stock, and replies with a final shopping list. It will cost ' + money(C.checkPrice) +
      '. It\'s free while we\'re testing, and we never ask for card details here.</p></div><div class="row"><button class="btn" id="req"' + (bad.length ? ' disabled' : '') + '>Request a build check</button><button class="link" id="copy">Copy my build</button></div></section>';
    $('#out').innerHTML = h;

    document.querySelectorAll('#out [data-slot]').forEach(function (x) { x.onclick = function () { choose(x.dataset.slot); }; });
    if ($('#fix')) $('#fix').onclick = function () {
      var r = E.repair(b, S.changed, S.use); log('fix', { slot: S.changed, ok: !!r });
      if (!r) { toast('Nothing on our list works with that part. Undo it or pick another.'); return; }
      S.build = r; S.prev = S.changed = null; render(); save(); toast('Fixed. Everything fits now.');
    };
    if ($('#undo')) $('#undo').onclick = function () { S.build = S.prev; S.prev = S.changed = null; log('undo'); render(); save(); };
    $('#req').onclick = request;
    $('#copy').onclick = function () { copy(summary()); log('copy'); };
  }

  function openDialog(title, sub, body) {
    var d = $('#dlg');
    d.innerHTML = '<div class="dh"><div><h2 id="dlgT">' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div><button class="link" data-x>Close</button></div><div class="db">' + body + '</div>';
    d.querySelector('[data-x]').onclick = function () { d.close(); };
    if (!d.open) d.showModal(); d.scrollTop = 0; return d;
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
        S.prev = S.build; S.build = Object.assign({}, S.build); S.build[slot] = p; S.changed = slot; d.close();
        var f = E.fails(S.build).length; log('swap', { slot: slot, conflicts: f }); render(); save();
        if (f) $('#out').scrollIntoView({ block: 'start' }); else { S.prev = null; toast('Changed. Everything still fits.'); }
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

  window.PP_UI = { esc: esc, toast: toast, openDialog: openDialog, copy: copy, whatsapp: whatsapp };
  var raw = ''; try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  var got = E.decode(raw);
  if (got) { S.budget = got.budget; S.use = got.use; S.build = got.build; $('#budget').value = S.budget; $('[name=use][value=' + S.use + ']').checked = true; render(); }
})();
