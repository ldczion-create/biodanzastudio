// Las llamadas al servidor (Apps Script). Los POST van como text/plain: así el navegador no hace la consulta previa
// (CORS) que Apps Script no contesta. En modo de prueba (sin URL_SCRIPT) contesta con ejemplos guardados acá.
(function () {
  var C = window.COMUNIDAD;
  var prueba = !C.URL_SCRIPT;

  var MENSAJES = {
    sesion: "Tu sesión no es válida. Volvé a entrar con Google.",
    sesion_vencida: "Tu sesión se venció. Volvé a entrar con Google.",
    correo_sin_verificar: "Tu cuenta de Google no tiene el correo verificado.",
    bloqueado: "Tu usuario está bloqueado. Si creés que es un error, escribinos por WhatsApp.",
    limite: "Mandaste muchas cosas en la última hora. Probá de nuevo más tarde.",
    tipo_archivo: "Ese tipo de archivo no se puede subir. Se aceptan PDF, imágenes (png, jpg, webp), texto, Word (.docx) y Excel (.xlsx). Música no.",
    grande: "El archivo pesa más de " + C.MAX_MB + " MB. Probá con uno más liviano.",
    vacio: "El archivo está vacío.",
    fecha: "La fecha no es válida.",
    enlace: "El enlace tiene que empezar con https://",
    falta_titulo: "Falta el título.",
    falta_texto: "Falta el texto.",
    falta_fecha_evento: "Falta la fecha.",
    no_esta: "Eso ya no está disponible.",
    red: "No me pude conectar. Fijate que haya internet y probá de nuevo.",
    servidor: "Algo falló del lado del servidor. Probá de nuevo en un rato."
  };

  function mensaje(codigo) {
    return MENSAJES[codigo] || "No se pudo hacer (" + codigo + ").";
  }

  function pedir(metodo, datos) {
    if (prueba) return Promise.resolve(Prueba.contestar(datos));
    var opciones = metodo === "GET" ? {} : {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"},
                                           body: JSON.stringify(datos)};
    var url = C.URL_SCRIPT + (metodo === "GET" ? "?" + new URLSearchParams(datos).toString() : "");
    return fetch(url, opciones).then(function (r) { return r.json(); }, function () {
      return {ok: false, error: "red"};
    });
  }

  window.Api = {
    prueba: prueba,
    mensaje: mensaje,
    listar: function (tipo, token) {
      return token ? pedir("POST", {accion: "listar", tipo: tipo, token: token}) : pedir("GET", {accion: "listar", tipo: tipo});
    },
    crear: function (tipo, datos, token) { return pedir("POST", {accion: "crear", tipo: tipo, datos: datos, token: token}); },
    subir: function (datos, archivo, token) {
      return pedir("POST", {accion: "subir_archivo", datos: datos, archivo: archivo, token: token});
    },
    descargar: function (id, token) { return pedir("POST", {accion: "descargar", id: id, token: token}); },
    yo: function (token) { return pedir("POST", {accion: "yo", token: token}); }
  };

  // ---- modo de prueba: ejemplos (para ver la página sin servidor)
  var Prueba = {
    items: {
      conversaciones: [
        {id: "con-1", titulo: "¿Cómo ordenan la música para las clases de regresión?", texto: "Yo armé una carpeta " +
         "por nivel pero me cuesta encontrar las canciones más suaves. ¿Usan algún truco en el programa?",
         autor_nombre: "Laura", estado: "aprobado", fecha_creacion: "2026-11-30", respuestas: [
           {id: "res-1", texto: "Yo uso el buscador por ejercicio y miro la columna de energía en «Comprobar curva».",
            autor_nombre: "Martín", estado: "aprobado", fecha_creacion: "2026-12-01"},
           {id: "res-2", texto: "¡Buena idea! Yo además les pongo el ejercicio a todas, así me las sugiere solo.",
            autor_nombre: "Rina", estado: "aprobado", fecha_creacion: "2026-12-02"}]},
        {id: "con-2", titulo: "Poder exportar la clase a Spotify", texto: "Estaría bueno armar una lista con las " +
         "canciones de la clase para escucharla en el celular.", autor_nombre: "Martín", estado: "aprobado",
         fecha_creacion: "2026-11-25", respuestas: []}
      ],
      archivos: [
        {id: "arc-1", titulo: "Planilla para importar clases", descripcion: "El modelo de Excel para traer tus clases " +
         "anteriores al programa.", nombre_archivo: "importar_clases.xlsx", tipo_mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
         tamano_bytes: 18432, autor_nombre: "Luis", estado: "aprobado", fecha_creacion: "2026-11-27", respuestas: [
           {id: "res-3", texto: "¡Gracias! Me sirvió para cargar tres años de clases.", autor_nombre: "Laura",
            estado: "aprobado", fecha_creacion: "2026-11-28"}]},
        {id: "arc-2", titulo: "Consignas de la curva", descripcion: "Un resumen de una página para tener a mano.",
         nombre_archivo: "consignas.pdf", tipo_mime: "application/pdf", tamano_bytes: 240000, autor_nombre: "Laura",
         estado: "aprobado", fecha_creacion: "2026-11-20", respuestas: []}
      ],
      eventos: [
        {id: "eve-1", titulo: "Encuentro de facilitadores en Montevideo", texto: "Una tarde para compartir música y " +
         "experiencias de clase. Traé tus dudas sobre el programa.", fecha_evento: "2027-01-16", lugar: "Centro Cultural, Montevideo",
         enlace: "https://biodanzastudio.com", autor_nombre: "Luis", estado: "aprobado", fecha_creacion: "2026-12-01", respuestas: []},
        {id: "eve-2", titulo: "Taller de Biodanza y música brasileña", texto: "Dos días de vivencias.", fecha_evento: "2027-02-06",
         lugar: "Rosario", enlace: "", autor_nombre: "Rina", estado: "aprobado", fecha_creacion: "2026-11-28", respuestas: []}
      ],
      errores: [
        {id: "err-1", titulo: "No encuentra mi carpeta de música en el disco externo", texto: "Cuando desconecto el disco " +
         "y lo vuelvo a conectar, el programa me pide la carpeta de nuevo.", version_programa: "1.0",
         sistema_operativo: "Windows 11", autor_nombre: "Rina", estado: "aprobado", fecha_creacion: "2026-11-29", respuestas: [
           {id: "res-4", texto: "Fijate que el disco tome siempre la misma letra (E:). En Windows se cambia en «Administración de discos».",
            autor_nombre: "Luis", estado: "aprobado", fecha_creacion: "2026-11-29"}]}
      ]
    },
    contestar: function (d) {
      if (d.accion === "listar") {
        var lista = (Prueba.items[d.tipo] || []).slice();
        if (d.token && d.tipo === "conversaciones") {
          lista.unshift({id: "con-9", titulo: "Atajo para pasar a la canción siguiente", texto: "En el modo clase.",
                         autor_nombre: "Vos", estado: "pendiente", fecha_creacion: "2026-12-03", respuestas: []});
        }
        return {ok: true, items: lista};
      }
      if (d.accion === "yo") return {ok: true, email: "vos@gmail.com", nombre: "Vos", admin: false};
      if (d.accion === "crear" && d.tipo === "respuestas") return {ok: true, id: "nuevo", estado: "aprobado"};
      if (d.accion === "crear" || d.accion === "subir_archivo") return {ok: true, id: "nuevo", estado: "pendiente"};
      if (d.accion === "descargar") return {ok: false, error: "no_esta"};
      return {ok: false, error: "accion"};
    }
  };
})();
