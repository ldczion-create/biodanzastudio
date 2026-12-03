# biodanzastudio.com — la web y la comunidad

Sitio estático (HTML + CSS + JS, sin build ni dependencias) publicado con GitHub Pages desde la rama `main`, con
dominio propio `biodanzastudio.com` (archivo `CNAME`; HTTPS forzado). Repositorio: ldczion-create/biodanzastudio.

- **Portada** (`index.html`, `css/estilos.css`, `js/main.js`, `img/`): presenta el programa Biodanza Studio, botón de
  descarga según el sistema, funciones, capturas («Así se ve»), preguntas frecuentes, contacto por WhatsApp.
- **Comunidad** (`comunidad/`): conversaciones (con respuestas), archivos compartidos, eventos y ayuda, con login de Google
  y moderación desde una planilla. Ver «Comunidad» abajo.

## Reglas de trabajo (Luis)

Valen también las de `~/.claude/CLAUDE.md` (sentido común) y las del proyecto del programa
(`~/Proyectos/catalogo-musica/CLAUDE.md`: chat limpio, resumen final en castellano explicando qué se tocó y dónde,
entregables en ~/Downloads y abiertos, nunca /tmp). Además:

- Interfaz en castellano rioplatense (voseo). Respuestas directas.
- Pruebas automáticas para cada cambio de lógica.
- Nunca borrar archivos ni datos sin preguntar. Lo que se «elimina» pasa al estado `eliminado` (recuperable).
- Antes de cambios visuales grandes, una maqueta (captura en ~/Downloads, abierta).
- Commits chicos y claros, solo cuando Luis lo pide; subir (push) también solo cuando lo pide (push = publicar).
- Nada secreto en el repositorio: el repositorio es público por GitHub Pages.

## Diseño (el mismo en todo el sitio)

Desde 2026-12-03 (Luis aprobó la maqueta): la portada combina la propuesta de Mario Celano (portada oscura con la
curva de una clase real que se toca, «Antes, durante y después», «De Pista 03 a…», privacidad, precio) con lo del sitio
anterior (logo, capturas reales con visor, descarga según el sistema, SEO). La Comunidad usa la misma hoja
(`css/estilos.css`) y le suma `comunidad/comunidad.css`.
- Colores (del logo): violeta oscuro `#171331` (fondo de arriba, pie), `#241F47`, violeta `#2E1F7A`, dorado
  `#F2A93B` (botones), crema `#F5F1E8` (fondo), arena `#ECE5D6`, texto `#171331`, gris `#4A4568`.
- Letras: Bricolage Grotesque (títulos) y DM Sans (texto), de Google Fonts. Íconos: Material Icons.
- Capturas del programa: tema **Noche** (combina con la web), 1360×820, webp, sin datos sensibles: «Centro Cultural»
  en lugar del lugar real, Modo clase con la Clase 3 de Rosario.
- Sin el nombre de Luis (no quiere firmarlo) y sin número de precio hasta que lo decida.
- Accesible: contraste 4.5:1, botones y enlaces reales, `label` en cada campo, anda en el celular (sin que la página
  se ensanche: grillas con `minmax(0,1fr)`; el menú pasa al ☰ por debajo de 1020 px).

## Comunidad

Complemento sencillo para ~100 usuarios el primer año (~100 envíos por mes en total). Sin tiempo real: la página
consulta al abrirse o al actualizar. Mantenimiento mínimo: todo se administra desde una planilla de Google.

```
Navegador (comunidad/: HTML + CSS + JS)
      |  fetch (JSON)
      v
Google Apps Script (aplicación web)  --->  Planilla: Conversaciones, Archivos, Eventos, Errores, Respuestas, Usuarios
      +--------------------------------->  Carpeta privada de Google Drive (archivos subidos)
```

