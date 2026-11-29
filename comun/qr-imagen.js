// CONEC-TA · imágenes con QR (suelto 1200×1200 y tarjeta PVC CR80 a 300 dpi)
import { qrMatriz } from '../kit/tarjeta-kit.js';

export const FORMATOS = {
  cuadro: { w: 1200, h: 1200, nombre: 'QR suelto (1200×1200)' },
  cr80:   { w: 1011, h: 638,  nombre: 'Tarjeta PVC horizontal (CR80, 300 dpi)' },
  cr80v:  { w: 638,  h: 1011, nombre: 'Tarjeta PVC vertical (CR80, 300 dpi)' }
};

export const FUENTES = {
  'Cormorant Garamond': "700 {t}px 'Cormorant Garamond', Georgia, serif",
  'Playfair Display': "700 {t}px 'Playfair Display', Georgia, serif",
  'Jost': "600 {t}px Jost, system-ui, sans-serif",
  'Montserrat': "700 {t}px Montserrat, system-ui, sans-serif",
  'Bebas Neue': "400 {t}px 'Bebas Neue', Impact, sans-serif",
  'Great Vibes': "400 {t}px 'Great Vibes', cursive",
  'Fredoka': "600 {t}px Fredoka, system-ui, sans-serif"
};
export const fuente = (nombre, t) => (FUENTES[nombre] || FUENTES.Jost).replace('{t}', Math.round(t));
const SANS = t => `500 ${Math.round(t)}px Jost, system-ui, sans-serif`;

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** Dibuja el código en (x,y) con lado `lado`. estilo: cuadros | puntos | redondo */
export async function dibujarQr(ctx, texto, x, y, lado, { tinta = '#111', claro = '#fff', estilo = 'redondo', logo = null, margen = 0 } = {}) {
  const m = await qrMatriz(texto, logo ? 'H' : 'Q');
  const n = m.n, s = lado / (n + margen * 2);
  x += margen * s; y += margen * s;
  const enOjo = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  let hueco = logo ? Math.ceil(n * 0.24) : 0; if (hueco && hueco % 2 !== n % 2) hueco++;
  const h0 = (n - hueco) / 2;
  const enLogo = (r, c) => hueco && r >= h0 && r < h0 + hueco && c >= h0 && c < h0 + hueco;
  ctx.save();
  ctx.fillStyle = tinta;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!m.oscuro(r, c) || enOjo(r, c) || enLogo(r, c)) continue;
    const px = x + c * s, py = y + r * s;
    if (estilo === 'puntos') { ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, s * 0.44, 0, 7); ctx.fill(); }
    else if (estilo === 'redondo') { rr(ctx, px + s * 0.05, py + s * 0.05, s * 0.9, s * 0.9, s * 0.3); ctx.fill(); }
    else ctx.fillRect(px, py, s + 0.6, s + 0.6);
  }
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r, c]) => {
    const px = x + c * s, py = y + r * s, rad = estilo === 'cuadros' ? 0 : s * 1.9;
    ctx.fillStyle = tinta;
    ctx.beginPath(); rr(ctx, px, py, 7 * s, 7 * s, rad); ctx.fill();
    ctx.fillStyle = claro; rr(ctx, px + s, py + s, 5 * s, 5 * s, rad * 0.62); ctx.fill();
    ctx.fillStyle = tinta; rr(ctx, px + 2 * s, py + 2 * s, 3 * s, 3 * s, rad * 0.45); ctx.fill();
  });
  ctx.restore();
  if (logo) {
    const lx = x + h0 * s, ly = y + h0 * s, ls = hueco * s;
    const k = Math.min((ls * 0.88) / logo.width, (ls * 0.88) / logo.height);
    const w = logo.width * k, hh = logo.height * k;
    ctx.drawImage(logo, lx + (ls - w) / 2, ly + (ls - hh) / 2, w, hh);
  }
}

