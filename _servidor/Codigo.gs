/**
 * Comunidad de Biodanza Studio — el servidor (Google Apps Script pegado a una planilla de Google, gratis, en tu cuenta).
 * La lógica pura está en Logica.gs (se copian los dos archivos al mismo proyecto).
 *
 * Cómo se instala (una sola vez):
 *  1. En Google Drive: «Nuevo» → «Hojas de cálculo de Google». Nombre: «Comunidad Biodanza Studio».
 *  2. En la planilla: «Extensiones» → «Apps Script». Borrá lo que viene y creá dos archivos: «Codigo» (pegá este) y
 *     «Logica» (pegá Logica.gs). Guardá.
 *  3. Engranaje («Configuración del proyecto») → «Propiedades de la secuencia de comandos» → agregá:
 *       CLIENT_ID     el «ID de cliente» de Google para el login (ver README: se crea en Google Cloud)
 *       ADMIN_EMAILS  tu correo (si son varios, separados por coma)
 *       RESPUESTAS_DIRECTAS  (opcional) de entrada las respuestas se publican enseguida, sin esperar tu aprobación
 *                     (las conversaciones nuevas, los archivos y los eventos sí pasan por vos). Con «no», las
 *                     respuestas también esperan tu aprobación.
 *  4. Arriba, elegí la función «iniciar» y tocá «Ejecutar»: crea las pestañas con sus títulos y la carpeta privada de
 *     Drive para los archivos. Google pide permisos (planilla, Drive, conectarse a internet): aceptá.
 *  5. «Implementar» → «Nueva implementación» → engranaje → «Aplicación web». Ejecutar como: «Yo». Quién tiene
 *     acceso: «Cualquier usuario». Copiá la URL (termina en /exec): va en comunidad/js/config.js.
 * Si después cambiás algo acá: «Implementar» → «Gestionar implementaciones» → lápiz → «Nueva versión» → «Implementar»
 * (la URL no cambia).
 *
 * Moderar: en cada pestaña, la columna «estado»: pendiente → aprobado (se ve en la web), rechazado o eliminado (no se
 * ve; nada se borra). Bloquear a alguien: pestaña Usuarios, «bloqueado» = si.
 */

function doGet(e) {
  return responder(atender(e && e.parameter || {}, "GET"));
}

function doPost(e) {
  var d;
  try {
    d = JSON.parse(e && e.postData && e.postData.contents || "{}");
  } catch (err) {
    return responder({ok: false, error: "pedido"});
  }
  return responder(atender(d, "POST"));
}

function atender(d, metodo) {
  try {
    var accion = String(d.accion || "");
    if (accion === "listar") return listar(d);   // (por POST si va con la sesión: así el token no viaja en la URL)
    if (metodo === "GET" && accion === "estado") return {ok: true, servicio: "comunidad de Biodanza Studio", version: 1};
    var u = usuario(d.token);
    if (!u.ok) return u;
    if (accion === "yo") return {ok: true, email: u.email, nombre: u.nombre, admin: u.admin};
    if (metodo === "POST" && accion === "descargar") return descargar(d, u);
    if (metodo === "POST" && accion === "crear") return crear(d, u);
    if (metodo === "POST" && accion === "subir_archivo") return subirArchivo(d, u);
    if (metodo === "POST" && accion === "moderar") return moderar(d, u);
    return {ok: false, error: "accion"};
  } catch (err) {
    console.error(err);
    return {ok: false, error: "servidor"};
  }
}

// ---------------------------------------------------------------- quién es (login de Google)
function usuario(token) {
  if (!token) return {ok: false, error: "sesion"};
  var props = PropertiesService.getScriptProperties();
  var cache = CacheService.getScriptCache();
  var clave = "tok:" + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token))).slice(0, 40);
  var info = cache.get(clave);
  info = info ? JSON.parse(info) : null;
  if (!info) {
    var r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token),
                              {muteHttpExceptions: true});
    if (r.getResponseCode() !== 200) return {ok: false, error: "sesion"};
    info = JSON.parse(r.getContentText());
  }
  var v = revisarToken(info, props.getProperty("CLIENT_ID"), Math.floor(Date.now() / 1000));
  if (!v.ok) return v;
  cache.put(clave, JSON.stringify(info), 600);   // (10 minutos: no se le pregunta a Google en cada pedido)
  var bloqueado = anotarUsuario(v.email, v.nombre);
  if (bloqueado) return {ok: false, error: "bloqueado"};
  v.admin = esAdministrador(v.email, props.getProperty("ADMIN_EMAILS"));
  return v;
}

