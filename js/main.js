// La portada: menú del celular, descarga según el sistema, la curva de ejemplo que se toca, capturas en
// grande y aparición al bajar.
(function () {
  // menú del celular
  var burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  burger.addEventListener('click', function () { var o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') menu.classList.remove('open'); });

  // descarga según el sistema (los mismos instaladores de siempre)
  var B = "https://github.com/ldczion-create/catalogo-musica-descargas/releases/download/v1.0/";
  var L = {Windows: B + "BiodanzaStudio-1.0-Windows.exe", Mac: B + "BiodanzaStudio-1.0-Mac.dmg", Linux: B + "BiodanzaStudio-1.0-Linux.deb"};
  var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "") + " " + navigator.userAgent;
  var os = /Win/i.test(p) ? "Windows" : (/iPhone|iPad|Android/i.test(p) ? null : (/Mac/i.test(p) ? "Mac" : (/Linux|X11/i.test(p) ? "Linux" : null)));
  document.querySelectorAll('[data-descarga]').forEach(function (a) {
    if (os) { a.href = L[os]; a.querySelector('.txt').textContent = "Descargar para " + os; }
    else { a.href = "#precio"; a.querySelector('.txt').textContent = "Probar 30 días gratis"; }
  });
  document.querySelectorAll('[data-otros]').forEach(function (el) {
    var partes = [];
    for (var k in L) if (k !== os) partes.push('<a href="' + L[k] + '">' + k + '</a>');
    el.innerHTML = (os ? "También para " : "Para ") + partes.join(" y ") + ".";
  });

  // cómo instalarlo: el de tu computadora (Mac, Windows o Linux); en el celular, Windows (con los botones se cambia)
  var pestanasSO = document.querySelectorAll('.sistemas button');
  function mostrarSO(so) {
    pestanasSO.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.so === so); });
    document.querySelectorAll('.so').forEach(function (d) { d.hidden = d.dataset.so !== so; });
  }
  pestanasSO.forEach(function (b) { b.addEventListener('click', function () { mostrarSO(b.dataset.so); }); });
  mostrarSO(os === "Mac" ? "mac" : os === "Linux" ? "linux" : "windows");

  // la curva de ejemplo: tocar un punto muestra su ejercicio
  var D = [[1, "Ronda de iniciación", "É D'Oxum · Branka", "2,9 · Medio", "Sobre la curva."],
           [2, "Caminar sueltos", "Saudade · Cesaria Evora", "4,0 · Activo", "Sobre la curva."],
           [3, "Sincronización rítmica melódica", "Manhe Joana · Cordas do Sol", "4,1 · Activo", "Algo más calmo que la curva."],
           [4, "Resonancia rítmica", "Sorron Rensode · Cordas do Sol", "4,4 · Activo", "Algo más calmo que la curva."],
           [5, "Liberación del movimiento", "Love Anthem · Ibrahim Maalouf", "5,5 · Activación", "El punto más alto de la clase."],
           [6, "Danza de levedad", "Dreamland · Alexis Ffrench", "3,8 · Activo", "Algo más activo que la curva."],
           [7, "Entrega rítmica", "Tsie · Serankure Music Arts", "4,1 · Activo", "Sube en la bajada."],
           [8, "Descanso en el piso", "Translucent Shadows · Coyote Oldman", "1,6 · Regresivo", "Cerca de la curva."],
           [9, "Fluidez", "Owls · Ebb y flod", "1,7 · Regresivo", "Cerca de la curva."],
           [10, "Encuentros afectivos", "Sometimes · Goldmund", "3,8 · Activo", "Más activo que la curva."],
           [11, "Encuentros afectivos", "Mirror Lake · Angus Macrae", "3,9 · Activo", "Algo más activo que la curva."],
           [12, "Ronda final", "Como Viene Se Va · Alex Ferreira", "5,1 · Activación", "Termina arriba."]];
  var puntos = document.querySelectorAll('.punto');
  puntos.forEach(function (b) {
    b.addEventListener('click', function () {
      var d = D[+b.dataset.i];
      puntos.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      ['n', 'ej', 'mus', 'nivel', 'nota'].forEach(function (k, i) { document.getElementById('f-' + k).textContent = d[i]; });
    });
  });

  // capturas en grande (Esc o un clic para cerrar)
  var visor = document.getElementById('visor'), vimg = visor.querySelector('img');
  document.querySelectorAll('.captura a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); vimg.src = a.href; vimg.alt = a.querySelector('img').alt; visor.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  });
  function cerrar() { visor.hidden = true; vimg.src = ''; document.body.style.overflow = ''; }
  visor.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !visor.hidden) cerrar(); });

  // aparición gradual al bajar
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('v'); io.unobserve(e.target); } });
  }, {threshold: .12});
  document.querySelectorAll('.rv').forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
})();

// videos: la imagen hasta que se toca; recién ahí se carga YouTube (más liviano y sin cookies hasta mirar)
document.querySelectorAll('[data-video]').forEach(function (b) {
  b.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.video + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label').replace('Ver el video ', '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    b.replaceWith(f);
    f.focus();
  });
});