export function nfc(ctx, x, y, t, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = t * 0.09; ctx.lineCap = 'round';
  [0.2, 0.36, 0.52].forEach(r => { ctx.beginPath(); ctx.arc(x, y + t / 2, t * r, -Math.PI / 4, Math.PI / 4); ctx.stroke(); });
  ctx.beginPath(); ctx.arc(x, y + t / 2, t * 0.05, 0, 7); ctx.fill();
  ctx.restore();
}

export function ajusta(ctx, txt, maxW, f, t0, tMin) {
  let t = t0; ctx.font = f(t);
  while (ctx.measureText(txt).width > maxW && t > tMin) { t -= 2; ctx.font = f(t); }
  return t;
}

export function partir(ctx, txt, maxW) {
  const pal = String(txt || '').split(/\s+/).filter(Boolean), l = []; let a = '';
  pal.forEach(p => { const b = a ? a + ' ' + p : p; if (ctx.measureText(b).width > maxW && a) { l.push(a); a = p; } else a = b; });
  if (a) l.push(a);
  return l;
}

function dibujaLogo(ctx, logo, x, y, maxW, maxH, centro = false) {
  const k = Math.min(maxW / logo.width, maxH / logo.height); const w = logo.width * k, h = logo.height * k;
  ctx.drawImage(logo, centro ? x - w / 2 : x, y, w, h);
  return h;
}

/**
 * o: { url, formato, fondo, fondo2, tinta, textoColor, estilo, logo(Image), logoEnQr, titulo, subtitulo, llamada, fuente }
 */