function anotarUsuario(email, nombre) {   // -> true si está bloqueado
  var h = pestana(USUARIOS.pestana, USUARIOS.columnas);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var filas = h.getDataRange().getValues();
    var ahora = new Date();
    for (var i = 1; i < filas.length; i++) {
      if (String(filas[i][0]).toLowerCase() === email) {
        h.getRange(i + 1, 4).setValue(ahora);
        return String(filas[i][4]).trim().toLowerCase() === "si";
      }
    }
    h.appendRow([email, nombre, ahora, ahora, "no"]);
    return false;
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- leer y escribir
function listar(d) {
  var tipo = String(d.tipo || "");
  if (!tipoValido(tipo) || tipo === "respuestas") return {ok: false, error: "tipo"};
  var email = "", admin = false;
  if (d.token) {   // con sesión: también lo pendiente propio (si el token no vale, igual se ve lo público)
    var u = usuario(d.token);
    if (u.ok) { email = u.email; admin = u.admin; }
  }
  var registros = filasAObjetos(pestana(TIPOS[tipo].pestana, columnasDe(tipo)).getDataRange().getValues());
  var respuestas = filasAObjetos(pestana(TIPOS.respuestas.pestana, columnasDe("respuestas")).getDataRange().getValues())
    .filter(function (r) { return r.tipo_padre === tipo; });
  return {ok: true, tipo: tipo, items: agregarRespuestas(listarVisibles(registros, email, admin), respuestas, email, admin)};
}

function crear(d, u) {
  var tipo = String(d.tipo || "");
  if (tipo === "archivos") return {ok: false, error: "tipo"};   // (los archivos van por subir_archivo)
  var v = validarEnvio(tipo, d.datos);
  if (!v.ok) return v;
  var estado = "pendiente";
  if (tipo === "respuestas") {
    var padre = buscarRegistro(v.datos.tipo_padre, v.datos.id_padre);
    if (!seResponde(v.datos.tipo_padre, padre && padre.registro)) return {ok: false, error: "no_esta"};
    // (decidido por Luis: las respuestas van directo; si alguien molesta, se la pasa a «eliminado» en la planilla)
    if (String(PropertiesService.getScriptProperties().getProperty("RESPUESTAS_DIRECTAS")).toLowerCase() !== "no") {
      estado = "aprobado";
    }
  }
  if (!contarEnvio(u.email)) return {ok: false, error: "limite"};
  var id = guardar(tipo, v.datos, u, estado);
  return {ok: true, id: id, estado: estado};
}

function subirArchivo(d, u) {
  var a = d.archivo || {};
  var bytes;
  try {
    bytes = Utilities.base64Decode(String(a.contenido || ""));
  } catch (err) {
    return {ok: false, error: "archivo"};
  }
  var r = revisarArchivo(a.nombre, a.tipo_mime, bytes.length);   // (el tamaño, el de verdad: no el que dice el navegador)
  if (!r.ok) return r;
  var v = validarEnvio("archivos", {titulo: d.datos && d.datos.titulo, descripcion: d.datos && d.datos.descripcion,
                                    nombre_archivo: nombreSeguro(a.nombre)});
  if (!v.ok) return v;
  if (!contarEnvio(u.email)) return {ok: false, error: "limite"};
  var carpeta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty("CARPETA_ID"));
  var f = carpeta.createFile(Utilities.newBlob(bytes, r.mime, v.datos.nombre_archivo));
  v.datos.tipo_mime = r.mime;
  v.datos.tamano_bytes = bytes.length;
  v.datos.drive_file_id = f.getId();
  var id = guardar("archivos", v.datos, u);
  return {ok: true, id: id, estado: "pendiente"};
}

function descargar(d, u) {
  var reg = buscarRegistro("archivos", String(d.id || ""));
  if (!reg || !(reg.registro.estado === "aprobado" || u.admin)) return {ok: false, error: "no_esta"};
  var blob = DriveApp.getFileById(reg.registro.drive_file_id).getBlob();
  return {ok: true, nombre: reg.registro.nombre_archivo, tipo_mime: reg.registro.tipo_mime,
          contenido: Utilities.base64Encode(blob.getBytes())};
}

