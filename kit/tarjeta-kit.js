// CONEC-TA · kit para las páginas de tarjetas NFC
// Claude diseña cada página; este kit solo da datos y herramientas:
//   import * as fgt from '../kit/tarjeta-kit.js';
//   fgt.conectarTarjeta('mi-id', datos => pintar(datos));   // datos.json al instante + cambios en vivo del panel
//   fgt.enlaces(datos)   → [{ tipo, nombre, etiqueta, href, icono, externo, accion }]
//   fgt.icono('instagram') → '<svg …>'
//   fgt.guardarContacto(datos)   fgt.compartir(datos)   fgt.musica('cancion.mp3')
//   await fgt.qrSvg(texto, { tinta, fondo })
import { API, DOMINIO } from '../comun/config.js';

/* ---------- Tipos de enlace ---------- */

const I = {
  whatsapp: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9.2 8.4c.2-.4.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.3 0 .5-.2.7l-.5.5a6.4 6.4 0 0 0 2.8 2.8l.5-.5c.2-.2.4-.3.7-.2l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.6.3-1.8.4-3.4-.4a8.6 8.6 0 0 1-3.6-3.6c-.8-1.6-.6-2.7-.2-3.3z"/>',
  llamar: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  correo: '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M3 6.5l9 6.5 9-6.5"/>',
  maps: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  resena: '<path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3L2.9 9.4l6.3-.9z"/>',
  web: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>',
  facebook: '<path d="M17 2.5h-2.8A4.7 4.7 0 0 0 9.5 7.2V10H7v3.8h2.5v7.7h3.8v-7.7h2.8l.9-3.8h-3.7V7.5a1 1 0 0 1 1-1H17z"/>',
  tiktok: '<path d="M14 3v11.6a3.6 3.6 0 1 1-3.6-3.6"/><path d="M14 3c.4 2.7 2.3 4.5 5.2 4.7"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
  x: '<path d="M4 4h4.6L20 20h-4.6zM19.6 4l-6.8 7.4M4.4 20l6.8-7.4"/>',
  threads: '<path d="M16.6 11.3c-.4-2.8-2.2-4.3-4.6-4.3-2.8 0-4.7 2-4.7 5s1.9 5 4.9 5c2.4 0 4.1-1.3 4.1-3.1 0-1.7-1.5-2.7-3.6-2.7-1.6 0-2.7.7-2.7 1.9 0 1 .9 1.6 2 1.6 2.3 0 3-2.2 2.8-4.9"/><path d="M19.5 7.5A9 9 0 1 0 20 16"/>',
  linkedin: '<rect x="2.5" y="2.5" width="19" height="19" rx="3"/><path d="M7.5 10v7M7.5 7v.01M11.5 17v-4a2.5 2.5 0 0 1 5 0v4M11.5 10v7"/>',
  telegram: '<path d="M21.5 3.5L2.8 10.6c-.8.3-.8 1.4 0 1.7l4.7 1.7 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.5 4.8 3.5c.6.4 1.4.1 1.6-.6L22.9 4.8c.2-.9-.6-1.6-1.4-1.3z"/><path d="M7.5 14l10-7.5-7 8.7"/>',
  pinterest: '<circle cx="12" cy="12" r="9.5"/><path d="M10.2 20.8l2-8.6"/><path d="M9 14c-.8-.6-1.2-1.5-1.2-2.6 0-2.6 2-4.6 4.6-4.6 2.5 0 4.2 1.7 4.2 4 0 2.8-1.5 4.8-3.5 4.8-1 0-1.6-.6-1.6-1.5"/>',
  spotify: '<circle cx="12" cy="12" r="9.5"/><path d="M7 9.5c3.5-1 7-.7 10 1M7.7 12.8c2.8-.7 5.5-.4 7.8.9M8.4 15.9c2-.5 4-.3 5.6.6"/>',
  menu: '<path d="M7 2.5v19M4.5 2.5v5.5a2.5 2.5 0 0 0 5 0V2.5M17.5 21.5v-19c-2.2 0-4 2.2-4 6v6h4"/>',
  catalogo: '<path d="M6 2.5L3 6.5v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-13l-3-4z"/><path d="M3 6.5h18M16 10.5a4 4 0 0 1-8 0"/>',
  pedidos: '<path d="M16.5 9.4L7.5 4.2M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
  tienda: '<circle cx="9" cy="20.5" r="1.3"/><circle cx="18.5" cy="20.5" r="1.3"/><path d="M1.5 2.5h3.5l2.6 12.4a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6"/>',
  pago: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
  citas: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18M8 14.5h2M14 14.5h2M8 18h2"/>',
  wifi: '<path d="M5 12.6a10 10 0 0 1 14 0M1.5 9a15 15 0 0 1 21 0M8.5 16.1a5 5 0 0 1 7 0"/><circle cx="12" cy="19.8" r=".8" fill="currentColor"/>',
  contacto: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
  compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  horario: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
  otro: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'
};

