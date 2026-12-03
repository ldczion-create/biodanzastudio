/**
 * Comunidad de Biodanza Studio — la lógica pura (sin planilla, sin Drive, sin internet): validar lo que llega, quién
 * puede ver qué, los límites y los tipos de archivo. Se copia a Apps Script junto con Codigo.gs (comparten todo).
 * Las pruebas están en _pruebas/logica.html.
 */

// lo que se guarda de cada tipo, además de las columnas comunes
var COMUNES = ["id", "fecha_creacion", "autor_email", "autor_nombre", "estado", "fecha_moderacion"];
var TIPOS = {
  conversaciones: {pestana: "Conversaciones", campos: {titulo: 120, texto: 4000}, obligatorios: ["titulo", "texto"]},
  errores: {pestana: "Errores", campos: {titulo: 120, texto: 4000, version_programa: 20, sistema_operativo: 60},
            obligatorios: ["titulo", "texto"]},
  eventos: {pestana: "Eventos", campos: {titulo: 120, texto: 4000, fecha_evento: 10, lugar: 120, enlace: 300},
            obligatorios: ["titulo", "fecha_evento"]},
  archivos: {pestana: "Archivos", campos: {titulo: 120, descripcion: 2000, nombre_archivo: 150, tipo_mime: 100,
                                           tamano_bytes: 12, drive_file_id: 100},
             obligatorios: ["titulo", "nombre_archivo"]},
  // las respuestas dentro de cada conversación (o evento, archivo, consulta de ayuda): a qué responden y el texto
  respuestas: {pestana: "Respuestas", campos: {tipo_padre: 20, id_padre: 60, texto: 2000},
               obligatorios: ["tipo_padre", "id_padre", "texto"]}
};
var SE_RESPONDEN = ["conversaciones", "errores", "eventos", "archivos"];
var USUARIOS = {pestana: "Usuarios", columnas: ["email", "nombre", "primer_ingreso", "ultimo_ingreso", "bloqueado"]};
var ESTADOS = ["pendiente", "aprobado", "rechazado", "eliminado"];

var MAX_BYTES = 10 * 1024 * 1024;   // 10 MB por archivo
var ENVIOS_POR_HORA = 10;           // por usuario (todo lo que crea: textos y archivos)
// extensión -> tipos MIME aceptados (el navegador a veces manda uno vacío o genérico: se usa el de la extensión)
var PERMITIDOS = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"],
  txt: ["text/plain"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]
};

function columnasDe(tipo) {
  return COMUNES.concat(Object.keys(TIPOS[tipo].campos));
}

function tipoValido(tipo) {
  return Object.prototype.hasOwnProperty.call(TIPOS, String(tipo));
}

// un texto de una línea o de varias, sin caracteres de control raros y cortado al largo máximo
function limpiarTexto(valor, largo, varias) {
  var t = String(valor === undefined || valor === null ? "" : valor);
  t = t.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (!varias) t = t.replace(/\s+/g, " ");
  t = t.trim();
  // (una celda que empieza con = + - @ la planilla la toma como fórmula: se le pone un apóstrofo delante)
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t.slice(0, largo);
}

/** Valida lo que manda la persona para crear algo. -> {ok: true, datos: {...}} o {ok: false, error: "..."} */
function validarEnvio(tipo, entrada) {
  if (!tipoValido(tipo)) return {ok: false, error: "tipo"};
  var def = TIPOS[tipo];
  var datos = {};
  var e = entrada || {};
  Object.keys(def.campos).forEach(function (campo) {
    datos[campo] = limpiarTexto(e[campo], def.campos[campo], campo === "texto" || campo === "descripcion");
  });
  for (var i = 0; i < def.obligatorios.length; i++) {
    if (!datos[def.obligatorios[i]]) return {ok: false, error: "falta_" + def.obligatorios[i]};
  }
  if (tipo === "respuestas" && SE_RESPONDEN.indexOf(datos.tipo_padre) < 0) return {ok: false, error: "tipo"};
  if (tipo === "eventos") {
    if (!fechaValida(datos.fecha_evento)) return {ok: false, error: "fecha"};
    if (datos.enlace && !/^https?:\/\/[^\s]+$/i.test(datos.enlace)) return {ok: false, error: "enlace"};
  }
  return {ok: true, datos: datos};
}

function fechaValida(texto) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || ""));
  if (!m) return false;
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** ¿Se puede subir este archivo? -> {ok: true, mime: "..."} o {ok: false, error: "tipo_archivo" | "grande" | "vacio"} */
function revisarArchivo(nombre, mime, tamano) {
  var n = String(nombre || "");
  var punto = n.lastIndexOf(".");
  var ext = punto > 0 ? n.slice(punto + 1).toLowerCase() : "";
  if (!Object.prototype.hasOwnProperty.call(PERMITIDOS, ext)) return {ok: false, error: "tipo_archivo"};
  var m = String(mime || "").toLowerCase().split(";")[0].trim();
  if (m && m !== "application/octet-stream" && PERMITIDOS[ext].indexOf(m) < 0) return {ok: false, error: "tipo_archivo"};
  var t = Number(tamano);
  if (!(t > 0)) return {ok: false, error: "vacio"};
  if (t > MAX_BYTES) return {ok: false, error: "grande"};
  return {ok: true, mime: PERMITIDOS[ext][0]};
}

