// Lo que se ve: las pestañas, las listas y los formularios. Todo texto que viene de la gente se pone con
// textContent (nunca innerHTML): así nadie puede meter código en la página.
(function () {
  var C = window.COMUNIDAD;

  var SECCIONES = {   // (en el orden de las pestañas)
    conversaciones: {titulo: "Conversaciones", icono: "forum", boton: "Empezar una conversación",
                     intro: "Ideas, preguntas y experiencias entre quienes usan el programa. Respondé dentro de cada tema.",
                     vacio: "Todavía no hay conversaciones. ¡Empezá la primera!"},
    archivos: {titulo: "Archivos", icono: "folder_shared", boton: "Compartir un archivo",
               intro: "Planillas, guías y consignas para compartir. Música no: tiene derechos de autor.",
               vacio: "Todavía no hay archivos."},
    eventos: {titulo: "Eventos", icono: "event", boton: "Proponer un evento",
              intro: "Encuentros, talleres y clases abiertas de la comunidad.", vacio: "Todavía no hay eventos."},
    errores: {titulo: "Ayuda", icono: "support", boton: "Contar un problema",
              intro: "Si algo no anda, contalo acá con tus palabras. (Desde el programa también podés usar ☰ → Ayuda → Avisar un problema.)",
              vacio: "No hay consultas publicadas."}
  };
  var CAMPOS = {
    eventos: [["titulo", "Nombre del evento", "text", true], ["fecha_evento", "Fecha", "date", true],
              ["lugar", "Lugar", "text", false], ["enlace", "Enlace (inscripción o más información)", "url", false],
              ["texto", "Descripción", "area", false]],
    conversaciones: [["titulo", "El tema, en pocas palabras", "text", true], ["texto", "Contá lo que quieras compartir o preguntar", "area", true]],
    errores: [["titulo", "¿Qué pasa?", "text", true], ["texto", "Contalo con detalle: qué hacías y qué apareció", "area", true],
              ["version_programa", "Versión del programa (☰ → Ayuda → Acerca de)", "text", false],
              ["sistema_operativo", "Tu computadora", "select", false, ["", "Windows", "Mac", "Linux"]]],
    archivos: [["titulo", "Título", "text", true], ["descripcion", "¿Qué es? (opcional)", "area", false],
               ["archivo", "Archivo (hasta " + C.MAX_MB + " MB)", "file", true]]
  };
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  var actual = "conversaciones";
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined && texto !== null) e.textContent = String(texto);
    return e;
  }
  function icono(nombre) { var i = el("span", "material-icons", nombre); i.setAttribute("aria-hidden", "true"); return i; }
  function fechaCorta(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? +m[3] + " " + MESES[+m[2] - 1] + " " + m[1] : "";
  }
  function peso(b) {
    b = Number(b) || 0;
    return b > 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  }

  // ---- la lista de cada sección
  function tarjeta(tipo, it) {
    var t = el("article", "item" + (it.estado === "pendiente" ? " pendiente" : ""));
    if (tipo === "eventos") {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(it.fecha_evento || "");
      var f = el("div", "fecha");
      f.append(el("span", "dia", m ? +m[3] : "?"), el("span", "mes", m ? MESES[+m[2] - 1] : ""));
      t.append(f);
    }
    var c = el("div", "cuerpo");
    if (it.estado === "pendiente") c.append(el("span", "etiqueta", "Pendiente de revisión: solo lo ves vos"));
    c.append(el("h3", "", it.titulo));
    if (tipo === "eventos" && it.lugar) {
      var l = el("p", "dato"); l.append(icono("place"), document.createTextNode(it.lugar)); c.append(l);
    }
    if (it.texto || it.descripcion) c.append(el("p", "texto", it.texto || it.descripcion));
    if (tipo === "errores" && (it.version_programa || it.sistema_operativo)) {
      c.append(el("p", "dato", [it.sistema_operativo, it.version_programa && "versión " + it.version_programa]
        .filter(Boolean).join(" · ")));
    }
    var pie = el("p", "pie-item", (it.autor_nombre || "Alguien") + " · " + fechaCorta(it.fecha_creacion));
    c.append(pie);
    var acciones = el("div", "acciones");
    if (tipo === "eventos" && /^https?:\/\//i.test(it.enlace || "")) {
      var a = el("a", "btn ghost chico"); a.href = it.enlace; a.target = "_blank"; a.rel = "noopener nofollow";
      a.append(icono("open_in_new"), document.createTextNode("Más información")); acciones.append(a);
    }
    if (tipo === "archivos") {
      var b = el("button", "btn ghost chico"); b.type = "button";
      b.append(icono("download"), document.createTextNode("Descargar · " + peso(it.tamano_bytes)));
      b.addEventListener("click", function () { descargar(it, b); });
      c.insertBefore(el("p", "dato", it.nombre_archivo), pie);
      acciones.append(b);
    }
    if (acciones.childNodes.length) c.append(acciones);
    if (it.estado === "aprobado" || (it.respuestas || []).length) c.append(respuestas(tipo, it));
    t.append(c);
    return t;
  }

  // ---- las respuestas dentro de cada tarjeta (una charla: las más viejas arriba)
  function respuestas(tipo, it) {
    var caja = el("div", "respuestas");
    var lista = it.respuestas || [];
    if (lista.length) {
      caja.append(el("p", "cuantas", lista.length === 1 ? "1 respuesta" : lista.length + " respuestas"));
      lista.forEach(function (r) {
        var d = el("div", "respuesta" + (r.estado === "pendiente" ? " pendiente" : ""));
        var quien = el("p", "quien-resp", (r.autor_nombre || "Alguien") + " · " + fechaCorta(r.fecha_creacion));
        if (r.estado === "pendiente") quien.append(el("span", "etiqueta", "Pendiente: solo la ves vos"));
        d.append(quien, el("p", "texto", r.texto));
        caja.append(d);
      });
    }
    if (it.estado !== "aprobado") return caja;   // a lo pendiente todavía no se le responde
    var b = el("button", "enlace con-icono"); b.type = "button";
    b.append(icono("reply"), document.createTextNode("Responder"));
    b.addEventListener("click", function () {
      if (!Auth.sesion()) { avisar("Para responder, primero entrá con Google (arriba a la derecha).", true); return; }
      b.hidden = true;
      var f = el("form", "responder");
      var id = "r_" + it.id;
      var lab = el("label", "oculto", "Tu respuesta"); lab.htmlFor = id;
      var area = el("textarea"); area.id = id; area.rows = 3; area.maxLength = 2000; area.required = true;
      area.placeholder = "Escribí tu respuesta…";
      var estado = el("p", "aviso"); estado.setAttribute("role", "status");
      var cancelar = el("button", "btn ghost chico", "Cancelar"); cancelar.type = "button";
      var enviarB = el("button", "btn chico", "Responder"); enviarB.type = "submit";
      var botones = el("div", "form-botones"); botones.append(cancelar, enviarB);
      f.append(lab, area, estado, botones);
      cancelar.addEventListener("click", function () { f.remove(); b.hidden = false; });
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (!area.value.trim()) { estado.className = "aviso error"; estado.textContent = "Escribí algo antes de enviar."; return; }
        enviarB.disabled = true;
        estado.className = "aviso"; estado.textContent = "Enviando…";
        Api.crear("respuestas", {tipo_padre: tipo, id_padre: it.id, texto: area.value}, Auth.token()).then(function (r) {
          enviarB.disabled = false;
          if (!r.ok) { estado.className = "aviso error"; estado.textContent = Api.mensaje(r.error); return; }
          avisar(r.estado === "aprobado" ? "¡Listo! Tu respuesta ya está publicada."
                                         : "¡Gracias! Tu respuesta aparece para todos cuando la revisemos. Mientras tanto la ves vos.");
          cargar(tipo);
        });
      });
      caja.append(f);
      area.focus();
    });
    caja.append(b);
    return caja;
  }

  function cargar(tipo) {
    var lista = $("lista");
    lista.replaceChildren(el("p", "aviso", "Cargando…"));
    lista.setAttribute("aria-busy", "true");
    Api.listar(tipo, Auth.token()).then(function (r) {
      if (tipo !== actual) return;
      lista.removeAttribute("aria-busy");
      if (!r.ok) { lista.replaceChildren(el("p", "aviso error", Api.mensaje(r.error))); return; }
      var items = r.items || [];
      if (tipo === "eventos") {   // los que vienen primero (los pasados, al final)
        var hoy = new Date().toISOString().slice(0, 10);
        items.sort(function (a, b) {
          var pa = a.fecha_evento < hoy, pb = b.fecha_evento < hoy;
          return pa !== pb ? (pa ? 1 : -1) : String(a.fecha_evento).localeCompare(String(b.fecha_evento)) * (pa ? -1 : 1);
        });
      }
      lista.replaceChildren.apply(lista, items.length ? items.map(function (it) { return tarjeta(tipo, it); })
                                                      : [el("p", "aviso", SECCIONES[tipo].vacio)]);
    });
  }

  function mostrar(tipo) {
    actual = tipo;
    document.querySelectorAll(".pestanas button").forEach(function (b) {
      var si = b.dataset.tipo === tipo;
      b.setAttribute("aria-selected", si);
      b.tabIndex = si ? 0 : -1;
    });
    $("intro").textContent = SECCIONES[tipo].intro;
    var nuevo = $("nuevo");
    nuevo.replaceChildren(icono("add"), document.createTextNode(SECCIONES[tipo].boton));
    try { history.replaceState(null, "", "#" + tipo); } catch (e) { /* (file://) */ }
    cargar(tipo);
  }

  // ---- formularios
  function abrirFormulario() {
    if (!Auth.sesion()) { avisar("Para publicar, primero entrá con Google (arriba a la derecha).", true); return; }
    var d = $("formulario"), f = $("campos");
    $("form-titulo").textContent = SECCIONES[actual].boton;
    $("form-estado").textContent = "";
    f.replaceChildren();
    CAMPOS[actual].forEach(function (c) {
      var id = "c_" + c[0], fila = el("div", "campo");
      var lab = el("label", "", c[1] + (c[3] ? "" : "")); lab.htmlFor = id;
      var inp;
      if (c[2] === "area") { inp = el("textarea"); inp.rows = 5; }
      else if (c[2] === "select") {
        inp = el("select");
        c[4].forEach(function (o) { var op = el("option", "", o || "Elegí…"); op.value = o; inp.append(op); });
      } else {
        inp = el("input"); inp.type = c[2];
        if (c[2] === "file") inp.accept = ".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx";
      }
      inp.id = id; inp.name = c[0]; inp.required = !!c[3];
      if (c[0] === "titulo") inp.maxLength = 120;
      fila.append(lab, inp);
      f.append(fila);
    });
    d.showModal();
    var primero = f.querySelector("input,textarea,select");
    if (primero) primero.focus();
  }

  function enviar(ev) {
    ev.preventDefault();
    var form = ev.target, estado = $("form-estado"), boton = $("form-enviar");
    var datos = {};
    CAMPOS[actual].forEach(function (c) { if (c[2] !== "file") datos[c[0]] = form.elements[c[0]].value; });
    boton.disabled = true;
    estado.className = "aviso";
    estado.textContent = "Enviando…";
    var tipo = actual;
    var listo = function (r) {
      boton.disabled = false;
      if (!r.ok) { estado.className = "aviso error"; estado.textContent = Api.mensaje(r.error); return; }
      $("formulario").close();
      avisar("¡Gracias! Lo vamos a revisar y, cuando esté aprobado, lo ve todo el mundo. Mientras tanto lo ves vos, marcado como pendiente.");
      cargar(tipo);
    };
    if (tipo !== "archivos") { Api.crear(tipo, datos, Auth.token()).then(listo); return; }
    var archivo = form.elements.archivo.files[0];
    if (archivo.size > C.MAX_MB * 1048576) { listo({ok: false, error: "grande"}); return; }
    var lector = new FileReader();
    lector.onload = function () {
      var base64 = String(lector.result).split(",")[1] || "";
      estado.textContent = "Subiendo " + archivo.name + "…";
      Api.subir({titulo: datos.titulo, descripcion: datos.descripcion},
                {nombre: archivo.name, tipo_mime: archivo.type, contenido: base64}, Auth.token()).then(listo);
    };
    lector.onerror = function () { listo({ok: false, error: "archivo"}); };
    lector.readAsDataURL(archivo);
  }

  function descargar(it, boton) {
    if (!Auth.sesion()) { avisar("Para descargar archivos, primero entrá con Google (arriba a la derecha).", true); return; }
    boton.disabled = true;
    Api.descargar(it.id, Auth.token()).then(function (r) {
      boton.disabled = false;
      if (!r.ok) { avisar(Api.mensaje(r.error), true); return; }
      var bytes = Uint8Array.from(atob(r.contenido), function (ch) { return ch.charCodeAt(0); });
      var url = URL.createObjectURL(new Blob([bytes], {type: r.tipo_mime}));
      var a = el("a"); a.href = url; a.download = r.nombre; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    });
  }

  function avisar(texto, error) {
    var a = $("cartel");
    a.textContent = texto;
    a.className = "cartel" + (error ? " error" : "");
    a.hidden = false;
    clearTimeout(avisar.t);
    avisar.t = setTimeout(function () { a.hidden = true; }, 7000);
  }

  // ---- la sesión, arriba a la derecha
  function pintarSesion(s) {
    var lugar = $("sesion");
    if (!s) { Auth.boton(lugar); return; }
    var n = el("span", "quien"); n.append(icono("account_circle"), document.createTextNode(s.nombre || s.email));
    var b = el("button", "enlace", "Salir"); b.type = "button";
    b.addEventListener("click", Auth.salir);
    lugar.replaceChildren(n, b);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (Api.prueba) $("modo-prueba").hidden = false;
    document.querySelectorAll(".pestanas button").forEach(function (b) {
      b.addEventListener("click", function () { mostrar(b.dataset.tipo); });
      b.addEventListener("keydown", function (e) {   // flechas entre pestañas
        var bs = Array.prototype.slice.call(document.querySelectorAll(".pestanas button"));
        var i = bs.indexOf(b) + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0);
        if (i !== bs.indexOf(b) && bs[i]) { bs[i].focus(); mostrar(bs[i].dataset.tipo); }
      });
    });
    $("nuevo").addEventListener("click", abrirFormulario);
    $("form").addEventListener("submit", enviar);
    $("form-cancelar").addEventListener("click", function () { $("formulario").close(); });
    Auth.alCambiar(function (s) { pintarSesion(s); cargar(actual); });
    pintarSesion(Auth.sesion());
    var pedido = (location.hash || "").slice(1);
    mostrar(SECCIONES[pedido] ? pedido : "conversaciones");
  });
})();
