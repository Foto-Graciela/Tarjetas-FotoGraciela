/**
 * CONEC-TA · Tarjetas NFC de Foto Estudio Graciela
 * Servidor en Google Apps Script (hoja de cálculo + Google Drive).
 *
 * NO lleva contraseñas dentro. La contraseña del panel se guarda en
 * Propiedades del script → PIN (Configuración del proyecto → Propiedades del script).
 *
 * Hoja "Tarjetas": una fila por tarjeta.
 * Drive: carpeta "Tarjetas NFC Foto Graciela" con una subcarpeta por tarjeta.
 */

var HOJA = 'Tarjetas';
var CARPETA_RAIZ = 'Tarjetas NFC Foto Graciela';
var COLS = ['id', 'negocio', 'estado', 'token', 'datos', 'creado', 'actualizado', 'enviado', 'visitas', 'carpeta'];
var DOMINIO = 'https://nfc-foto-graciela.web.app/';

/* ---------- Entrada ---------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.a === 'pub') return json_(publico_(p.id, p.v === '1'));
    if (p.a === 'vcf') return vcard_(p.id);
    if (p.a === 'archivo') return json_(archivoPublico_(p.id, p.f, p.g === '1'));
    return json_({ ok: true, app: 'CONEC-TA' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents || '{}'); } catch (x) { return json_({ ok: false, error: 'Petición inválida' }); }
  try {
    var a = b.a;
    // Formulario del cliente (con su token)
    if (a === 'f.abrir') return json_(fAbrir_(b));
    if (a === 'f.guardar') return json_(fGuardar_(b, false));
    if (a === 'f.enviar') return json_(fGuardar_(b, true));
    if (a === 'f.subir') return json_(fSubir_(b));
    if (a === 'f.quitar') return json_(fQuitar_(b));
    // Panel (con PIN)
    if (!pinOk_(b.pin)) return json_({ ok: false, error: 'Contraseña incorrecta', pin: true });
    if (a === 'login') return json_({ ok: true });
    if (a === 'lista') return json_(lista_());
    if (a === 'leer') return json_(leer_(b.id));
    if (a === 'crear') return json_(crear_(b));
    if (a === 'guardar') return json_(guardar_(b));
    if (a === 'estado') return json_(cambiarEstado_(b.id, b.estado));
    if (a === 'subir') return json_(subir_(b.id, b));
    if (a === 'quitar') return json_(quitar_(b.id, b.fileId));
    if (a === 'nuevoToken') return json_(nuevoToken_(b.id));
    if (a === 'desbloquear') return json_(desbloquear_(b.id));
    if (a === 'paquete') return json_(paquete_(b.id, b.prompt));
    if (a === 'borrar') return json_(borrar_(b.id));
    if (a === 'publicar') return json_(publicarAhora());
    return json_({ ok: false, error: 'Acción desconocida' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

/* ---------- Utilidades ---------- */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function pinOk_(pin) {
  var real = PropertiesService.getScriptProperties().getProperty('PIN');
  if (!real) throw new Error('Falta poner el PIN en Propiedades del script');
  if (!pin || String(pin).length > 80) return false;
  var a = String(pin), r = String(real), d = a.length ^ r.length;
  for (var i = 0; i < Math.max(a.length, r.length); i++) d |= (a.charCodeAt(i) || 0) ^ (r.charCodeAt(i) || 0);
  return d === 0;
}

function hoja_() {
  var ss = libro_();
  var h = ss.getSheetByName(HOJA);
  if (!h) {
    h = ss.insertSheet(HOJA);
    h.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}

function libro_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('HOJA_ID');
  if (id) return SpreadsheetApp.openById(id);
  var act = null;
  try { act = SpreadsheetApp.getActiveSpreadsheet(); } catch (x) {}
  if (act) { props.setProperty('HOJA_ID', act.getId()); return act; }
  var nuevo = SpreadsheetApp.create('CONEC-TA · Tarjetas NFC');
  DriveApp.getFileById(nuevo.getId()).moveTo(carpetaRaiz_());
  props.setProperty('HOJA_ID', nuevo.getId());
  return nuevo;
}

