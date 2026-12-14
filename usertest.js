/* Moderated user test. Open index.html?test
   Nothing leaves the device unless the tester chooses to share the result. */
(function () {
  if (!/[?&]test\b/.test(location.search)) return;
  /* Every tester starts with an empty page, even if the last tester's PC is still in the address. */
  if (PP_STATE.step === 'pc') { location.replace(location.pathname + location.search); return; }
  var $ = function (s) { return document.querySelector(s); }, U = PP_UI, E = PP, KEY = 'partspal_tests';
  var T = { v: 1, id: 'T' + Date.now().toString(36).slice(-6).toUpperCase(), when: new Date().toISOString(), tasks: [], requested: false };
  var i = -1, t0 = 0, sawConflict = false, locked = true;
  var TASKS = [
    { key: 'build', text: 'Task 1. You have BHD 600 and you want a gaming PC. Get a complete list of parts.', ok: function () { var s = PP_STATE; return s.step === 'pc' && !!s.build && s.use === 'gaming' && s.budget === 600; } },
    { key: 'conflict', text: 'Task 2. Change the case to the DarkFlash A290. Sort out any problem that appears, until everything fits.', ok: function () { var s = PP_STATE; return sawConflict && !!s.build && !E.fails(s.build).length; } },
    { key: 'next', text: 'Task 3. Imagine you plan to buy this PC next week. Do whatever you would do next on this page.', ok: function () { return true; } }
  ];
  document.addEventListener('pp', function (e) {
    var d = e.detail;
    if (d.type === 'swap' && d.data.conflicts && i === 1) sawConflict = true;
    if (/^request_(send|copy)$/.test(d.type) && i === 2) T.requested = true;
  });
  $('#dlg').addEventListener('cancel', function (e) { if (locked) e.preventDefault(); });

  function intro() {
    var d = U.openDialog('Help us test PartsPal', 'Three short tasks and five questions, about 8 minutes.',
      '<p>We are testing the website, not you. If something is confusing, that is our fault and worth telling us. You can stop at any time.</p><p>We record whether you finish each task, how long it takes and your answers. We do not need your name.</p>' +
      '<label class="lab"><input type="checkbox" id="ok"> I agree to take part, and my anonymous answers can be used in a student report</label>' +
      '<label class="lab" for="exp">Have you built a PC or bought parts for one before?</label><select class="field" id="exp"><option value="">Choose one</option><option>Never</option><option>Once</option><option>More than once</option></select>' +
      '<div class="row" style="margin-top:16px"><button class="btn" id="go">Start</button></div>');
    d.querySelector('[data-x]').remove();
    d.querySelector('#go').onclick = function () {
      if (!d.querySelector('#ok').checked || !d.querySelector('#exp').value) { U.toast('Tick the box and choose an answer to start'); return; }
      T.experience = d.querySelector('#exp').value; locked = false; d.close(); next();
    };
  }
  function next() {
    i++;
    if (i >= TASKS.length) { $('#task').hidden = true; questions(); return; }
    $('#task').hidden = false; $('#taskText').textContent = TASKS[i].text; t0 = Date.now();
  }
  function end(gaveUp) {
    var k = TASKS[i], ok = !gaveUp && k.ok();
    if (!gaveUp && !ok) { k.retried = true; U.toast('Not quite there yet. Keep going, or choose "I can\'t do it".'); return; }
    T.tasks.push({ key: k.key, done: ok, seconds: Math.round((Date.now() - t0) / 1000), retried: !!k.retried }); next();
  }
  $('#taskDone').onclick = function () { end(false); };
  $('#taskSkip').onclick = function () { end(true); };

  var QS = [['hard', 'What was the most confusing moment?'], ['now', 'Without PartsPal, how would you choose PC parts today?'], ['trust', 'What would you need to see before you bought parts based on this list?'], ['again', 'What would make you use this, or stop you from using it?']];
  function questions() {
    locked = true;
    var d = U.openDialog('Five last questions', 'Short, honest answers are the most useful.',
      '<div class="lab" id="el">How easy was it to get a build you understood? (1 = very hard, 7 = very easy)</div><div class="scale" role="radiogroup" aria-labelledby="el">' +
      [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<label><input type="radio" name="ease" value="' + n + '"><span>' + n + '</span></label>'; }).join('') + '</div>' +
      QS.map(function (q) { return '<label class="lab" for="q_' + q[0] + '">' + q[1] + '</label><textarea style="min-height:74px" id="q_' + q[0] + '"></textarea>'; }).join('') +
      '<div class="row" style="margin-top:16px"><button class="btn" id="fin">Finish</button></div>');
    d.querySelector('[data-x]').remove();
    d.querySelector('#fin').onclick = function () {
      var r = d.querySelector('[name=ease]:checked');
      if (!r) { U.toast('Choose a number from 1 to 7 first'); return; }
      T.ease = +r.value; QS.forEach(function (q) { T[q[0]] = d.querySelector('#q_' + q[0]).value.trim(); });
      var saved = true;
      try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); a.push(T); localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { saved = false; }
      var code = 'PPTEST:' + btoa(unescape(encodeURIComponent(JSON.stringify(T)))); locked = false;
      var z = U.openDialog('Thank you', 'Your test number is ' + T.id + '.', '<p>' + (saved ? 'Your answers are saved on this device. ' : 'This browser blocked saving, so please copy the code below. ') +
        'If you are on your own phone, send this code to the person who invited you:</p><textarea readonly id="code" aria-label="Result code" style="word-break:break-all">' + code + '</textarea><div class="row" style="margin-top:14px"><button class="btn" id="snd">Send on WhatsApp</button><button class="btn ghost" id="cc">Copy code</button></div>');
      z.querySelector('#snd').onclick = function () { U.whatsapp(code); };
      z.querySelector('#cc').onclick = function () { U.copy(code); };
    };
  }
  intro();
})();
