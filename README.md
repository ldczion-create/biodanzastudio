# biodanzastudio.com

La web de Biodanza Studio (portada) y su comunidad (`comunidad/`). Sitio estático publicado con GitHub Pages.
Notas de trabajo: `CLAUDE.md`.

## Cómo se instala la comunidad (una sola vez)

### 1. El «ID de cliente» de Google (para «Entrar con Google»)

1. Entrá a https://console.cloud.google.com con tu cuenta de Google.
2. Arriba, en el selector de proyectos: **«Nuevo proyecto»**. Nombre: `Biodanza Studio`. Crear y elegirlo.
3. Menú ☰ → **«APIs y servicios»** → **«Pantalla de consentimiento de OAuth»** (puede llamarse «Google Auth
   Platform»). Tocá **«Comenzar»**:
   - Nombre de la app: `Biodanza Studio`. Correo de asistencia: el tuyo.
   - Público: **Externo**. Correo de contacto: el tuyo. Aceptá y **Crear**.
   - En «Público», tocá **«Publicar app»** (pasa a «En producción»). Como solo pide nombre y correo, Google no exige
     revisión.
4. **«Clientes»** (o «Credenciales» → «Crear credenciales») → **«Crear cliente»**:
   - Tipo: **Aplicación web**. Nombre: `Comunidad web`.
   - **Orígenes autorizados de JavaScript**: agregá `https://biodanzastudio.com`.
   - (URIs de redireccionamiento: nada.) **Crear**.
5. Copiá el **ID de cliente** (termina en `.apps.googleusercontent.com`). No es secreto.

### 2. La planilla y el servidor (Apps Script)

1. En Google Drive: **Nuevo → Hojas de cálculo de Google**. Nombre: `Comunidad Biodanza Studio`.
2. En la planilla: **Extensiones → Apps Script**. En el editor:
   - En el archivo `Código.gs` que viene, borrá todo y pegá `_servidor/Codigo.gs`.
   - Con el **+** de «Archivos» → **Secuencia de comandos**, creá `Logica` y pegá `_servidor/Logica.gs`.
   - Guardá (el disquete).
3. **Engranaje (Configuración del proyecto) → Propiedades de la secuencia de comandos → Agregar propiedad**:
   - `CLIENT_ID` = el ID de cliente del paso 1.
   - `ADMIN_EMAILS` = tu correo.
   - Guardá.
4. Volvé al editor (`< >`), elegí la función **`iniciar`** arriba y tocá **Ejecutar**. Google pide permisos (planilla,
   Drive, conectarse a internet): **Revisar permisos** → tu cuenta → «Configuración avanzada» → «Ir a …» → **Permitir**.
   Abajo tiene que decir «Listo. Pestañas creadas…» y en la planilla aparecen las pestañas.
5. **Implementar → Nueva implementación** → engranaje → **Aplicación web**:
   - Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario** (no «con cuenta de Google»).
   - **Implementar** y copiá la **URL de la aplicación web** (termina en `/exec`).
6. Los dos datos (ID de cliente y URL) van en `comunidad/js/config.js`.

Si después cambia el código del servidor: pegarlo de nuevo y **Implementar → Gestionar implementaciones → lápiz →
Versión: Nueva versión → Implementar** (la URL no cambia).

## Moderar

En cada pestaña de la planilla, la columna `estado`: `pendiente` → `aprobado` (se ve en la web), `rechazado` o
`eliminado` (no se ve; nada se borra). Las respuestas se publican solas; si alguna no corresponde, `eliminado`.
Bloquear a alguien: pestaña `Usuarios`, `bloqueado` = `si`. Los archivos subidos quedan en la carpeta privada
«Comunidad Biodanza Studio - archivos» de tu Drive.

## Pruebas

`sh _pruebas/correr.sh` (necesita Google Chrome).