Decisiones (2026-12-03):
- Pestañas, en este orden: Conversaciones, Archivos, Eventos, Ayuda. Cada publicación aprobada se puede responder.
- Vive en `biodanzastudio.com/comunidad/`, en este mismo repositorio.
- Lo **aprobado se ve sin entrar**. Para escribir, subir o bajar archivos hay que entrar con Google. Cada usuario ve
  además sus envíos pendientes.
- El «Avisar un problema» del **programa no se toca**: sigue mandando mail con registro y captura (servidor de
  informes del programa). La sección «Errores» de la comunidad es para que la gente cuente problemas con sus palabras.
- Audio no permitido (derechos de autor).

### Datos (una pestaña por tipo)

Comunes: `id`, `fecha_creacion`, `autor_email`, `autor_nombre`, `estado` (`pendiente` | `aprobado` | `rechazado` |
`eliminado`), `fecha_moderacion`.
- Conversaciones: `titulo`, `texto` (antes «Sugerencias»: Luis pidió un nombre más general, para hablar entre ellos).
- Errores (la pestaña «Ayuda» de la página): `titulo`, `texto`, `version_programa`, `sistema_operativo`.
- Eventos: `titulo`, `texto`, `fecha_evento`, `lugar`, `enlace`.
- Archivos: `titulo`, `descripcion`, `nombre_archivo`, `tipo_mime`, `tamano_bytes`, `drive_file_id`.
- Respuestas: `tipo_padre`, `id_padre`, `texto`. Se responde a lo aprobado de cualquier pestaña. Se publican
  enseguida (decidido por Luis); con la propiedad `RESPUESTAS_DIRECTAS` = `no` esperan aprobación como lo demás.
- Usuarios: `email`, `nombre`, `primer_ingreso`, `ultimo_ingreso`, `bloqueado` (`si`/`no`).
Todo entra `pendiente`; la moderación es cambiar `estado` en la planilla (o la acción `moderar`).

### Servidor (`_servidor/`, no se publica: Jekyll ignora las carpetas que empiezan con «_»)

- `Logica.gs`: funciones puras (validaciones, permisos, límites, tipos de archivo). Probadas en `_pruebas/`.
- `Codigo.gs`: endpoints, planilla, Drive, login. Se copian los dos a Apps Script (proyecto pegado a la planilla).
- Endpoints: `listar` (GET público: aprobados; por POST con token, también los pendientes propios), `POST descargar`
  (token, aprobado), `POST crear`, `POST subir_archivo`, `POST moderar` (admin), `POST yo` (quién soy / si soy admin).
- Login: Google Identity Services; el servidor valida el ID token (`tokeninfo`: `aud` = CLIENT_ID, vencimiento,
  correo verificado). Nunca confiar en un correo que mande el navegador sin token.
- Propiedades del script: `CLIENT_ID`, `ADMIN_EMAILS` (separados por coma), `CARPETA_ID` (la crea `iniciar()`).
- Detalles: POST con `Content-Type: text/plain;charset=utf-8` (sin preflight); `LockService` al escribir;
  `CacheService` para el límite (10 envíos por usuario por hora); usuarios `bloqueado = si` rechazados; archivos hasta
  10 MB, en base64, tipo y extensión validados en el servidor (PDF, png, jpg, webp, txt, docx, xlsx); descargas solo a
  través del script. En el navegador, nunca `innerHTML` con texto de usuarios (siempre `textContent`).
- Despliegue: «Ejecutar como: yo», «Acceso: cualquier usuario». Cada cambio: nueva versión de la implementación.

### Pruebas

`_pruebas/logica.html` carga `_servidor/Logica.gs` y prueba las funciones puras; se corre con Chrome sin ventana
(`sh _pruebas/correr.sh`). No hay Node en esta computadora.

### Pasos

1. Planilla y carpeta (`iniciar()`). 2. Backend base (listar, crear, token, estados). 3. Subida y descarga.
4. Moderación. 5. Frontend (maqueta antes). 6. Privacidad y normas, README con la instalación.

### Pendiente de definir con Luis

- Correo de contacto (WhatsApp: 59898382989, el de la portada).
- Texto final de las normas y de la política de privacidad.
