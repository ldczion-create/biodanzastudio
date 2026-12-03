// Entrar con Google (Google Identity Services). El token (ID token) lo valida el servidor en cada pedido; acá solo
// se guarda mientras dura la pestaña (sessionStorage) y se olvida al vencer (1 hora).
(function () {
  var C = window.COMUNIDAD;
  var CLAVE = "comunidad_sesion";
  var oyentes = [];

  function leer() {
    try {
      var s = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
      return s && s.vence > Date.now() ? s : null;
    } catch (e) { return null; }
  }
  function guardar(s) {
    try { s ? sessionStorage.setItem(CLAVE, JSON.stringify(s)) : sessionStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento: dura hasta recargar */ }
    actual = s;
    oyentes.forEach(function (f) { f(s); });
  }
  function datosDelToken(token) {   // (solo para mostrar el nombre: el servidor es el que lo comprueba)
    try {
      var p = JSON.parse(decodeURIComponent(escape(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))));
      return {nombre: p.given_name || p.name || p.email, email: p.email, vence: p.exp * 1000};
    } catch (e) { return {nombre: "", email: "", vence: Date.now() + 3600000}; }
  }

  var actual = leer();

  window.Auth = {
    sesion: function () { return actual && actual.vence > Date.now() ? actual : null; },
    token: function () { var s = Auth.sesion(); return s ? s.token : ""; },
    alCambiar: function (f) { oyentes.push(f); },
    salir: function () {
      if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
      guardar(null);
    },
    // pone el botón «Acceder con Google» en el lugar indicado
    boton: function (lugar) {
      if (!C.URL_SCRIPT || !C.CLIENT_ID) {   // modo de prueba: un botón de mentira
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn ghost chico";
        b.textContent = "Entrar con Google (prueba)";
        b.addEventListener("click", function () {
          guardar({token: "prueba", nombre: "Vos", email: "vos@gmail.com", vence: Date.now() + 3600000});
        });
        lugar.replaceChildren(b);
        return;
      }
      function poner() {
        google.accounts.id.initialize({client_id: C.CLIENT_ID, callback: function (r) {
          var d = datosDelToken(r.credential);
          guardar({token: r.credential, nombre: d.nombre, email: d.email, vence: d.vence});
        }});
        google.accounts.id.renderButton(lugar, {theme: "outline", size: "medium", text: "signin_with", shape: "pill",
                                                locale: "es"});
      }
      if (window.google && google.accounts) return poner();
      var s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = poner;
      document.head.appendChild(s);
    }
  };
})();