function carpetaRaiz_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  var it = DriveApp.getFoldersByName(CARPETA_RAIZ);
  var c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RAIZ);
  props.setProperty('CARPETA_ID', c.getId());
  return c;
}

function filas_() {
  var h = hoja_();
  var n = h.getLastRow();
  if (n < 2) return [];
  var v = h.getRange(2, 1, n - 1, COLS.length).getValues();
  return v.map(function (r, i) {
    var o = { _fila: i + 2 };
    COLS.forEach(function (c, j) { o[c] = r[j]; });
    return o;
  });
}

function buscar_(id) {
  id = limpiaId_(id);
  var t = filas_();
  for (var i = 0; i < t.length; i++) if (String(t[i].id) === id) return t[i];
  return null;
}

function buscarToken_(token) {
  if (!token || String(token).length < 16) return null;
  var t = filas_();
  for (var i = 0; i < t.length; i++) if (String(t[i].token) === String(token)) return t[i];
  return null;
}

function escribir_(f) {
  var h = hoja_();
  f.actualizado = new Date();
  var fila = COLS.map(function (c) { return f[c] === undefined ? '' : f[c]; });
  if (f._fila) h.getRange(f._fila, 1, 1, COLS.length).setValues([fila]);
  else { h.appendRow(fila); }
}

function limpiaId_(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

function token_() {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
}

function datos_(f) {
  try { return JSON.parse(f.datos || '{}'); } catch (x) { return {}; }
}

function enviado_(f) { return f.enviado === true || f.enviado === 'TRUE'; }

function carpetaDe_(f) {
  if (f.carpeta) { try { return DriveApp.getFolderById(f.carpeta); } catch (x) {} }
  var c = carpetaRaiz_().createFolder(f.id + ' · ' + (f.negocio || ''));
  f.carpeta = c.getId();
  return c;
}

function resumen_(f) {
  var d = datos_(f);
  return {
    id: f.id, negocio: f.negocio, estado: f.estado || 'borrador', enviado: enviado_(f),
    token: f.token, visitas: Number(f.visitas) || 0,
    creado: f.creado ? new Date(f.creado).toISOString() : '', actualizado: f.actualizado ? new Date(f.actualizado).toISOString() : '',
    url: DOMINIO + f.id + '/', carpeta: f.carpeta ? 'https://drive.google.com/drive/folders/' + f.carpeta : '',
    giro: d.giro || '', logo: d.logo ? d.logo.id : ''
  };
}

/* ---------- Panel ---------- */

function lista_() {
  return { ok: true, tarjetas: filas_().map(resumen_).reverse() };
}

function leer_(id) {
  var f = buscar_(id);
  if (!f) throw new Error('No existe esa tarjeta');
  return { ok: true, tarjeta: resumen_(f), datos: datos_(f) };
}

function crear_(b) {
  var id = limpiaId_(b.id || b.negocio);
  if (!id || id.length < 3) throw new Error('Pon un nombre o ID de al menos 3 letras');
  var reservados = ['panel', 'formulario', 'kit', 'comun', 'apps-script', 'index', 'admin'];
  if (reservados.indexOf(id) >= 0) throw new Error('Ese ID está reservado, usa otro');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (buscar_(id)) throw new Error('Ya existe una tarjeta con el ID "' + id + '"');
    var d = b.datos || {};
    d.negocio = d.negocio || b.negocio || '';
    var f = { id: id, negocio: d.negocio, estado: 'borrador', token: token_(), datos: JSON.stringify(d), creado: new Date(), enviado: false, visitas: 0 };
    carpetaDe_(f);
    escribir_(f);
    return { ok: true, tarjeta: resumen_(buscar_(id)) };
  } finally { lock.releaseLock(); }
}

