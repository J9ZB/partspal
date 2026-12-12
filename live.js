/* Reads Computia's public product list at the moment a PC is shown. The answer arrives as a script, so it is loaded in a
   locked frame that cannot touch this page, and only numbers are taken from it. */
window.PP_LIVE = function (ids) {
  return new Promise(function (ok, no) {
    var f = document.createElement('iframe'), url = 'https://computia.me/wp-json/wc/store/v1/products?per_page=100&_fields=id,prices,is_in_stock&include=' + ids.map(Number).join(',') + '&_jsonp=pp';
    var stop = setTimeout(function () { end(); no(new Error('slow')); }, 12000);
    function end() { clearTimeout(stop); window.removeEventListener('message', got); f.remove(); }
    function got(e) {
      if (e.source !== f.contentWindow) return; end(); if (!Array.isArray(e.data)) return no(new Error('not read'));
      var m = {}; e.data.forEach(function (x) { m[+x[0]] = { p: +x[1], ok: x[2] === true }; }); ok(m);
    }
    window.addEventListener('message', got);
    f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true; f.title = 'Price check';
    f.srcdoc = '<script>function pp(L){parent.postMessage(L.map(function(x){return [x.id,x.prices.price/Math.pow(10,x.prices.currency_minor_unit),x.is_in_stock]}),"*")}<\/script><script src="' + url.replace(/&/g, '&amp;') + '" onerror="parent.postMessage(0,\'*\')"><\/script>';
    document.body.appendChild(f);
  });
};