const soloDig = s => String(s || '').replace(/\D+/g, '');
const tel52 = s => { const d = soloDig(s); return d.length === 10 ? '52' + d : d; };
const usuario = s => String(s || '').trim().replace(/^@+/, '').replace(/\/+$/, '');
const esPlace = s => /^ChIJ[\w-]{10,}$/.test(String(s || '').trim());
const esUrl = s => /^https?:\/\//i.test(String(s || '').trim());
const conHttps = s => { s = String(s || '').trim(); if (!s) return ''; return esUrl(s) ? s : (/^[\w-]+(\.[\w-]+)+/.test(s) ? 'https://' + s : ''); };
const red = (dom, pre = '') => v => esUrl(v) ? v : (/\./.test(v) && !/^@/.test(v) ? conHttps(v) : `https://${dom}/${pre}${encodeURIComponent(usuario(v))}`);

/** Catálogo de tipos. `campo` es la pista para escribirlo. */
export const TIPOS = {
  whatsapp:  { nombre: 'WhatsApp', campo: 'Número a 10 dígitos', url: (v, e) => `https://wa.me/${tel52(v)}${e.mensaje ? '?text=' + encodeURIComponent(e.mensaje) : ''}` },
  llamar:    { nombre: 'Llamar', campo: 'Número a 10 dígitos', url: v => `tel:+${tel52(v)}`, propia: true },
  correo:    { nombre: 'Correo', campo: 'correo@ejemplo.com', url: v => /^[^\s@]+@[^\s@]+$/.test(String(v).trim()) ? `mailto:${String(v).trim()}` : '', propia: true },
  maps:      { nombre: 'Cómo llegar', campo: 'Link de Google Maps, dirección o ID de lugar (ChIJ…)', url: v => esUrl(v) ? v : esPlace(v) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('lugar')}&query_place_id=${v.trim()}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}` },
  resena:    { nombre: 'Déjanos tu calificación en Google', campo: 'ID de lugar de Google (ChIJ…) o link de reseña (g.page/r/…)', url: v => esUrl(v) ? v : esPlace(v) ? `https://search.google.com/local/writereview?placeid=${v.trim()}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}` },
  web:       { nombre: 'Sitio web', campo: 'www.minegocio.com', url: conHttps },
  instagram: { nombre: 'Instagram', campo: '@usuario o link', url: red('instagram.com') },
  facebook:  { nombre: 'Facebook', campo: 'Link de la página', url: red('facebook.com') },
  tiktok:    { nombre: 'TikTok', campo: '@usuario o link', url: red('www.tiktok.com', '@') },
  youtube:   { nombre: 'YouTube', campo: '@canal o link', url: red('www.youtube.com', '@') },
  x:         { nombre: 'X (Twitter)', campo: '@usuario o link', url: red('x.com') },
  threads:   { nombre: 'Threads', campo: '@usuario o link', url: red('www.threads.net', '@') },
  linkedin:  { nombre: 'LinkedIn', campo: 'Link del perfil', url: red('www.linkedin.com/in') },
  telegram:  { nombre: 'Telegram', campo: '@usuario o link', url: red('t.me') },
  pinterest: { nombre: 'Pinterest', campo: '@usuario o link', url: red('www.pinterest.com') },
  spotify:   { nombre: 'Spotify', campo: 'Link', url: conHttps },
  menu:      { nombre: 'Ver menú', campo: 'Link del menú (o súbelo en PDF)', url: conHttps },
  catalogo:  { nombre: 'Catálogo', campo: 'Link del catálogo', url: conHttps },
  pedidos:   { nombre: 'Pide a domicilio', campo: 'Link de Uber Eats, DiDi Food, Rappi…', url: conHttps },
  tienda:    { nombre: 'Tienda en línea', campo: 'Link de la tienda o Mercado Libre', url: conHttps },
  pago:      { nombre: 'Pagar', campo: 'Link de pago (Mercado Pago, Clip…)', url: conHttps },
  citas:     { nombre: 'Agenda tu cita', campo: 'Link para agendar', url: conHttps },
  otro:      { nombre: 'Enlace', campo: 'Link', url: conHttps }
};

