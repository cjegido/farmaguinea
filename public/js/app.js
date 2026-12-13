/* FarmaGuinea · interacciones de cliente (onboarding, ciudad, búsqueda predictiva) */
(function () {
  // ---------- Onboarding (carrusel de bienvenida, 1ª visita) ----------
  var onb = document.getElementById('onb');
  if (onb) {
    var seen = false;
    try { seen = localStorage.getItem('fg_onb_done') === '1'; } catch (e) {}
    if (seen) {
      onb.remove();
    } else {
      document.body.style.overflow = 'hidden';
      var slides = onb.querySelectorAll('[data-slide]');
      var dots = onb.querySelectorAll('[data-dot]');
      var btnNext = onb.querySelector('[data-next]');
      var btnSkip = onb.querySelector('[data-skip]');
      var i = 0;
      function render() {
        slides.forEach(function (s, n) { s.classList.toggle('hidden', n !== i); });
        dots.forEach(function (d, n) { d.classList.toggle('on', n === i); });
        if (btnNext) btnNext.textContent = (i === slides.length - 1) ? 'Empezar' : 'Siguiente';
      }
      function done() {
        try { localStorage.setItem('fg_onb_done', '1'); } catch (e) {}
        document.body.style.overflow = '';
        onb.remove();
      }
      if (btnNext) btnNext.addEventListener('click', function () {
        if (i < slides.length - 1) { i++; render(); } else { done(); }
      });
      if (btnSkip) btnSkip.addEventListener('click', done);
      render();
    }
  }

  // ---------- Selector de ciudad ----------
  var cityBtn = document.querySelector('[data-city]');
  var cityMenu = document.querySelector('[data-city-menu]');
  if (cityBtn && cityMenu) {
    cityBtn.addEventListener('click', function (e) {
      e.preventDefault();
      cityMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', function (e) {
      if (!cityBtn.contains(e.target) && !cityMenu.contains(e.target)) cityMenu.classList.add('hidden');
    });
  }

  // ---------- Búsqueda predictiva + historial ----------
  var wrap = document.querySelector('[data-search]');
  if (wrap) {
    var form = wrap.querySelector('form');
    var input = wrap.querySelector('input[name="q"]');
    var box = wrap.querySelector('[data-suggest]');
    var hist = wrap.querySelector('[data-history]');
    var HKEY = 'fg_hist';
    var items = [];
    var active = -1;
    var timer = null;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function getHist() {
      try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) { return []; }
    }
    function setHist(arr) {
      try { localStorage.setItem(HKEY, JSON.stringify(arr.slice(0, 3))); } catch (e) {}
    }
    function pushHist(term) {
      term = (term || '').trim();
      if (term.length < 2) return;
      var arr = getHist().filter(function (t) { return t.toLowerCase() !== term.toLowerCase(); });
      arr.unshift(term);
      setHist(arr);
    }

    function renderHist() {
      var arr = getHist();
      if (!arr.length) { hist.classList.add('hidden'); hist.innerHTML = ''; return; }
      var html = '<span class="h-label">Búsquedas recientes</span>';
      html += arr.map(function (t) {
        return '<span class="h-chip"><a href="/medicamentos?q=' + encodeURIComponent(t) + '">' + esc(t) + '</a>' +
          '<button type="button" data-del="' + esc(t) + '" aria-label="Quitar">&times;</button></span>';
      }).join('');
      hist.innerHTML = html;
      hist.classList.remove('hidden');
    }
    hist && hist.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]');
      if (!b) return;
      e.preventDefault();
      var term = b.getAttribute('data-del');
      setHist(getHist().filter(function (t) { return t !== term; }));
      renderHist();
      input.focus();
    });

    var ICON = {
      medicamento: ['#e7f4ef', '#0a7553', '℞'],
      sintoma: ['#fdeaf3', '#d6459a', '•'],
      servicio: ['#e7f0fe', '#2f73e0', '+'],
    };
    function renderBox() {
      if (!items.length) { box.classList.add('hidden'); box.innerHTML = ''; active = -1; return; }
      box.innerHTML = items.map(function (it, n) {
        var m = ICON[it.tipo] || ICON.medicamento;
        return '<a href="' + esc(it.href) + '" class="s-row' + (n === active ? ' active' : '') + '" data-n="' + n + '">' +
          '<span class="s-ico" style="background:' + m[0] + ';color:' + m[1] + '">' + m[2] + '</span>' +
          '<span class="s-txt"><span class="s-main">' + esc(it.label) + '</span>' +
          (it.sub ? '<span class="s-sub">' + esc(it.sub) + '</span>' : '') + '</span>' +
          '<span class="s-tag">' + esc(it.tipo) + '</span></a>';
      }).join('');
      box.classList.remove('hidden');
      hist.classList.add('hidden');
    }

    function fetchSuggest(q) {
      fetch('/api/sugerencias?q=' + encodeURIComponent(q))
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) {
          if (document.activeElement !== input) return;
          items = Array.isArray(data) ? data : [];
          active = -1;
          renderBox();
        })
        .catch(function () {});
    }

    input.addEventListener('input', function () {
      var q = input.value.trim();
      clearTimeout(timer);
      if (q.length < 2) { items = []; renderBox(); renderHist(); return; }
      timer = setTimeout(function () { fetchSuggest(q); }, 180);
    });

    input.addEventListener('focus', function () {
      if (input.value.trim().length < 2) renderHist();
    });

    input.addEventListener('keydown', function (e) {
      if (box.classList.contains('hidden') || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; renderBox(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; renderBox(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); window.location.href = items[active].href; }
      else if (e.key === 'Escape') { items = []; renderBox(); }
    });

    form.addEventListener('submit', function () { pushHist(input.value); });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) { box.classList.add('hidden'); hist.classList.add('hidden'); }
    });
  }
})();
