/* The price comparison table and saved builds. */
(function () {
  var D = PP_DATA, E = PP, U = PP_UI, $ = function (s) { return document.querySelector(s); }, KEY = 'partspal_builds';
  var keys = Object.keys(D.shops).filter(function (k) { return D.shops[k].at; }), slot = 'gpu', max = 12;
  $('#ptabs').innerHTML = E.SLOTS.map(function (s) { return '<label><input type="radio" name="ptab" value="' + s + '"' + (s === slot ? ' checked' : '') + '><span>' + E.NAMES[s] + '</span></label>'; }).join('');
  function facts(s, p) {
    return s === 'cpu' ? p.sock + (p.igpu ? ', graphics built in' : ', needs a graphics card') : s === 'board' ? p.sock + ', ' + p.ram + ', ' + p.form + (p.wifi ? ', WiFi' : '') : s === 'ram' ? (p.mhz ? p.mhz + ' MT/s, ' : '') + (p.sticks > 1 ? p.sticks + ' sticks' : '1 stick') :
      s === 'gpu' ? p.len + ' mm long, needs a ' + p.psu + ' W supply' : s === 'ssd' ? (p.sata ? 'SATA' : 'NVMe') + ', BHD ' + (p.bhd / p.gb * 1000).toFixed(0) + ' per TB' : s === 'cooler' ? (p.rad ? p.rad + ' mm radiator' : p.h + ' mm tall') : s === 'psu' ? (p.grade === 'None' ? 'No 80 Plus rating listed' : '80 Plus ' + p.grade) : 'Cards up to ' + p.gpuMax + ' mm, coolers up to ' + p.coolMax + ' mm';
  }
  function low(p) { return Math.min.apply(null, p.offers.map(function (o) { return o.p; })); }
  function gap(p) { return Math.max.apply(null, p.offers.map(function (o) { return o.p; })) - low(p); }
  function draw() {
    var q = $('#pq').value.toLowerCase().split(/\s+/).filter(Boolean), list = D[slot].filter(function (p) { var n = p.n.toLowerCase(); return q.every(function (w) { return n.indexOf(w) > -1; }); });
    if ($('#psort').value === 'gap') list = list.filter(gap).sort(function (a, b) { return gap(b) - gap(a); });
    $('#ptable').innerHTML = '<thead><tr><th>' + E.NAMES[slot] + '</th>' + keys.map(function (k) { return '<th class="pr">' + D.shops[k].name + '</th>'; }).join('') + '<th><span class="vh">Use it</span></th></tr></thead><tbody>' + list.slice(0, max).map(function (p) {
      return '<tr><td><b>' + U.esc(p.n) + '</b><span>' + facts(slot, p) + (p.odd ? '. Unusually cheap, ask the shop first' : '') + '</span></td>' + keys.map(function (k) {
        var o = p.offers.filter(function (x) { return x.s === k; })[0];
        return '<td class="pr" data-s="' + D.shops[k].name + '">' + (o ? '<a target="_blank" rel="noopener noreferrer" href="' + U.esc(E.link(o)) + '"' + (o.p === low(p) && p.offers.length > 1 ? ' class="best"' : '') + '>' + o.p + '</a>' : '<i>not listed</i>') + '</td>';
      }).join('') + '<td><button class="link" data-use="' + p.id + '" aria-label="Put ' + U.esc(p.n) + ' in my PC">Use it</button></td></tr>';
    }).join('') + '</tbody>';
    $('#pmore').innerHTML = list.length > max ? '<button class="btn ghost" id="pall">Show all ' + list.length + '</button>' : list.length ? '' : 'Nothing matches. Try fewer words or another type of part.';
    if ($('#pall')) $('#pall').onclick = function () { max = 999; draw(); };
  }
  $('#ptabs').onchange = function (e) { slot = e.target.value; max = 12; draw(); };
  $('#pq').oninput = function () {
    // Typing a graphics card while another tab is open should still find it.
    var q = this.value.toLowerCase().split(/\s+/).filter(Boolean), has = function (s) { return D[s].some(function (p) { var n = p.n.toLowerCase(); return q.every(function (w) { return n.indexOf(w) > -1; }); }); };
    if (q.length && !has(slot)) { var s = E.SLOTS.filter(has)[0]; if (s) { slot = s; document.querySelector('[name=ptab][value=' + s + ']').checked = true; } }
    max = 12; draw();
  };
  $('#psort').onchange = draw;
  $('#ptable').onclick = function (e) {
    var x = e.target.closest('[data-use]'); if (!x) return;
    if (!PP_STATE.build) { U.toast('Set a budget that buys a PC first'); return; }
    var p = E.find(slot, x.dataset.use); if (!p) { U.toast('That shop is turned off under "Shops and extras"'); return; }
    var f = U.put(slot, p); U.show(f ? 'fit' : 'parts'); U.toast(f ? 'It does not fit yet. See why below.' : 'Added. Everything fits.');
  };
  draw();

  /* Saved builds. Only codes are stored, so prices are always the current ones. */
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (c) { return E.decode(c); }); } catch (e) { return []; } }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function kept() {
    var a = read(); $('#navKept').hidden = !a.length; if (!a.length) { $('#ktable').innerHTML = ''; return; }
    var B = a.map(E.decode);
    $('#ktable').innerHTML = '<thead><tr><th></th>' + B.map(function (x) { return '<th>' + E.USES[x.use].label + ', ' + U.money(E.total(x.build)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      E.SLOTS.map(function (s) { return '<tr><th>' + E.NAMES[s] + '</th>' + B.map(function (x) { var p = x.build[s]; return '<td>' + (p ? U.esc(p.n) + '<span>' + U.money(p.bhd) + '</span>' : 'Built in') + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr><th></th>' + B.map(function (x, i) { return '<td><button class="link" data-open="' + i + '">Open</button> <button class="link" data-del="' + i + '">Remove</button></td>'; }).join('') + '</tr></tbody>';
  }
  $('#ktable').onclick = function (e) {
    var o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'), a = read(), S = PP_STATE;
    if (d) { a.splice(+d.dataset.del, 1); write(a); kept(); if (!a.length) U.go('build'); }
    if (o) { var x = E.decode(a[+o.dataset.open]); S.budget = x.budget; S.use = x.use; S.build = x.build; S.prev = S.changed = S.live = null; U.setForm(x.budget, x.use); U.render(); U.show('overview'); }
  };
  document.addEventListener('pp-keep', function () {
    var S = PP_STATE, c = E.encode(S.build, S.budget, S.use), a = read();
    if (a.indexOf(c) > -1) { U.toast('Already saved'); return; }
    if (a.length >= 4) { U.toast('You can keep four builds. Remove one first.'); U.go('kept'); return; }
    a.push(c); U.toast(write(a) ? 'Saved. Find it under "Saved" in the menu.' : 'This browser blocked saving'); U.log('keep'); kept();
  });
  kept();
})();