function guardar_(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var f = buscar_(b.id);
    if (!f) throw new Error('No existe esa tarjeta');
    var viejo = datos_(f), d = b.datos || {};
    // Los archivos solo cambian con subir/quitar: se conservan los del servidor
    ['logo', 'referencias', 'fotos', 'menuPdf'].forEach(function (k) { if (viejo[k] !== undefined) d[k] = viejo[k]; else delete d[k]; });
    if (viejo.musica && viejo.musica.archivo) { d.musica = d.musica || {}; d.musica.archivo = viejo.musica.archivo; }
    else if (d.musica) delete d.musica.archivo;
    var txt = JSON.stringify(d);
    if (txt.length > 45000) throw new Error('Demasiado texto en la tarjeta');
    f.datos = txt;
    f.negocio = d.negocio || f.negocio;
    escribir_(f);
    return { ok: true, tarjeta: resumen_(f), datos: d };
  } finally { lock.releaseLock(); }
}

function cambiarEstado_(id, estado) {
  var ok = ['borrador', 'formulario', 'recibido', 'diseno', 'publicada', 'pausada'];
  if (ok.indexOf(estado) < 0) throw new Error('Estado inválido');
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  f.estado = estado; escribir_(f);
  return { ok: true, tarjeta: resumen_(f) };
}

function nuevoToken_(id) {
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  f.token = token_(); escribir_(f);
  return { ok: true, tarjeta: resumen_(f) };
}

function desbloquear_(id) {
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  f.enviado = false; if (f.estado === 'recibido') f.estado = 'formulario'; escribir_(f);
  return { ok: true, tarjeta: resumen_(f) };
}

function borrar_(id) {
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  if (f.carpeta) { try { DriveApp.getFolderById(f.carpeta).setTrashed(true); } catch (x) {} }
  hoja_().deleteRow(f._fila);
  return { ok: true };
}

/* ---------- Archivos ---------- */

var TIPOS_OK = /^(image\/(jpeg|png|webp|gif|heic|heif)|audio\/(mpeg|mp3|mp4|x-m4a|m4a|aac|wav|x-wav|ogg)|application\/pdf)$/;