export function icono(tipo, clase = '') {
  const d = I[tipo] || I.otro;
  return `<svg class="${clase}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

/** Solo deja pasar direcciones seguras. */
export function urlSegura(u) {
  u = String(u || '').trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : '';
}

export function hrefDe(e) {
  const t = TIPOS[e.tipo] || TIPOS.otro;
  try { return urlSegura(t.url(String(e.valor || '').trim(), e)); } catch { return ''; }
}

/**
 * Lista lista para pintar. Agrega al final "Guardar contacto" y "Wi-Fi" si aplica.
 * accion: 'contacto' | 'wifi' | 'compartir' cuando no es un link.
 */
export function enlaces(d, { contacto = true, wifi = true, compartir = false } = {}) {
  const l = (d.enlaces || []).filter(e => e && e.valor && e.visible !== false).map(e => {
    const tipo = e.tipo in TIPOS ? e.tipo : 'otro', t = TIPOS[tipo];
    return { tipo, nombre: t.nombre, etiqueta: e.etiqueta || t.nombre, valor: e.valor, href: hrefDe(e), icono: icono(tipo), externo: !t.propia };
  }).filter(e => e.href);
  if (contacto && d.vcard !== false) l.push({ tipo: 'contacto', nombre: 'Guardar contacto', etiqueta: 'Guardar contacto', href: '#', icono: icono('contacto'), accion: 'contacto' });
  if (wifi && d.wifi && d.wifi.red) l.push({ tipo: 'wifi', nombre: 'Wi-Fi', etiqueta: 'Wi-Fi del lugar', href: '#', icono: icono('wifi'), accion: 'wifi' });
  if (compartir) l.push({ tipo: 'compartir', nombre: 'Compartir', etiqueta: 'Compartir', href: '#', icono: icono('compartir'), accion: 'compartir' });
  return l;
}

/** Atiende el clic de un enlace con acción (contacto, wifi, compartir). */
export function accion(nombre, d) {
  if (nombre === 'contacto') return guardarContacto(d);
  if (nombre === 'wifi') return mostrarWifi(d);
  if (nombre === 'compartir') return compartir(d);
}

/* ---------- Datos ---------- */

const PUBLICOS = ['id', 'negocio', 'giro', 'eslogan', 'descripcion', 'persona', 'puesto', 'horario', 'direccion', 'enlaces', 'wifi', 'vcard', 'pausada'];
export function publicos(d) {
  const o = {};
  PUBLICOS.forEach(k => { if (d && d[k] !== undefined) o[k] = d[k]; });
  if (o.wifi && o.wifi.mostrar === false) delete o.wifi;
  if (o.wifi) delete o.wifi.mostrar;
  return o;
}

/**
 * Pinta con datos.json (rápido) y luego, si en el panel cambiaste algo,
 * vuelve a pintar con lo nuevo. pintar(datos, 'base' | 'vivo').
 */
export async function conectarTarjeta(id, pintar, { respaldo = 'datos.json' } = {}) {
  let base = {};
  try { base = await (await fetch(respaldo, { cache: 'no-cache' })).json(); } catch { }
  base = publicos({ id, ...base });
  try { pintar(base, 'base'); } catch (e) { console.error(e); }
  if (!API) return base;
  try {
    const k = 'fgt-visto-' + id;
    let visto = false; try { visto = !!sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch { }
    const r = await fetch(API + '?' + new URLSearchParams({ a: 'pub', id, v: visto ? '0' : '1' }), { redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) return base;
    delete j.ok; delete j.actualizado;
    const vivo = j.pausada ? { ...base, pausada: true } : publicos({ ...base, ...j });
    if (JSON.stringify(vivo) !== JSON.stringify(base)) { pintar(vivo, 'vivo'); return vivo; }
  } catch { }
  return base;
}

export const urlTarjeta = id => DOMINIO + id + '/';

/* ---------- Contacto, Wi-Fi, compartir ---------- */

const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function vcard(d) {
  const l = ['BEGIN:VCARD', 'VERSION:3.0'];
  const nombre = d.persona || d.negocio || 'Contacto';
  const partes = String(d.persona || '').trim().split(/\s+/);
  l.push('FN:' + esc(nombre));
  l.push('N:' + (d.persona ? esc(partes.slice(1).join(' ')) + ';' + esc(partes[0]) : ';' + esc(nombre)) + ';;;');
  if (d.negocio) l.push('ORG:' + esc(d.negocio));
  if (d.puesto) l.push('TITLE:' + esc(d.puesto));
  const vistos = new Set();
  ordenTel(d.enlaces).forEach(e => {
    if (!e || !e.valor || e.visible === false) return;
    if (e.tipo === 'llamar' || e.tipo === 'whatsapp') { const n = tel52(e.valor); if (n && !vistos.has(n)) { vistos.add(n); l.push('TEL;TYPE=CELL:+' + n); } }
    else if (e.tipo === 'correo') l.push('EMAIL;TYPE=INTERNET:' + String(e.valor).trim());
    else if (e.tipo === 'web') l.push('URL:' + hrefDe(e));
  });
  if (d.direccion) l.push('ADR;TYPE=WORK:;;' + esc(d.direccion) + ';;;;');
  l.push('URL:' + (d.id ? urlTarjeta(d.id) : location.href));
  if (d.giro) l.push('NOTE:' + esc(d.giro));
  l.push('END:VCARD');
  return l.join('\r\n');
}

/** Primero los de llamar, luego WhatsApp */
const ordenTel = l => [...(l || [])].sort((a, b) => ((a && a.tipo === 'llamar') ? 0 : 1) - ((b && b.tipo === 'llamar') ? 0 : 1));
const UA = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const esAndroid = /Android/i.test(UA);
const esIOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && typeof document !== 'undefined' && 'ontouchend' in document);

/** Android: abre "Crear contacto" de la app Contactos con todo lleno (sin archivo). */
export function intentAndroid(d) {
  const e = (k, v) => v ? `S.${k}=${encodeURIComponent(String(v)).replace(/;/g, '%3B')};` : '';
  const tels = [], vistos = new Set();
  ordenTel(d.enlaces).forEach(x => { if (x && x.valor && x.visible !== false && (x.tipo === 'llamar' || x.tipo === 'whatsapp')) { const n = '+' + tel52(x.valor); if (!vistos.has(n)) { vistos.add(n); tels.push(n); } } });
  const correo = (d.enlaces || []).find(x => x && x.tipo === 'correo' && x.valor);
  const web = d.id ? urlTarjeta(d.id) : location.href;
  return 'intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.dir/raw_contact;'
    + e('name', d.persona || d.negocio) + e('company', d.persona ? d.negocio : '') + e('job_title', d.puesto)
    + e('phone', tels[0]) + e('secondary_phone', tels[1]) + e('tertiary_phone', tels[2])
    + e('email', correo && correo.valor) + e('postal', d.direccion) + e('notes', (d.giro ? d.giro + ' · ' : '') + web)
    + e('browser_fallback_url', web) + 'end';
}

export function guardarContacto(d) {
  if (esAndroid) { location.href = intentAndroid(d); return; }
  // iPhone/iPad: abre la ficha "Nuevo contacto" de iOS con la vCard en vivo (no descarga archivo)
  if (esIOS && API && d.id) { location.href = API + '?' + new URLSearchParams({ a: 'vcf', id: d.id }); return; }
  const blob = new Blob([vcard(d)], { type: 'text/vcard;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ((d.negocio || d.persona || 'contacto').replace(/[^\w\- ]+/g, '').trim() || 'contacto') + '.vcf';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

export async function compartir(d) {
  const url = d && d.id ? urlTarjeta(d.id) : location.href;
  const data = { title: (d && d.negocio) || document.title, text: (d && d.eslogan) || '', url };
  try { if (navigator.share) return await navigator.share(data); } catch { return; }
  try { await navigator.clipboard.writeText(url); aviso('Liga copiada'); } catch { prompt('Copia la liga:', url); }
}

export function mostrarWifi(d) {
  const w = d.wifi || {};
  estilosBase();
  const fondo = document.createElement('div');
  fondo.className = 'fgt-modal';
  fondo.innerHTML = `<div class="fgt-modal-in" role="dialog" aria-modal="true" aria-label="Wi-Fi">
    <div class="fgt-wifi-ico">${icono('wifi')}</div>
    <h3>Wi-Fi</h3><p class="fgt-red"></p>
    ${w.clave ? '<p class="fgt-lbl">Contraseña</p><p class="fgt-clave"></p><button class="fgt-bt" data-copiar>Copiar contraseña</button>' : '<p>Red abierta</p>'}
    <div class="fgt-qrwifi"></div><p class="fgt-lbl">O escanea este código con la cámara</p>
    <button class="fgt-bt fgt-sec" data-cerrar>Cerrar</button></div>`;
  fondo.querySelector('.fgt-red').textContent = w.red || '';
  if (w.clave) fondo.querySelector('.fgt-clave').textContent = w.clave;
  document.body.appendChild(fondo);
  fondo.addEventListener('click', ev => { if (ev.target === fondo || ev.target.closest('[data-cerrar]')) fondo.remove(); });
  fondo.querySelector('[data-copiar]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(w.clave); aviso('Contraseña copiada'); } catch { } });
  const escW = s => String(s || '').replace(/([\\;,:"])/g, '\\$1');
  qrSvg(`WIFI:T:${w.clave ? (w.seguridad || 'WPA') : 'nopass'};S:${escW(w.red)};P:${escW(w.clave)};;`, { tinta: '#111', fondo: '#fff' })
    .then(svg => { fondo.querySelector('.fgt-qrwifi').innerHTML = svg; }).catch(() => { });
}

/* ---------- Música ---------- */

/**
 * Pone la canción y un disquito en la esquina inferior derecha para pausarla.
 * Empieza con el primer toque en la página (los teléfonos no dejan que suene sola).
 * opciones: { boton: elemento propio, inicio: segundos, volumen }
 */
export function musica(src, { boton = null, inicio = 0, volumen = 0.85 } = {}) {
  if (!src) return null;
  estilosBase();
  const audio = new Audio(src);
  audio.loop = true; audio.preload = 'auto'; audio.volume = volumen;
  if (inicio) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = inicio; } catch { } }, { once: true });
  let b = boton;
  if (!b) {
    b = document.createElement('button');
    b.className = 'fgt-disco'; b.type = 'button'; b.setAttribute('aria-label', 'Pausar o reanudar la música');
    b.innerHTML = '<span class="fgt-vinilo"></span>';
    document.body.appendChild(b);
  }
  let quiere = true, arranco = false;
  const pinta = () => { b.classList.toggle('sonando', !audio.paused); b.setAttribute('aria-pressed', String(!audio.paused)); };
  audio.addEventListener('play', () => { arranco = true; pinta(); });
  audio.addEventListener('pause', pinta);
  const arranca = () => { if (quiere && audio.paused) audio.play().catch(() => { }); };
  const primero = e => {
    if (e.target && e.target.closest && e.target.closest('.fgt-disco, [data-musica]')) return;
    arranca();
    ['pointerdown', 'keydown'].forEach(ev => document.removeEventListener(ev, primero, true));
  };
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, primero, true));
  b.addEventListener('click', e => { e.stopPropagation(); if (audio.paused) { quiere = true; audio.play().catch(() => { }); } else { quiere = false; audio.pause(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else if (quiere && arranco) arranca(); });
  audio.play().catch(() => { });
  pinta();
  return audio;
}

/* ---------- QR ---------- */

let qrLib;
function cargaQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  if (!qrLib) qrLib = new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = new URL('../comun/qrcode.js', import.meta.url).href;
    s.onload = () => ok(window.qrcode); s.onerror = mal;
    document.head.appendChild(s);
  });
  return qrLib;
}

export async function qrMatriz(texto, nivel = 'Q') {
  const qrcode = await cargaQr();
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, nivel); q.addData(texto, 'Byte'); q.make();
  const n = q.getModuleCount();
  return { n, oscuro: (r, c) => q.isDark(r, c) };
}

export async function qrSvg(texto, { tinta = '#111', fondo = '#fff', margen = 2 } = {}) {
  const m = await qrMatriz(texto), t = m.n + margen * 2;
  let p = '';
  for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.oscuro(r, c)) p += `M${c + margen},${r + margen}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="${fondo}"/><path d="${p}" fill="${tinta}"/></svg>`;
}

/* ---------- Detalles ---------- */

export function aviso(txt) {
  estilosBase();
  let t = document.querySelector('.fgt-aviso');
  if (!t) { t = document.createElement('div'); t.className = 'fgt-aviso'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = txt; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200);
}

/** Agrega la clase "visto" a todo lo que tenga [data-aparece] cuando entra en pantalla. */
export function apariciones(raiz = document) {
  const els = raiz.querySelectorAll('[data-aparece]:not(.visto)');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(e => e.classList.add('visto')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .12 });
  els.forEach(e => io.observe(e));
}

let estilos = false;
function estilosBase() {
  if (estilos) return; estilos = true;
  const s = document.createElement('style');
  s.textContent = `
  .fgt-disco{position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));z-index:90;width:50px;height:50px;border-radius:50%;border:0;padding:0;cursor:pointer;
    background:var(--fgt-disco-fondo,rgba(0,0,0,.55));box-shadow:0 6px 20px rgba(0,0,0,.25);display:grid;place-items:center;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .fgt-vinilo{width:36px;height:36px;border-radius:50%;background:radial-gradient(circle,var(--fgt-disco-centro,#e9c46a) 0 18%,#111 19% 23%,#222 24% 100%);
    box-shadow:inset 0 0 0 3px rgba(255,255,255,.06),inset 0 0 0 7px rgba(255,255,255,.04),inset 0 0 0 11px rgba(255,255,255,.05);animation:fgt-gira 3.2s linear infinite;animation-play-state:paused}
  .fgt-disco.sonando .fgt-vinilo{animation-play-state:running}
  .fgt-disco:not(.sonando)::after{content:"";position:absolute;width:32px;height:2.5px;background:#fff;transform:rotate(-45deg);border-radius:2px;opacity:.9}
  @keyframes fgt-gira{to{transform:rotate(360deg)}}
  .fgt-aviso{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translate(-50%,12px);opacity:0;z-index:300;background:#111;color:#fff;padding:11px 16px;border-radius:12px;font:500 14px system-ui;transition:.25s;pointer-events:none}
  .fgt-aviso.on{opacity:1;transform:translate(-50%,0)}
  .fgt-modal{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:18px}
  .fgt-modal-in{background:#fff;color:#111;border-radius:20px;padding:22px;width:100%;max-width:340px;text-align:center;font-family:system-ui,sans-serif}
  .fgt-modal-in h3{font-size:1.3rem;margin:6px 0 2px}.fgt-modal-in p{margin:4px 0}.fgt-lbl{font-size:.8rem;opacity:.65;margin-top:12px!important}
  .fgt-red{font-weight:600}.fgt-clave{font:600 1.15rem ui-monospace,monospace;word-break:break-all}
  .fgt-wifi-ico svg{width:34px;height:34px;margin:0 auto}
  .fgt-qrwifi svg{width:170px;height:170px;margin:14px auto 0;display:block}
  .fgt-bt{display:block;width:100%;margin-top:10px;height:44px;border-radius:12px;border:0;background:#111;color:#fff;font:600 15px system-ui;cursor:pointer}
  .fgt-bt.fgt-sec{background:#eee;color:#111}`;
  document.head.appendChild(s);
}
