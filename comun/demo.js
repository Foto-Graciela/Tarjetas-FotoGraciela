// CONEC-TA · servidor de prueba (se activa con ?demo en la dirección). Guarda solo en este navegador.
const K = 'conecta-demo';
const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || { t: [], f: {} }; } catch { return { t: [], f: {} }; } };
const esc = db => { try { localStorage.setItem(K, JSON.stringify(db)); } catch { throw new Error('La prueba se llenó: borra tarjetas de prueba'); } };
const tok = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => b.toString(16).padStart(2, '0')).join('');
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const res = t => ({ id: t.id, negocio: t.negocio, estado: t.estado, enviado: t.enviado, token: t.token, visitas: t.visitas, url: 'https://nfc-foto-graciela.web.app/' + t.id + '/', carpeta: '', giro: t.datos.giro || '', logo: t.datos.logo ? t.datos.logo.id : '' });
const CLI = ['negocio', 'giro', 'eslogan', 'descripcion', 'persona', 'puesto', 'enlaces', 'horario', 'direccion', 'wifi', 'queQuiero', 'colores', 'ambiente', 'modo', 'animacion', 'letra', 'musica', 'extra', 'contactoCliente'];

function sube(db, t, b) {
  const id = 'demo-' + tok().slice(0, 10);
  db.f[id] = { tipo: b.tipo, b64: /^image\//.test(b.tipo) && b.b64.length < 2.5e6 ? b.b64 : '' };
  const it = { id, nombre: b.nombre, tipo: b.tipo, tam: Math.round(b.b64.length * .75), nota: b.nota || '' }, d = t.datos;
  if (b.grupo === 'logo') d.logo = it; else if (b.grupo === 'cancion') { d.musica = d.musica || {}; d.musica.archivo = it; }
  else if (b.grupo === 'menu') d.menuPdf = it; else if (b.grupo === 'foto') (d.fotos = d.fotos || []).push(it); else (d.referencias = d.referencias || []).push(it);
}
function quita(t, fid) {
  const d = t.datos, f = l => (l || []).filter(x => x.id !== fid);
  d.referencias = f(d.referencias); d.fotos = f(d.fotos);
  if (d.logo?.id === fid) delete d.logo; if (d.menuPdf?.id === fid) delete d.menuPdf; if (d.musica?.archivo?.id === fid) delete d.musica.archivo;
}

export async function demo(b) {
  await new Promise(r => setTimeout(r, 120));
  const db = lee(), por = id => db.t.find(x => x.id === slug(id)), porT = tk => db.t.find(x => x.token === tk);
  const ok = o => { esc(db); return { ok: true, ...o }; };
  const hay = t => { if (!t) throw new Error('No existe esa tarjeta'); return t; };
  switch (b.a) {
    case 'login': return ok({});
    case 'lista': return ok({ tarjetas: db.t.map(res).reverse() });
    case 'leer': { const t = hay(por(b.id)); return ok({ tarjeta: res(t), datos: t.datos }); }
    case 'crear': { const id = slug(b.id || b.negocio); if (id.length < 3) throw new Error('Pon un nombre o ID de al menos 3 letras'); if (por(id)) throw new Error('Ya existe una tarjeta con el ID "' + id + '"'); const t = { id, negocio: b.negocio, estado: 'borrador', token: tok(), datos: b.datos || {}, enviado: false, visitas: 0 }; db.t.push(t); return ok({ tarjeta: res(t) }); }
    case 'guardar': { const t = hay(por(b.id)), v = t.datos, d = b.datos; ['logo', 'referencias', 'fotos', 'menuPdf'].forEach(k => { if (v[k] !== undefined) d[k] = v[k]; else delete d[k]; }); if (v.musica?.archivo) { d.musica = d.musica || {}; d.musica.archivo = v.musica.archivo; } t.datos = d; t.negocio = d.negocio || t.negocio; return ok({ tarjeta: res(t), datos: d }); }
    case 'estado': { const t = hay(por(b.id)); t.estado = b.estado; return ok({ tarjeta: res(t) }); }
    case 'subir': { const t = hay(por(b.id)); sube(db, t, b); return ok({ datos: t.datos }); }
    case 'quitar': { const t = hay(por(b.id)); quita(t, b.fileId); return ok({ datos: t.datos }); }
    case 'nuevoToken': { const t = hay(por(b.id)); t.token = tok(); return ok({ tarjeta: res(t) }); }
    case 'desbloquear': { const t = hay(por(b.id)); t.enviado = false; if (t.estado === 'recibido') t.estado = 'formulario'; return ok({ tarjeta: res(t) }); }
    case 'borrar': db.t = db.t.filter(x => x.id !== slug(b.id)); return ok({});
    case 'publicar': return ok({ archivos: 0, commit: 'demo' });
    case 'paquete': {
      const t = hay(por(b.id)), JSZip = await cargaZip(), z = new JSZip();
      z.file('PROMPT.txt', b.prompt || ''); z.file('datos.json', JSON.stringify(t.datos, null, 2));
      const b64 = await z.generateAsync({ type: 'base64' }); if (t.estado !== 'publicada') t.estado = 'diseno';
      return ok({ nombre: 'tarjeta-' + t.id + '.zip', b64 });
    }
    case 'f.abrir': {
      const t = porT(b.t); if (!t) throw new Error('Esta liga ya no es válida. Pide una nueva a Foto Estudio Graciela.');
      const p = {}; CLI.forEach(k => { if (t.datos[k] !== undefined) p[k] = t.datos[k]; });
      p.referencias = t.datos.referencias || []; p.fotos = t.datos.fotos || []; p.logo = t.datos.logo || null; p.menuPdf = t.datos.menuPdf || null;
      if (t.estado === 'borrador') t.estado = 'formulario';
      return ok({ id: t.id, enviado: t.enviado, datos: p });
    }
    case 'f.guardar': case 'f.enviar': {
      const t = porT(b.t); if (!t) throw new Error('Esta liga ya no es válida.'); if (t.enviado) throw new Error('Este formulario ya se envió. Si quieres cambiar algo, escríbenos.');
      const can = t.datos.musica?.archivo; CLI.forEach(k => { if (b.datos[k] !== undefined) t.datos[k] = b.datos[k]; });
      if (t.datos.musica && typeof t.datos.musica === 'object') { if (can) t.datos.musica.archivo = can; else delete t.datos.musica.archivo; }
      t.negocio = t.datos.negocio || t.negocio;
      if (b.a === 'f.enviar') { t.enviado = true; t.estado = 'recibido'; }
      return ok({ enviado: b.a === 'f.enviar' });
    }
    case 'f.subir': { const t = porT(b.t); if (!t) throw new Error('Liga inválida'); if (t.enviado) throw new Error('Este formulario ya se envió.'); sube(db, t, b); return ok({ datos: t.datos }); }
    case 'f.quitar': { const t = porT(b.t); if (!t) throw new Error('Liga inválida'); quita(t, b.fileId); return ok({ datos: t.datos }); }
  }
  throw new Error('Acción desconocida');
}

export function demoGet(p) {
  const f = lee().f[p.f];
  if (p.a === 'archivo' && f && f.b64) return { ok: true, tipo: f.tipo, b64: f.b64 };
  throw new Error('Sin miniatura');
}

let zipP;
function cargaZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return zipP ||= new Promise((ok, mal) => { const s = document.createElement('script'); s.src = new URL('./jszip.min.js', import.meta.url).href; s.onload = () => ok(window.JSZip); s.onerror = mal; document.head.appendChild(s); });
}