function guardaArchivo_(f, b) {
  var tipo = String(b.tipo || '');
  if (!TIPOS_OK.test(tipo)) throw new Error('Tipo de archivo no permitido: ' + tipo);
  var bytes = Utilities.base64Decode(String(b.b64 || ''));
  if (bytes.length > 25 * 1024 * 1024) throw new Error('El archivo pesa más de 25 MB');
  var grupo = ['logo', 'referencia', 'cancion', 'foto', 'menu'].indexOf(b.grupo) >= 0 ? b.grupo : 'referencia';
  if (grupo === 'cancion' && !/^audio\//.test(tipo)) throw new Error('La canción debe ser un archivo de audio');
  if ((grupo === 'logo' || grupo === 'referencia' || grupo === 'foto') && !/^image\//.test(tipo)) throw new Error('Debe ser una imagen');
  var d = datos_(f);
  if (grupo === 'foto' && (d.fotos || []).length >= 12) throw new Error('Máximo 12 fotos');
  if (grupo === 'referencia' && (d.referencias || []).length >= 15) throw new Error('Máximo 15 referencias');
  var limpio = String(b.nombre || 'archivo').replace(/[^\w.\- ]+/g, '').slice(-60) || 'archivo';
  var archivo = carpetaDe_(f).createFile(Utilities.newBlob(bytes, tipo, grupo + '-' + Date.now() + '-' + limpio));
  var item = { id: archivo.getId(), nombre: limpio, tipo: tipo, tam: bytes.length, nota: String(b.nota || '').slice(0, 300) };
  var reemplaza = function (viejo) { if (viejo && viejo.id) { try { DriveApp.getFileById(viejo.id).setTrashed(true); } catch (x) {} } };
  if (grupo === 'logo') { reemplaza(d.logo); d.logo = item; }
  else if (grupo === 'cancion') { d.musica = d.musica || {}; reemplaza(d.musica.archivo); d.musica.archivo = item; }
  else if (grupo === 'menu') { reemplaza(d.menuPdf); d.menuPdf = item; }
  else if (grupo === 'foto') { d.fotos = d.fotos || []; d.fotos.push(item); }
  else { d.referencias = d.referencias || []; d.referencias.push(item); }
  f.datos = JSON.stringify(d);
  escribir_(f);
  return { ok: true, archivo: item, datos: d };
}

function quitaArchivo_(f, fileId) {
  var d = datos_(f);
  var fuera = function (l) { return (l || []).filter(function (x) { return x.id !== fileId; }); };
  d.referencias = fuera(d.referencias);
  d.fotos = fuera(d.fotos);
  if (d.logo && d.logo.id === fileId) delete d.logo;
  if (d.menuPdf && d.menuPdf.id === fileId) delete d.menuPdf;
  if (d.musica && d.musica.archivo && d.musica.archivo.id === fileId) delete d.musica.archivo;
  try {
    var a = DriveApp.getFileById(fileId);
    var padres = a.getParents();
    if (padres.hasNext() && padres.next().getId() === f.carpeta) a.setTrashed(true);
  } catch (x) {}
  f.datos = JSON.stringify(d);
  escribir_(f);
  return { ok: true, datos: d };
}

function subir_(id, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
    return guardaArchivo_(f, b);
  } finally { lock.releaseLock(); }
}

function quitar_(id, fileId) {
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  return quitaArchivo_(f, fileId);
}

/** Miniaturas para el panel y el formulario (solo imágenes de la carpeta de esa tarjeta). */
function archivoPublico_(id, fileId, grande) {
  var f = buscar_(id); if (!f) throw new Error('No existe');
  var a = DriveApp.getFileById(fileId);
  var padres = a.getParents();
  if (!padres.hasNext() || padres.next().getId() !== f.carpeta) throw new Error('No permitido');
  var tipo = a.getMimeType();
  if (!/^image\//.test(tipo)) throw new Error('Solo imágenes');
  var bytes = null;
  if (grande && a.getSize() <= 6 * 1024 * 1024) bytes = a.getBlob().getBytes();
  else { try { bytes = a.getThumbnail().getBytes(); tipo = 'image/png'; } catch (x) { bytes = a.getBlob().getBytes(); } }
  if (bytes.length > 6 * 1024 * 1024) throw new Error('Imagen muy pesada');
  return { ok: true, tipo: tipo, b64: Utilities.base64Encode(bytes) };
}

/* ---------- Formulario del cliente ---------- */

var CAMPOS_CLIENTE = ['negocio', 'giro', 'eslogan', 'descripcion', 'persona', 'puesto', 'enlaces', 'horario', 'direccion', 'wifi',
  'queQuiero', 'colores', 'ambiente', 'modo', 'animacion', 'letra', 'musica', 'extra', 'contactoCliente'];

function fAbrir_(b) {
  var f = buscarToken_(b.t);
  if (!f) throw new Error('Esta liga ya no es válida. Pide una nueva a Foto Estudio Graciela.');
  var d = datos_(f);
  var pub = {};
  CAMPOS_CLIENTE.forEach(function (c) { if (d[c] !== undefined) pub[c] = d[c]; });
  pub.referencias = d.referencias || []; pub.fotos = d.fotos || []; pub.logo = d.logo || null; pub.menuPdf = d.menuPdf || null;
  if (f.estado === 'borrador') { f.estado = 'formulario'; escribir_(f); }
  return { ok: true, id: f.id, enviado: enviado_(f), datos: pub };
}

function fGuardar_(b, enviar) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var f = buscarToken_(b.t);
    if (!f) throw new Error('Esta liga ya no es válida.');
    if (enviado_(f)) throw new Error('Este formulario ya se envió. Si quieres cambiar algo, escríbenos.');
    var d = datos_(f), n = b.datos || {};
    var cancion = d.musica && d.musica.archivo;
    CAMPOS_CLIENTE.forEach(function (c) { if (n[c] !== undefined) d[c] = n[c]; });
    if (d.musica && typeof d.musica === 'object') { if (cancion) d.musica.archivo = cancion; else delete d.musica.archivo; }
    var txt = JSON.stringify(d);
    if (txt.length > 45000) throw new Error('Demasiado texto');
    f.datos = txt;
    f.negocio = d.negocio || f.negocio;
    if (enviar) { f.enviado = true; f.estado = 'recibido'; }
    escribir_(f);
    if (enviar) avisar_(f, d);
    return { ok: true, enviado: !!enviar };
  } finally { lock.releaseLock(); }
}