/** Un nombre de archivo sin carpetas ni caracteres que molesten (se guarda así en Drive). */
function nombreSeguro(nombre) {
  var n = String(nombre || "").split(/[\\/]/).pop().replace(/[\u0000-\u001F<>:"|?*]/g, "").trim();
  return (n || "archivo").slice(0, 150);
}

/** ¿Esta persona puede ver este registro? Lo aprobado lo ve cualquiera; lo pendiente, quien lo mandó; todo, el admin. */
function puedeVer(registro, email, esAdmin) {
  if (esAdmin) return true;   // (también lo eliminado: para poder recuperarlo)
  if (registro.estado === "aprobado") return true;
  return !!email && registro.estado === "pendiente" &&
         String(registro.autor_email).toLowerCase() === String(email).toLowerCase();
}

/** Lo que se le muestra a cada uno de un registro (el correo del autor nunca sale, salvo al admin). */
function paraMostrar(registro, esAdmin) {
  var r = {};
  Object.keys(registro).forEach(function (k) {
    if (k === "drive_file_id") return;
    if (k === "autor_email" && !esAdmin) return;
    r[k] = registro[k];
  });
  return r;
}

/** Filas de la planilla (con la de títulos primero) -> objetos. */
function filasAObjetos(filas) {
  if (!filas || filas.length < 1) return [];
  var titulos = filas[0].map(function (x) { return String(x).trim(); });
  return filas.slice(1).filter(function (f) { return f.some(function (c) { return c !== "" && c !== null; }); })
    .map(function (f) {
      var o = {};
      titulos.forEach(function (t, i) { if (t) o[t] = f[i] instanceof Date ? f[i].toISOString() : f[i]; });
      return o;
    });
}

/** Un objeto -> una fila en el orden de los títulos de la pestaña. */
function objetoAFila(titulos, objeto) {
  return titulos.map(function (t) { return objeto[t] === undefined ? "" : objeto[t]; });
}

/** Lo que devuelve «listar»: lo que esa persona puede ver, lo más nuevo primero. */
function listarVisibles(registros, email, esAdmin) {
  return registros.filter(function (r) { return puedeVer(r, email, esAdmin); })
    .sort(function (a, b) { return String(b.fecha_creacion).localeCompare(String(a.fecha_creacion)); })
    .map(function (r) { return paraMostrar(r, esAdmin); });
}

/** A cada registro le agrega sus respuestas visibles (las más viejas primero, como una charla). */
function agregarRespuestas(items, respuestas, email, esAdmin) {
  var por = {};
  listarVisibles(respuestas, email, esAdmin).reverse().forEach(function (r) {
    (por[r.id_padre] = por[r.id_padre] || []).push(r);
  });
  return items.map(function (it) {
    var o = {};
    Object.keys(it).forEach(function (k) { o[k] = it[k]; });
    o.respuestas = por[it.id] || [];
    return o;
  });
}

/** ¿Se le puede responder a esto? Solo a lo aprobado (lo pendiente todavía no lo ve nadie más). */
function seResponde(tipoPadre, padre) {
  return SE_RESPONDEN.indexOf(tipoPadre) >= 0 && !!padre && padre.estado === "aprobado";
}

function estadoValido(estado) {
  return ESTADOS.indexOf(String(estado)) >= 0;
}

/** ¿Este correo es administrador? admins: el texto de ADMIN_EMAILS («a@b.com, c@d.com»). */
function esAdministrador(email, admins) {
  if (!email) return false;
  return String(admins || "").toLowerCase().split(/[,;\s]+/).filter(String)
    .indexOf(String(email).toLowerCase()) >= 0;
}

/** El límite de envíos: cuántos lleva en la hora -> si puede mandar otro. */
function dentroDelLimite(cuantos) {
  return (Number(cuantos) || 0) < ENVIOS_POR_HORA;
}

/** Lo que dice Google del token (tokeninfo) -> {ok, email, nombre} o {ok: false, error}. ahora: segundos. */
function revisarToken(info, clientId, ahora) {
  if (!info || !clientId) return {ok: false, error: "sesion"};
  if (String(info.aud) !== String(clientId)) return {ok: false, error: "sesion"};
  if (String(info.iss).replace(/^https:\/\//, "") !== "accounts.google.com") return {ok: false, error: "sesion"};
  if (!(Number(info.exp) > ahora)) return {ok: false, error: "sesion_vencida"};
  if (String(info.email_verified) !== "true") return {ok: false, error: "correo_sin_verificar"};
  var email = String(info.email || "").toLowerCase();
  if (!email) return {ok: false, error: "sesion"};
  return {ok: true, email: email, nombre: limpiarTexto(info.name || email.split("@")[0], 80, false)};
}

/** Un id corto y único para cada registro. */
function nuevoId(prefijo, azar) {
  return prefijo + "-" + String(azar).replace(/[^a-z0-9]/gi, "").slice(0, 12);
}
