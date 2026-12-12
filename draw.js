/* Draws the PC. One unit is one millimetre, and every case uses the same scale,
   so a longer card or a bigger case really looks longer or bigger. */
(function () {
  var E = PP, X = 26, Y = 56, H = 418;
  var C = { frame: '#0d0f14', inside: '#222833', board: '#33496b', trace: '#6f92c9', gold: '#ffb020', steel: '#cdd5e1', dark: '#0d0f14', pink: '#5ad4ff', rgb: '#ff5fa8', bad: '#e02d3c', white: '#f7f9fc' };
  function r1(n) { return Math.round(n * 10) / 10; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function rect(x, y, w, h, f, rx, extra) { return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="' + f + '"' + (rx ? ' rx="' + rx + '"' : '') + (extra ? ' ' + extra : '') + '/>'; }
  function text(x, y, t, size, f, extra) { return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + size + '" fill="' + f + '" ' + (extra || '') + '>' + esc(t) + '</text>'; }
  function line(x1, y1, x2, y2, s, w, extra) { return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" stroke="' + s + '" stroke-width="' + w + '" ' + (extra || '') + '/>'; }
  function path(d, s, w, f) { return '<path d="' + d + '" stroke="' + s + '" stroke-width="' + w + '" fill="' + (f || 'none') + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function fan(cx, cy, r, blade, hub) {
    var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + C.dark + '"/>';
    for (var i = 0; i < 7; i++) s += '<path transform="rotate(' + i * 360 / 7 + ' ' + cx + ' ' + cy + ')" d="M' + cx + ' ' + (cy - r * .24) + 'C' + (cx + r * .5) + ' ' + (cy - r * .35) + ' ' + (cx + r * .55) + ' ' + (cy - r * .75) + ' ' + (cx + r * .22) + ' ' + (cy - r * .9) + 'C' + (cx + r * .1) + ' ' + (cy - r * .6) + ' ' + (cx - r * .1) + ' ' + (cy - r * .4) + ' ' + cx + ' ' + (cy - r * .24) + 'Z" fill="' + blade + '"/>';
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * .27 + '" fill="' + hub + '" class="lit"/><circle class="ring" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + hub + '" stroke-width="' + r * .06 + '"/>';
  }
  function gpuName(n) { var m = n.match(/(RTX|RX) \d+( Ti| XT)?/); return m ? m[0] : n; }
  function group(slot, bad, moved, inner) { return '<g class="pt' + (bad ? ' isbad' : '') + (moved ? ' moved' : '') + '" data-slot="' + slot + '"><title>Change the ' + E.NAMES[slot].toLowerCase() + '</title>' + inner + '</g>'; }

  /* b: build. old: the build shown before, so only parts that changed slide in. */
  function pc(b, old) {
    var c = b.case, W = c.gpuMax, bad = {}, i, s = '';
    E.fails(b).forEach(function (x) { x.slots.forEach(function (k) { bad[k] = true; }); });
    function mv(k) { return !!old && (b[k] && b[k].id) !== (old[k] && old[k].id); }
    var atx = b.board.form === 'ATX', bh = atx ? 305 : 244, bx = X + 6, by = Y + 12, gy = Y + 178, floor = Y + H - 98;

    // case
    s += group('case', false, false, rect(X - 10, Y - 10, W + 46, H + 20, C.frame, 10, 'class="shell"') + rect(X + 14, Y + H + 9, 44, 11, C.frame, 3) + rect(X + W - 30, Y + H + 9, 44, 11, C.frame, 3) + rect(X, Y, W, H, C.inside));
    for (i = 0; i < 3; i++) s += rect(X + W + 8, Y + 16 + i * 130, 20, 118, '#222833', 3) + line(X + W + 18, Y + 28 + i * 130, X + W + 18, Y + 122 + i * 130, C.pink, 4, 'stroke-linecap="round" class="lit"');
    // motherboard
    var m = rect(bx, by, 244, bh, bad.board ? '#7d2630' : C.board, 4);
    [[14, 196, 60, 8], [14, bh - 22, 90, 8], [190, 176, 44, 40]].forEach(function (q) { m += rect(bx + q[0], by + q[1], q[2], q[3], '#263853', 2); });
    [[60, 150, 20, 22], [80, 152, 34, 18], [100, 154, 50, 12], [150, 150, 60, 24]].forEach(function (q) { m += path('M' + (bx + q[0]) + ' ' + (by + q[1]) + 'v' + q[3] + 'l' + q[2] + ' ' + q[2] * .5, C.trace, 1.6); });
    m += rect(bx, by + 12, 16, 116, C.steel, 2) + rect(bx + 24, by + 14, 20, 116, '#aab5c6', 2);
    for (i = 0; i < 4; i++) m += rect(bx + 198 + i * 10.5, by + 16, 6, 134, '#1d2b42', 1);
    s += group('board', bad.board, false, m);
    // memory
    var n = /\(2x/.test(b.ram.n) ? 2 : 1, g = '';
    for (i = 0; i < n; i++) g += rect(bx + 206.5 + i * 21, by + 12, 10, 140, bad.ram ? C.bad : C.steel, 2) + rect(bx + 206.5 + i * 21, by + 12, 10, 34, bad.ram ? C.bad : C.rgb, 2, 'class="lit"') + rect(bx + 206.5 + i * 21, by + 142, 10, 9, C.gold);
    s += group('ram', bad.ram, mv('ram'), g);
    // storage
    s += group('ssd', false, mv('ssd'), rect(bx + 92, by + 146, 80, 17, C.dark, 2) + rect(bx + 92, by + 146, 7, 17, C.gold) + text(bx + 105, by + 159, b.ssd.gb >= 1000 ? b.ssd.gb / 1000 + ' TB' : b.ssd.gb + ' GB', 12, '#fff'));
    // processor and cooler
    s += group('cpu', bad.cpu, mv('cpu'), rect(bx + 104, by + 56, 52, 52, bad.cpu ? C.bad : C.steel, 3));
    var co;
    if (b.cooler.rad) co = path('M' + (bx + 138) + ' ' + (by + 66) + 'C' + (bx + 190) + ' ' + (by - 2) + ' ' + (X + W - 60) + ' ' + (by - 4) + ' ' + (X + W - 30) + ' ' + (Y + 50), C.dark, 9) + rect(X + W - 34, Y + 14, 27, 380, bad.cooler ? C.bad : '#8f9bb0', 3) + '<circle cx="' + (bx + 130) + '" cy="' + (by + 82) + '" r="34" fill="' + C.dark + '"/><circle cx="' + (bx + 130) + '" cy="' + (by + 82) + '" r="22" fill="' + C.pink + '"/>';
    else co = rect(bx + 68, by + 20, 124, 124, bad.cooler ? C.bad : C.steel, 8) + fan(bx + 130, by + 82, 56, '#e8edf5', C.pink);
    s += group('cooler', bad.cooler, mv('cooler'), co);
    // power supply and cables
    var pw = path('M' + (X + 128) + ' ' + (floor + 10) + 'C' + (X + 250) + ' ' + (floor - 10) + ' ' + (bx + 262) + ' ' + (by + 190) + ' ' + (bx + 240) + ' ' + (by + 120), C.gold, 6);
    if (b.gpu) pw += path('M' + (X + 120) + ' ' + (floor + 6) + 'C' + (X + 150) + ' ' + (floor - 60) + ' ' + (X + 190) + ' ' + (gy + 100) + ' ' + (X + Math.min(b.gpu.len, W) * .74) + ' ' + (gy + 46), C.gold, 6);
    pw += rect(X + 4, floor, 150, 92, bad.psu ? C.bad : C.dark, 4, 'stroke="#5b6679" stroke-width="1.5"') + text(X + 18, floor + 40, b.psu.w + ' W', 24, '#fff', 'font-weight="700"') + text(X + 18, floor + 62, 'Power supply', 12.5, '#cdd5e1');
    for (i = 0; i < 4; i++) pw += line(X + 112 + i * 9, floor + 16, X + 112 + i * 9, floor + 76, '#5b6679', 3, 'stroke-linecap="round"');
    s += group('psu', bad.psu, mv('psu'), pw);
    // graphics card
    if (b.gpu) {
      var L = b.gpu.len, over = L > W, light = /White/.test(b.gpu.n), f = over || bad.gpu ? C.bad : light ? C.white : C.dark, ink = light && f !== C.bad ? C.dark : '#fff', q = '';
      q += rect(X, gy + 4, L, 46, f, 5, f === C.dark ? 'stroke="#7b879b" stroke-width="1.5"' : '') + rect(X - 5, gy - 2, 7, 60, C.steel, 1) + rect(X + 44, gy - 3, 88, 7, C.gold);
      for (i = X + L * .56; i < X + L - 14; i += 8) q += line(i, gy + 14, i, gy + 40, light && f !== C.bad ? '#b4bfcf' : f === C.bad ? '#ff8b94' : '#5b6679', 3);
      q += text(X + 14, gy + 34, gpuName(b.gpu.n), 21, ink, 'font-weight="700"');
      s += group('gpu', over, mv('gpu'), q);
      // measurement
      var yy = gy + 66, gap = r1(Math.abs(W - L));
      s += line(X, yy, X + Math.min(L, W), yy, C.pink, 2) + line(X, yy - 5, X, yy + 5, C.pink, 2) + line(X + Math.min(L, W), yy - 5, X + Math.min(L, W), yy + 5, C.pink, 2) + text(X + 14, yy + 18, 'Card ' + L + ' mm', 13.5, '#fff');
      if (!over && W - L > 30) s += line(X + L + 2, yy, X + W, yy, C.gold, 2, 'stroke-dasharray="4 4"') + (W - L > 60 ? text(X + (L + W) / 2, yy - 8, gap + ' mm', 13.5, C.gold, 'text-anchor="middle"') : '');
      if (over) s += rect(X + W, gy - 10, Math.max(3, L - W), 74, C.bad) + '<path d="M' + (X + W + 1) + ' ' + (gy - 16) + 'l-11 -18h22z" fill="' + C.pink + '"/>';
    } else s += group('gpu', false, false, rect(X + 2, gy + 4, Math.min(230, W - 10), 46, 'none', 5, 'stroke="' + C.pink + '" stroke-width="2" stroke-dasharray="7 6"') + text(X + 14, gy + 32, 'Room for a card up to ' + W + ' mm', 13.5, '#fff'));
    var aria = 'Side view of your PC, drawn to scale. ' + (b.gpu ? (b.gpu.len > W ? 'The graphics card is ' + r1(b.gpu.len - W) + ' mm too long for the case.' : 'The graphics card has ' + r1(W - b.gpu.len) + ' mm to spare.') : 'No graphics card.');
    return '<svg viewBox="0 40 ' + (W > 400 ? 490 : 470) + ' 456" role="img" aria-label="' + esc(aria) + '">' + s + '</svg>';
  }

  var I = {
    cpu: rect(11, 11, 26, 26, '#12151b', 3) + rect(17, 17, 14, 14, C.gold, 1) + [15, 21, 27, 33].map(function (v) { return line(v, 5, v, 10, '#12151b', 2) + line(v, 38, v, 43, '#12151b', 2) + line(5, v, 10, v, '#12151b', 2) + line(38, v, 43, v, '#12151b', 2); }).join(''),
    board: rect(8, 6, 32, 36, C.board, 3) + rect(13, 11, 12, 12, C.steel, 1) + rect(29, 10, 2.5, 18, C.rgb) + rect(33.5, 10, 2.5, 18, C.rgb) + rect(12, 32, 20, 4, '#12151b'),
    ram: rect(4, 15, 40, 16, '#12151b', 2) + [8, 16, 24, 32].map(function (v) { return rect(v, 18, 6, 7, C.steel); }).join('') + rect(6, 31, 36, 4, C.gold),
    gpu: rect(6, 13, 38, 20, '#12151b', 3) + rect(3, 9, 4, 30, C.steel) + '<circle cx="18" cy="23" r="7" fill="' + C.steel + '"/><circle cx="34" cy="23" r="7" fill="' + C.steel + '"/><circle cx="18" cy="23" r="2.4"/><circle cx="34" cy="23" r="2.4"/>' + rect(12, 33, 16, 4, C.gold),
    ssd: rect(4, 17, 40, 14, '#12151b', 2) + rect(4, 17, 5, 14, C.gold) + rect(14, 20, 10, 8, C.steel) + rect(27, 20, 10, 8, C.steel),
    cooler: rect(6, 6, 36, 36, C.steel, 4) + fan(24, 24, 16, '#e8edf5', C.pink),
    psu: rect(5, 10, 38, 28, '#12151b', 3) + [26, 30, 34, 38].map(function (v) { return line(v, 16, v, 32, C.steel, 2); }).join('') + '<path d="M16 14l-6 11h5l-2 9 8-12h-5z" fill="' + C.gold + '"/>',
    case: rect(9, 4, 30, 38, '#12151b', 3) + rect(12, 7, 20, 32, C.board, 1) + rect(12, 21, 16, 5, C.pink) + rect(12, 42, 6, 3, '#12151b') + rect(30, 42, 6, 3, '#12151b')
  };
  window.PP_DRAW = { pc: pc, icon: function (k) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + I[k] + '</svg>'; } };
})();