function fSubir_(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var f = buscarToken_(b.t);
    if (!f) throw new Error('Esta liga ya no es válida.');
    if (enviado_(f)) throw new Error('Este formulario ya se envió.');
    return guardaArchivo_(f, b);
  } finally { lock.releaseLock(); }
}

function fQuitar_(b) {
  var f = buscarToken_(b.t);
  if (!f) throw new Error('Esta liga ya no es válida.');
  if (enviado_(f)) throw new Error('Este formulario ya se envió.');
  return quitaArchivo_(f, b.fileId);
}

function avisar_(f, d) {
  var correo = PropertiesService.getScriptProperties().getProperty('CORREO_AVISOS') || Session.getEffectiveUser().getEmail();
  if (!correo) return;
  var l = [];
  l.push('Llegó el formulario de la tarjeta NFC: ' + (d.negocio || f.id));
  l.push('');
  l.push('ID: ' + f.id);
  l.push('Página: ' + DOMINIO + f.id + '/');
  if (f.carpeta) l.push('Carpeta en Drive: https://drive.google.com/drive/folders/' + f.carpeta);
  l.push('');
  l.push('Giro: ' + (d.giro || ''));
  l.push('¿Qué quiere en su página?: ' + (d.queQuiero || ''));
  (d.enlaces || []).forEach(function (e) { l.push('· ' + (e.etiqueta || e.tipo) + ': ' + e.valor); });
  l.push('');
  l.push('Estilo: ' + [d.ambiente, d.modo, d.animacion, d.letra].filter(String).join(' · '));
  l.push('Colores: ' + (d.colores || []).join(', '));
  l.push('Referencias: ' + (d.referencias || []).length + ' imágenes');
  l.push('Canción: ' + ((d.musica && d.musica.archivo) ? d.musica.archivo.nombre : 'no'));
  l.push('');
  l.push('Datos extra para el diseño: ' + (d.extra || '—'));
  l.push('');
  l.push('Abre CONEC-TA para generar el prompt para Claude.');
  try { MailApp.sendEmail(correo, 'CONEC-TA · Formulario recibido · ' + (d.negocio || f.id), l.join('\n')); } catch (x) {}
}

/* ---------- Página pública ---------- */

var CAMPOS_PUBLICOS = ['negocio', 'giro', 'eslogan', 'descripcion', 'persona', 'puesto', 'horario', 'direccion'];

function publico_(id, contarVisita) {
  var f = buscar_(id);
  if (!f) return { ok: false, error: 'No existe' };
  if (f.estado === 'pausada') return { ok: true, pausada: true };
  var d = datos_(f), o = { ok: true, id: f.id };
  CAMPOS_PUBLICOS.forEach(function (c) { if (d[c]) o[c] = d[c]; });
  o.enlaces = (d.enlaces || []).filter(function (e) { return e && e.visible !== false && e.valor; })
    .map(function (e) { return { tipo: e.tipo, valor: e.valor, etiqueta: e.etiqueta || '', mensaje: e.mensaje || '' }; });
  if (d.wifi && d.wifi.mostrar && d.wifi.red) o.wifi = { red: d.wifi.red, clave: d.wifi.clave || '', seguridad: d.wifi.seguridad || 'WPA' };
  o.vcard = d.vcard !== false;
  o.actualizado = f.actualizado ? new Date(f.actualizado).toISOString() : '';
  if (contarVisita) {
    try { hoja_().getRange(f._fila, COLS.indexOf('visitas') + 1).setValue((Number(f.visitas) || 0) + 1); } catch (x) {}
  }
  return o;
}

/* ---------- Contacto (vCard en vivo para iPhone) ---------- */

