# CONEC-TA · instalación (una sola vez)

Páginas públicas: **https://nfc-foto-graciela.web.app/** · Panel: **https://nfc-foto-graciela.web.app/panel/**

El sitio vive dentro del mismo proyecto de Firebase de las invitaciones (`invitaciones-foto-graciela`), así no hay que crear otro proyecto.

## 1. Servidor (Apps Script)
1. Entra a https://script.google.com → **Nuevo proyecto** → nómbralo `CONEC-TA`.
2. Copia los 3 archivos de la carpeta `apps-script/` de este repo: `Codigo.gs`, `Hosting.gs` y `appsscript.json`
   (para ver `appsscript.json`: Configuración del proyecto → marcar "Mostrar el archivo de manifiesto").
3. Configuración del proyecto → **Propiedades del script** → agrega:
   - `PIN` = la contraseña que quieras para el panel.
   - (opcional) `CORREO_AVISOS` = correo donde quieres el aviso cuando un cliente envía el formulario.
4. Ejecuta **`instalar`** (acepta los permisos): crea la hoja "CONEC-TA · Tarjetas NFC" y la carpeta de Drive "Tarjetas NFC Foto Graciela".
5. Publicación: en el Apps Script de la plataforma de invitaciones (Hosting.gs) el sitio `tarjetas` en `HOST_SITIOS`
   (`nfc-foto-graciela`, repo `Foto-Graciela/Tarjetas-FotoGraciela`) se publica con la misma cuenta de servicio cada 10 min.
   Primera vez o con prisa: ejecuta **`publicarTarjetas`** ahí.
6. **Implementar → Nueva implementación → Aplicación web** — Ejecutar como: *Yo* · Quién tiene acceso: *Cualquier usuario*. Copia la URL que termina en `/exec`.

## 2. Conectar el panel
Pega la URL `/exec` en `comun/config.js` (línea `export const API = '';`) y súbelo al repo
(o pásasela a Claude y él lo hace). En ≤10 min queda publicado.

## 3. Usarlo
1. Panel → **Nueva tarjeta** → manda el formulario por WhatsApp (o llénalo tú).
2. Cuando llegue, pestaña **Claude** → Descargar paquete + Copiar prompt → pégalo en Claude con el ZIP.
3. Claude hace la página y la sube. Tú grabas el chip NFC con la liga (pestaña "Formulario y NFC") e imprimes el QR (pestaña "Imagen QR", PNG a 300 dpi para cardPresso).
4. Cambios de teléfono, redes, horario, etc.: se editan en el panel y se ven al instante, sin volver a Claude.

## Probar sin servidor
`https://nfc-foto-graciela.web.app/panel/?demo` — todo funciona guardando solo en ese navegador.

## Lo que NO se publica
`apps-script/`, `INSTALAR.md`, `LEEME.md` y `archivos.txt` no se suben al sitio web (el publicador los salta).
