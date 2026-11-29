/**
 * CONEC-TA · Publicador a Firebase Hosting
 *
 * Lee archivos.txt del repo de GitHub (rama main) y publica todo en el sitio
 * de Firebase Hosting "nfc-foto-graciela" → https://nfc-foto-graciela.web.app/
 *
 * Usa el sitio dentro del MISMO proyecto de Firebase de las invitaciones
 * (invitaciones-foto-graciela), así no hay que crear otro proyecto.
 *
 * Primera vez: corre crearSitio() y luego publicarAhora().
 * Después: el activador revisarPublicacion (cada 10 min) publica solo cuando hay commits nuevos.
 */

var GH_REPO = 'Foto-Graciela/Tarjetas-FotoGraciela';
var GH_RAMA = 'main';
var FB_PROYECTO = 'invitaciones-foto-graciela';
var FB_SITIO = 'nfc-foto-graciela';
var FB_API = 'https://firebasehosting.googleapis.com/v1beta1/';

function fb_(metodo, ruta, cuerpo) {
  var op = {
    method: metodo, muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
  };
  if (cuerpo !== undefined) op.payload = JSON.stringify(cuerpo);
  var r = UrlFetchApp.fetch(ruta.indexOf('https://') === 0 ? ruta : FB_API + ruta, op);
  var c = r.getResponseCode(), t = r.getContentText();
  if (c >= 300) throw new Error('Firebase ' + c + ': ' + t.slice(0, 500));
  return t ? JSON.parse(t) : {};
}

/** Crea el sitio nfc-foto-graciela dentro del proyecto (una sola vez). */
function crearSitio() {
  try {
    var s = fb_('post', 'projects/' + FB_PROYECTO + '/sites?siteId=' + FB_SITIO, {});
    Logger.log('Sitio creado: ' + s.defaultUrl);
  } catch (e) {
    if (String(e).indexOf('409') >= 0 || String(e).indexOf('ALREADY_EXISTS') >= 0) Logger.log('El sitio ya existía. Todo bien.');
    else throw e;
  }
}

function ultimoCommit_() {
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + GH_REPO + '/commits/' + GH_RAMA,
    { muteHttpExceptions: true, headers: { Accept: 'application/vnd.github+json' } });
  if (r.getResponseCode() !== 200) throw new Error('GitHub ' + r.getResponseCode());
  return JSON.parse(r.getContentText()).sha;
}

/** Activador cada 10 min: publica solo si hay un commit nuevo. */
function revisarPublicacion() {
  var props = PropertiesService.getScriptProperties();
  var sha = ultimoCommit_();
  if (sha === props.getProperty('ULTIMO_PUBLICADO')) return;
  publicar_(sha);
}

/** Publica ya (también lo usa el botón "Publicar ahora" del panel). */
function publicarAhora() {
  var sha = ultimoCommit_();
  var n = publicar_(sha);
  return { ok: true, archivos: n, commit: sha.slice(0, 7) };
}

function publicar_(sha) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error('Ya se está publicando, espera un momento');
  try {
    var base = 'https://raw.githubusercontent.com/' + GH_REPO + '/' + sha + '/';
    var lista = UrlFetchApp.fetch(base + 'archivos.txt').getContentText().split('\n')
      .map(function (l) { var p = l.split('\t'); return p.length > 1 ? p[1].trim() : p[0].trim(); })
      .filter(function (p) { return p && !/^(apps-script\/|\.github\/)|\.gs$|^archivos\.txt$|^LEEME|^INSTALAR/.test(p); });

    // Descarga en lotes y comprime
    var archivos = {}, porHash = {};
    for (var i = 0; i < lista.length; i += 25) {
      var lote = lista.slice(i, i + 25);
      var resp = UrlFetchApp.fetchAll(lote.map(function (p) { return { url: base + encodeURI(p), muteHttpExceptions: true }; }));
      resp.forEach(function (r, j) {
        if (r.getResponseCode() !== 200) throw new Error('No pude bajar ' + lote[j] + ' (' + r.getResponseCode() + ')');
        var gz = Utilities.gzip(r.getBlob());
        var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, gz.getBytes())
          .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
        archivos['/' + lote[j]] = hash;
        porHash[hash] = gz;
      });
    }

    var version = fb_('post', 'sites/' + FB_SITIO + '/versions', {
      config: {
        cleanUrls: false,
        trailingSlashBehavior: 'ADD',
        headers: [
          { glob: '**/*.@(html|json)', headers: { 'Cache-Control': 'no-cache' } },
          { glob: '**/*.@(js|css)', headers: { 'Cache-Control': 'public, max-age=300' } },
          { glob: '**/*.@(jpg|jpeg|png|webp|svg|mp3|m4a|woff2)', headers: { 'Cache-Control': 'public, max-age=86400' } }
        ]
      }
    });
    var pop = fb_('post', version.name + ':populateFiles', { files: archivos });
    (pop.uploadRequiredHashes || []).forEach(function (h) {
      var r = UrlFetchApp.fetch(pop.uploadUrl + '/' + h, {
        method: 'post', contentType: 'application/octet-stream', payload: porHash[h].getBytes(), muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
      });
      if (r.getResponseCode() >= 300) throw new Error('Subida ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
    });
    fb_('patch', version.name + '?update_mask=status', { status: 'FINALIZED' });
    fb_('post', 'sites/' + FB_SITIO + '/releases?versionName=' + encodeURIComponent(version.name), { message: 'commit ' + sha.slice(0, 7) });
    PropertiesService.getScriptProperties().setProperty('ULTIMO_PUBLICADO', sha);
    Logger.log('Publicado ' + lista.length + ' archivos (commit ' + sha.slice(0, 7) + ')');
    return lista.length;
  } finally { lock.releaseLock(); }
}