function vcard_(id) {
  var o = publico_(id, false);
  var esc = function (t) { return String(t || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); };
  var tel = function (v) { var d = String(v).replace(/\D/g, ''); return d.length === 10 ? '52' + d : d; };
  var l = ['BEGIN:VCARD', 'VERSION:3.0'];
  if (!o.ok || o.pausada) { l.push('FN:Foto Estudio Graciela'); l.push('END:VCARD'); }
  else {
    var nombre = o.persona || o.negocio || 'Contacto';
    l.push('FN:' + esc(nombre));
    var p = String(o.persona || '').trim().split(/\s+/);
    l.push('N:' + (o.persona ? esc(p.slice(1).join(' ')) + ';' + esc(p[0]) : ';' + esc(nombre)) + ';;;');
    if (o.negocio) l.push('ORG:' + esc(o.negocio));
    if (o.puesto) l.push('TITLE:' + esc(o.puesto));
    var vistos = {};
    (o.enlaces || []).slice().sort(function (a, b) { return (a.tipo === 'llamar' ? 0 : 1) - (b.tipo === 'llamar' ? 0 : 1); }).forEach(function (e) {
      if (e.tipo === 'llamar' || e.tipo === 'whatsapp') { var n = tel(e.valor); if (n && !vistos[n]) { vistos[n] = 1; l.push('TEL;TYPE=CELL:+' + n); } }
      else if (e.tipo === 'correo') l.push('EMAIL;TYPE=INTERNET:' + String(e.valor).trim());
    });
    if (o.direccion) l.push('ADR;TYPE=WORK:;;' + esc(o.direccion) + ';;;;');
    l.push('URL:' + DOMINIO + o.id + '/');
    if (o.giro) l.push('NOTE:' + esc(o.giro));
    l.push('END:VCARD');
  }
  return ContentService.createTextOutput(l.join('\r\n')).setMimeType(ContentService.MimeType.VCARD);
}

/* ---------- Paquete para Claude ---------- */

function paquete_(id, prompt) {
  var f = buscar_(id); if (!f) throw new Error('No existe esa tarjeta');
  var d = datos_(f);
  var blobs = [];
  var seguro = function (n) { return String(n).replace(/[^\w.\- ]+/g, '_'); };
  var agrega = function (item, carpeta, nuevoNombre) {
    if (!item || !item.id) return;
    try {
      var b = DriveApp.getFileById(item.id).getBlob();
      b.setName(carpeta + '/' + seguro(nuevoNombre || item.nombre));
      blobs.push(b);
    } catch (x) {}
  };
  (d.referencias || []).forEach(function (r, i) { agrega(r, 'referencias', ('0' + (i + 1)).slice(-2) + '-' + r.nombre); });
  (d.fotos || []).forEach(function (r, i) { agrega(r, 'fotos', ('0' + (i + 1)).slice(-2) + '-' + r.nombre); });
  if (d.logo) agrega(d.logo, 'logo', 'logo-' + d.logo.nombre);
  if (d.menuPdf) agrega(d.menuPdf, 'menu', d.menuPdf.nombre);
  if (d.musica && d.musica.archivo) agrega(d.musica.archivo, 'musica', 'cancion-' + d.musica.archivo.nombre);
  blobs.push(Utilities.newBlob(String(prompt || ''), 'text/plain', 'PROMPT.txt'));
  blobs.push(Utilities.newBlob(JSON.stringify(d, null, 2), 'application/json', 'datos.json'));
  var zip = Utilities.zip(blobs, 'tarjeta-' + f.id + '.zip');
  var carpeta = carpetaDe_(f);
  var viejos = carpeta.getFilesByName(zip.getName());
  while (viejos.hasNext()) viejos.next().setTrashed(true);
  var archivo = carpeta.createFile(zip);
  var bytes = zip.getBytes();
  var r = { ok: true, nombre: zip.getName(), drive: 'https://drive.google.com/uc?export=download&id=' + archivo.getId(), tam: bytes.length };
  if (bytes.length < 18 * 1024 * 1024) r.b64 = Utilities.base64Encode(bytes);
  if (['recibido', 'formulario', 'borrador'].indexOf(f.estado) >= 0) { f.estado = 'diseno'; escribir_(f); }
  return r;
}

/* ---------- Instalación (correr una vez a mano) ---------- */

function instalar() {
  hoja_();
  carpetaRaiz_();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PIN')) Logger.log('FALTA: agrega la propiedad PIN con tu contraseña del panel.');
  Logger.log('Hoja: ' + libro_().getUrl());
  Logger.log('Carpeta: ' + carpetaRaiz_().getUrl());
  Logger.log('Listo. Ahora: Implementar → Nueva implementación → Aplicación web.');
}
