/* Says what a PC can do, in everyday words. It uses the same part scores as the search, so it is a guide and not a measured speed. */
(function () {
  var E = PP;
  function g(b) { return b.gpu ? b.gpu.game : 0; }
  function ig(b) { return b.gpu ? 0 : b.cpu.ig || 5; }
  function step(n, a) { var i = 0; a.forEach(function (x, k) { if (n >= x) i = k + 1; }); return i; }
  var LEVEL = ['Not this one', 'Basic', 'Good', 'Great'];
  var JOBS = {
    light: ['Minecraft, Roblox, Valorant', function (b) { return b.gpu ? 3 : ig(b) >= 14 ? 2 : 1; }],
    online: ['Fortnite and GTA V', function (b) { return b.gpu ? step(g(b), [1, 50, 90]) : ig(b) >= 10 ? 1 : 0; }],
    heavy: ['Big new games, like Cyberpunk 2077', function (b) { return step(g(b), [50, 90, 125]); }],
    sharp: ['Big new games on a sharper 1440p screen', function (b) { return step(g(b), [90, 125, 200]); }],
    study: ['Office, browsing and coding', function (b) { return b.ram.gb >= 16 && b.cpu.work >= 80 ? 3 : 2; }],
    video: ['Editing video', function (b) {
      if (b.ram.gb < 16) return b.gpu ? 1 : 0;
      return b.gpu && b.ram.gb >= 32 && b.cpu.work >= 150 && b.gpu.work >= 150 ? 3 : b.gpu && b.cpu.work >= 90 && b.gpu.work >= 100 ? 2 : 1;
    }]
  };
  var SHOW = { gaming: ['light', 'online', 'heavy', 'sharp', 'study'], study: ['study', 'light', 'online', 'video'], creative: ['video', 'study', 'heavy', 'sharp'] };

  function does(b, use) { return SHOW[use].map(function (k) { var n = JOBS[k][1](b); return { name: JOBS[k][0], n: n, word: LEVEL[n] }; }); }
  function games(p) {
    var n = p.game;
    return n >= 200 ? 'Most new games at high settings, even on a sharper 1440p screen' : n >= 125 ? 'Most new games at high settings on a normal Full HD screen'
      : n >= 90 ? 'Most new games at medium to high settings on a Full HD screen' : 'Fortnite, Valorant and GTA V. Big new games only at low settings';
  }
  /* One line for the whole PC, shown while the budget moves. */
  function line(b, use) {
    if (use === 'gaming') return b.gpu ? games(b.gpu) + '.' : (ig(b) >= 14 ? 'Minecraft, Roblox and Valorant.' : 'Minecraft, Roblox and Valorant at low settings.') + ' Big new games need a graphics card.';
    if (use === 'study') return b.ram.gb < 16 ? 'Office, browsing and video calls, with a few things open at once.' : b.cpu.work >= 120 ? 'Coding, big projects and many open tabs without slowing down.' : 'Coding, Office and plenty of open tabs.';
    return ['', 'Short videos and photo editing. Long exports take a while.', 'Regular Full HD video editing and design work.', 'Heavy video projects, effects and 3D work.'][JOBS.video[1](b)] || 'Light photo editing.';
  }
  function room(gb) { var n = Math.max(1, Math.floor((gb * .93 - 80) / 100)); return 'Windows and about ' + n + ' big game' + (n === 1 ? '' : 's'); }

  /* What each part does in this PC. */
  function part(b, s, use) {
    var p = b[s]; if (s === 'gpu' && !p) return E.why(b, s, use); if (!p) return '';
    switch (s) {
      case 'cpu': return (use === 'gaming' ? (b.gpu ? 'Runs the game and keeps up with the graphics card.' : 'Runs everything and makes the picture too, since it has graphics built in.')
        : use === 'study' ? 'Runs all your programs, and makes the picture too.' : 'Does most of the work when you export a video.');
      case 'board': return 'Connects all the other parts. ' + (p.wifi ? 'WiFi is built in.' : 'No WiFi, so you need a network cable or a small USB adapter.');
      case 'ram': return 'Keeps open programs running smoothly. ' + (p.gb < 16 ? 'This is the minimum, and 16 GB is more comfortable.' : p.gb < 32 ? 'Enough for games and everyday work.' : 'Plenty, even with a game and many tabs open.');
      case 'gpu': return use === 'gaming' ? 'Draws the game. ' + games(p) + '.' : 'Speeds up effects, previews and 3D work.';
      case 'ssd': return 'Keeps your files. ' + (use === 'gaming' ? 'Room for ' + room(p.gb) + '.' : p.gb >= 1000 ? 'Plenty of room for Windows and large projects.' : 'Room for Windows, programs and documents.');
      case 'cooler': return 'Stops the processor from overheating. Strong enough for this one.';
      case 'psu': return 'Powers everything, with some to spare.';
      case 'case': return 'Holds everything. ' + (b.gpu ? 'Your graphics card fits inside.' : 'There is space to add a graphics card later.');
    }
  }
  function spec(b, s) {
    var p = b[s];
    switch (s) {
      case 'cpu': return p.sock + ' socket, peaks at ' + p.w + ' W, ' + (p.igpu ? 'graphics built in' : 'no built-in graphics');
      case 'board': return p.sock + ' socket, ' + p.chip + ' chipset, ' + p.ram + ', ' + p.form + (p.wifi ? ', WiFi' : ', no WiFi');
      case 'ram': return p.gb + ' GB ' + p.type + (p.mhz ? ' at ' + p.mhz + ' MT/s' : '') + ', ' + (p.sticks === 2 ? 'two sticks' : 'one stick');
      case 'gpu': return p.len + ' mm long, ' + p.w + ' W, needs a ' + p.psu + ' W power supply';
      case 'ssd': return p.gb + ' GB, ' + (p.sata ? 'SATA' : 'NVMe');
      case 'cooler': return (p.rad ? p.rad + ' mm radiator' : p.h + ' mm tall') + ', trusted up to ' + p.max + ' W';
      case 'psu': return p.w + ' W, ' + (p.grade === 'None' ? 'no efficiency rating listed' : '80 Plus ' + p.grade) + '. This PC needs ' + E.needW(b) + ' W';
      case 'case': return 'Cards up to ' + p.gpuMax + ' mm, coolers up to ' + p.coolMax + ' mm, ' + p.forms.join(' and ') + ' boards';
    }
  }
  /* A short note for each choice in the change list. */
  function option(s, p) {
    return s === 'gpu' ? games(p) : s === 'ssd' ? 'Room for ' + room(p.gb) : s === 'ram' ? (p.gb < 16 ? 'The minimum' : p.gb < 32 ? 'Enough for most people' : 'Plenty')
      : s === 'board' ? (p.wifi ? 'WiFi built in' : 'No WiFi') : s === 'cpu' ? (p.igpu ? 'Works without a graphics card' : 'Needs a graphics card') : '';
  }
  /* What would actually go wrong, after the measurements. */
  var MEANS = { socket: 'In practice, the PC won\'t start.', form: 'In practice, it won\'t go in the case.', cooling: 'In practice, the PC can overheat or slow down.', power: 'In practice, the PC can switch off while you play.', coolh: 'In practice, it won\'t go in the case.' };
  window.PP_PLAIN = { does: does, line: line, part: part, spec: spec, option: option, means: function (id) { return MEANS[id] || ''; } };
})();