export async function crearImagenQr(o) {
  const F = FORMATOS[o.formato] || FORMATOS.cuadro;
  const cv = document.createElement('canvas'); cv.width = F.w; cv.height = F.h;
  const x = cv.getContext('2d');
  const fNom = o.fuente || 'Jost', FT = t => fuente(fNom, t);
  try { await Promise.all([document.fonts.load(FT(40)), document.fonts.load(SANS(20))]); } catch { }
  if (o.fondo2 && o.fondo2 !== o.fondo) {
    const g = x.createLinearGradient(0, 0, F.w, F.h); g.addColorStop(0, o.fondo); g.addColorStop(1, o.fondo2); x.fillStyle = g;
  } else x.fillStyle = o.fondo || '#241d16';
  x.fillRect(0, 0, F.w, F.h);
  const tc = o.textoColor || '#ffffff', tinta = o.tinta || '#111111';
  const logoQr = o.logoEnQr ? o.logo : null;
  const logoArriba = o.mostrarLogo === false ? null : o.logo;
  const titulo = o.titulo || '', sub = o.subtitulo || '', llamada = o.llamada ?? 'Acerca tu teléfono o escanea';
  x.textBaseline = 'alphabetic';

  if (o.formato === 'cr80') {
    const m = 44, pad = 16, qs = F.h - m * 2 - pad * 2, qx = F.w - m - pad - qs, qy = (F.h - qs) / 2;
    x.fillStyle = '#fff'; rr(x, qx - pad, qy - pad, qs + pad * 2, qs + pad * 2, 24); x.fill();
    await dibujarQr(x, o.url, qx - pad, qy - pad, qs + pad * 2, { tinta, estilo: o.estilo, logo: logoQr, margen: 2.5 });
    const zonaW = qx - pad - m * 2;
    let cy = m + 10;
    if (logoArriba) cy += dibujaLogo(x, logoArriba, m, cy, Math.min(zonaW, 260), 140) + 56; else cy = 210;
    x.fillStyle = tc; x.textAlign = 'left';
    const t = ajusta(x, titulo, zonaW, FT, 62, 26); x.fillText(titulo, m, cy);
    if (sub) { x.globalAlpha = .85; ajusta(x, sub, zonaW, SANS, 27, 15); x.fillText(sub, m, cy + Math.max(34, t * 0.62)); x.globalAlpha = 1; }
    nfc(x, m + 2, F.h - m - 60, 56, tc);
    x.font = SANS(23); x.fillStyle = tc;
    const l = partir(x, llamada, zonaW - 52).slice(0, 2);
    l.forEach((s, i) => x.fillText(s, m + 50, F.h - m - 22 - (l.length - 1 - i) * 28));
  } else if (o.formato === 'cr80v') {
    const m = 44, pad = 16, qs = F.w - m * 2 - pad * 2 - 40, qx = (F.w - qs) / 2, qy = 330;
    x.textAlign = 'center'; x.fillStyle = tc;
    let cy = m + 6;
    if (logoArriba) cy += dibujaLogo(x, logoArriba, F.w / 2, cy, 260, 110, true) + 64; else cy = 170;
    cy = Math.min(cy, 238);
    const t = ajusta(x, titulo, F.w - m * 2, FT, 56, 22); x.fillText(titulo, F.w / 2, cy);
    if (sub) { x.globalAlpha = .85; ajusta(x, sub, F.w - m * 2, SANS, 25, 14); x.fillText(sub, F.w / 2, cy + Math.max(32, t * 0.62)); x.globalAlpha = 1; }
    x.fillStyle = '#fff'; rr(x, qx - pad, qy - pad, qs + pad * 2, qs + pad * 2, 24); x.fill();
    await dibujarQr(x, o.url, qx - pad, qy - pad, qs + pad * 2, { tinta, estilo: o.estilo, logo: logoQr, margen: 2.5 });
    nfc(x, F.w / 2 - 12, qy + qs + pad + 34, 50, tc);
    x.fillStyle = tc; x.font = SANS(23); x.textAlign = 'center';
    partir(x, llamada, F.w - m * 2).slice(0, 2).forEach((s, i) => x.fillText(s, F.w / 2, qy + qs + pad + 128 + i * 29));
  } else {
    const qs = 680, pad = 40, qx = (F.w - qs) / 2, qy = 320;
    x.textAlign = 'center'; x.fillStyle = tc;
    let ty = 180;
    if (logoArriba && !logoQr) { dibujaLogo(x, logoArriba, F.w / 2, 40, 280, 84, true); ty = 212; }
    ajusta(x, titulo, F.w - 160, FT, ty === 180 ? 92 : 72, 34); x.fillText(titulo, F.w / 2, ty);
    if (sub) { x.globalAlpha = .85; ajusta(x, sub, F.w - 160, SANS, 36, 18); x.fillText(sub, F.w / 2, ty + 54); x.globalAlpha = 1; }
    x.fillStyle = '#fff'; rr(x, qx - pad, qy - pad + 20, qs + pad * 2, qs + pad * 2, 44); x.fill();
    await dibujarQr(x, o.url, qx - pad, qy - pad + 20, qs + pad * 2, { tinta, estilo: o.estilo, logo: logoQr, margen: 3 });
    x.fillStyle = tc; x.font = SANS(38);
    x.fillText(llamada || 'Escanéame', F.w / 2, qy + qs + pad + 100);
  }
  return cv;
}

/** PNG con 300 dpi marcados (para que cardPresso lo tome al tamaño CR80). */
export async function aPng300(cv) {
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
  const buf = new Uint8Array(await blob.arrayBuffer());
  const pHYs = new Uint8Array(21), dv = new DataView(pHYs.buffer);
  dv.setUint32(0, 9); pHYs.set([112, 72, 89, 115], 4); dv.setUint32(8, 11811); dv.setUint32(12, 11811); pHYs[16] = 1;
  dv.setUint32(17, crc(pHYs.subarray(4, 17)));
  const fin = 33; // firma (8) + IHDR (25)
  const out = new Uint8Array(buf.length + 21);
  out.set(buf.subarray(0, fin)); out.set(pHYs, fin); out.set(buf.subarray(fin), fin + 21);
  return new Blob([out], { type: 'image/png' });
}

let T;
function crc(b) {
  if (!T) { T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } }
  let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
