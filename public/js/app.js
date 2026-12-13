/* FarmaGuinea · interacciones de cliente (onboarding, ciudad) */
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
})();