function moderar(d, u) {
  if (!u.admin) return {ok: false, error: "permiso"};
  var tipo = String(d.tipo || "");
  if (!tipoValido(tipo)) return {ok: false, error: "tipo"};
  if (!estadoValido(d.estado)) return {ok: false, error: "estado"};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var reg = buscarRegistro(tipo, String(d.id || ""));
    if (!reg) return {ok: false, error: "no_esta"};
    var titulos = reg.titulos;
    reg.hoja.getRange(reg.fila, titulos.indexOf("estado") + 1).setValue(String(d.estado));
    reg.hoja.getRange(reg.fila, titulos.indexOf("fecha_moderacion") + 1).setValue(new Date());
    return {ok: true};
  } finally {
    lock.releaseLock();
  }
}

function guardar(tipo, datos, u, estado) {
  var titulos = columnasDe(tipo);
  var h = pestana(TIPOS[tipo].pestana, titulos);
  var id = nuevoId(tipo.slice(0, 3), Utilities.getUuid());
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var hay = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(String);
    var o = {id: id, fecha_creacion: new Date(), autor_email: u.email, autor_nombre: u.nombre, estado: estado || "pendiente",
             fecha_moderacion: ""};
    Object.keys(datos).forEach(function (k) { o[k] = datos[k]; });
    h.appendRow(objetoAFila(hay, o));
  } finally {
    lock.releaseLock();
  }
  return id;
}

function buscarRegistro(tipo, id) {
  var h = pestana(TIPOS[tipo].pestana, columnasDe(tipo));
  var filas = h.getDataRange().getValues();
  var titulos = filas[0].map(String);
  var col = titulos.indexOf("id");
  for (var i = 1; i < filas.length; i++) {
    if (String(filas[i][col]) === id) {
      return {hoja: h, fila: i + 1, titulos: titulos, registro: filasAObjetos([filas[0], filas[i]])[0]};
    }
  }
  return null;
}

function contarEnvio(email) {   // -> false si ya mandó ENVIOS_POR_HORA en esta hora
  var cache = CacheService.getScriptCache();
  var clave = "env:" + email + ":" + Utilities.formatDate(new Date(), "GMT", "yyyyMMddHH");
  var n = Number(cache.get(clave) || 0);
  if (!dentroDelLimite(n)) return false;
  cache.put(clave, String(n + 1), 3700);
  return true;
}

// ---------------------------------------------------------------- planilla y carpeta
function pestana(nombre, titulos) {   // la pestaña con sus títulos (si falta alguno, se agrega al final)
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var h = libro.getSheetByName(nombre) || libro.insertSheet(nombre);
  if (h.getLastRow() === 0) {
    h.appendRow(titulos);
    h.setFrozenRows(1);
    h.getRange(1, 1, 1, titulos.length).setFontWeight("bold");
    return h;
  }
  var hay = h.getRange(1, 1, 1, Math.max(h.getLastColumn(), 1)).getValues()[0].map(function (x) {
    return String(x).trim();
  });
  var faltan = titulos.filter(function (t) { return hay.indexOf(t) < 0; });
  if (faltan.length) h.getRange(1, hay.length + 1, 1, faltan.length).setValues([faltan]).setFontWeight("bold");
  return h;
}

function iniciar() {   // se ejecuta a mano una vez (y se puede repetir: no borra nada)
  Object.keys(TIPOS).forEach(function (t) { pestana(TIPOS[t].pestana, columnasDe(t)); });
  pestana(USUARIOS.pestana, USUARIOS.columnas);
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("CARPETA_ID");
  var carpeta = null;
  try { carpeta = id ? DriveApp.getFolderById(id) : null; } catch (err) { carpeta = null; }
  if (!carpeta) {
    carpeta = DriveApp.createFolder("Comunidad Biodanza Studio - archivos");   // privada: solo vos
    props.setProperty("CARPETA_ID", carpeta.getId());
  }
  UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=x", {muteHttpExceptions: true});   // (el permiso)
  Logger.log("Listo. Pestañas creadas. Carpeta de archivos: " + carpeta.getName() + ". CLIENT_ID: " +
             (props.getProperty("CLIENT_ID") ? "cargado" : "FALTA") + ". ADMIN_EMAILS: " +
             (props.getProperty("ADMIN_EMAILS") || "FALTA"));
}

function responder(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
