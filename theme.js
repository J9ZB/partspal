/* Light or dark. Follows the device until the person presses the switch, then remembers the choice. */
(function () {
  var R = document.documentElement, Q = matchMedia('(prefers-color-scheme: dark)'), saved = null;
  try { saved = localStorage.getItem('partspal_theme'); } catch (e) { }
  function now() { return saved || (Q.matches ? 'dark' : 'light'); }
  function apply() {
    var t = now(), b = document.getElementById('theme'); R.dataset.theme = t;
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#14171d' : '#ffffff';
    if (b) b.textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  }
  apply(); Q.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', function () {
    apply(); document.getElementById('theme').onclick = function () {
      saved = now() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('partspal_theme', saved); } catch (e) { } apply();
    };
  });
})();
