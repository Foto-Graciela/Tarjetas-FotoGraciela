// CONEC-TA · diseñador de tarjeta PVC CR80 (85.6 × 54 mm) a 300 dpi, anverso y reverso
import { icono } from '../kit/tarjeta-kit.js';
import { dibujarQr, fuente, rr, nfc, ajusta, partir } from './qr-imagen.js';

export const PLANTILLAS = {
  elegante: 'Elegante', lujo: 'Lujo dorado', moderno: 'Moderno', minimal: 'Minimalista',
  foto: 'Con foto', vibrante: 'Vibrante', ondas: 'Ondas'
};
export const MEDIDAS = { h: [1011, 638], v: [638, 1011] };
const M = 46; // margen seguro (~3.9 mm)
const SANS = (t, p = 500) => `${p} ${Math.round(t)}px Jost, system-ui, sans-serif`;

/* ---------- Color ---------- */
const hex = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const css = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const luz = c => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const esClaro = c => luz(c) > 0.42;
const oscurece = (c, t) => css(mezcla(hex(c), [0, 0, 0], t));
const aclara = (c, t) => css(mezcla(hex(c), [255, 255, 255], t));

/* ---------- Íconos como imagen ---------- */
const cacheIco = new Map();
function icoImg(tipo, color) {
  const k = tipo + color;
  if (!cacheIco.has(k)) cacheIco.set(k, new Promise(ok => {
    const svg = icono(tipo).replace('stroke="currentColor"', `stroke="${color}"`).replace(/fill="currentColor"/g, `fill="${color}"`).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }));
  return cacheIco.get(k);
}

/** Logo recoloreado (original | claro | oscuro) */
export function logoTenido(logo, modo) {
  if (!logo || !modo || modo === 'original') return logo;
  const c = document.createElement('canvas'); c.width = logo.naturalWidth || logo.width; c.height = logo.naturalHeight || logo.height;
  const x = c.getContext('2d'); x.drawImage(logo, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = modo === 'claro' ? '#ffffff' : '#1d1a17'; x.fillRect(0, 0, c.width, c.height);
  return c;
}
/** Brillo promedio del logo (solo pixeles visibles) */
const brillo = new WeakMap();
function brilloLogo(logo) {
  if (brillo.has(logo)) return brillo.get(logo);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.drawImage(logo, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data; let s = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) { s += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; n++; }
  const b = n ? s / n : .5; brillo.set(logo, b); return b;
}
/** Tinte del logo: el elegido, o automático según el fondo donde va */
export function tinteAuto(o, fondoColor) {
  if (o.logoTinte && o.logoTinte !== 'auto') return o.logoTinte;
  if (!o.logo) return 'original';
  const b = brilloLogo(o.logo), claroFondo = esClaro(fondoColor || o.c1);
  if (claroFondo && b > .78) return 'oscuro';
  if (!claroFondo && b < .22) return 'claro';
  return 'original';
}

export function pintaLogo(ctx, logo, cx, cy, maxW, maxH, alinear = 'centro') {
  if (!logo) return 0;
  const w0 = logo.naturalWidth || logo.width, h0 = logo.naturalHeight || logo.height;
  const k = Math.min(maxW / w0, maxH / h0), w = w0 * k, h = h0 * k;
  const x = alinear === 'izq' ? cx : alinear === 'der' ? cx - w : cx - w / 2;
  ctx.drawImage(logo, x, cy, w, h);
  return h;
}

function cubre(ctx, im, x, y, w, h) {
  const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height, k = Math.max(w / w0, h / h0);
  ctx.drawImage(im, x + (w - w0 * k) / 2, y + (h - h0 * k) / 2, w0 * k, h0 * k);
}

let granoCv;
function grano(ctx, W, H, a = 0.05) {
  if (!granoCv) {
    granoCv = document.createElement('canvas'); granoCv.width = granoCv.height = 160; const x = granoCv.getContext('2d');
    const d = x.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
  }
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(granoCv, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
}

export function oro(ctx, x0, y0, x1, y1, acento) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, oscurece(acento, .2)); g.addColorStop(.35, aclara(acento, .45)); g.addColorStop(.55, acento); g.addColorStop(.8, aclara(acento, .3)); g.addColorStop(1, oscurece(acento, .15));
  return g;
}

/** Color que domina la zona de texto (para decidir texto claro u oscuro) */
function baseDe(o, lado) {
  const p = o.plantilla;
  if (p === 'moderno') return lado === 'anverso' ? '#ffffff' : o.c1;
  if (p === 'minimal') return '#faf8f4';
  if (p === 'lujo') return '#0d0c0b';
  return o.c1;
}

/* ---------- Fondos ---------- */
export function fondo(ctx, W, H, o, lado) {
  const { plantilla: p, c1, c2, acento } = o, hor = W > H;
  ctx.save();
  if (p === 'elegante') {
    const g = ctx.createRadialGradient(W * .3, H * .1, 10, W * .5, H * .5, Math.max(W, H)); g.addColorStop(0, aclara(c1, .12)); g.addColorStop(1, oscurece(c1, .35));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); grano(ctx, W, H, .06);
    ctx.strokeStyle = css(hex(acento), .9); ctx.lineWidth = 2.2; rr(ctx, 26, 26, W - 52, H - 52, 14); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = css(hex(acento), .5); rr(ctx, 34, 34, W - 68, H - 68, 10); ctx.stroke();
    [[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]].forEach(([x, y]) => { ctx.fillStyle = acento; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore(); });
  } else if (p === 'lujo') {
    ctx.fillStyle = '#0d0c0b'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * .85, H * .1, 10, W * .85, H * .1, W); g.addColorStop(0, css(hex(acento), .2)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(hor ? W * .62 : 0, hor ? 0 : H * .7, W, H); ctx.clip();
    ctx.strokeStyle = oro(ctx, 0, 0, W, H, acento); ctx.lineWidth = 1.3; ctx.globalAlpha = .5;
    for (let i = -H; i < W + H; i += 40) { ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H * .6, 0); ctx.stroke(); }
    ctx.restore();
    grano(ctx, W, H, .05);
    ctx.strokeStyle = oro(ctx, 0, 0, W, H, acento); ctx.lineWidth = 3; rr(ctx, 22, 22, W - 44, H - 44, 16); ctx.stroke();
  } else if (p === 'moderno') {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c1;
    if (hor) {
      if (lado === 'anverso') { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * .44, 0); ctx.lineTo(W * .36, H); ctx.lineTo(0, H); ctx.fill(); ctx.fillStyle = acento; ctx.beginPath(); ctx.moveTo(W * .44, 0); ctx.lineTo(W * .462, 0); ctx.lineTo(W * .382, H); ctx.lineTo(W * .36, H); ctx.fill(); }
      else { ctx.fillRect(0, 0, W, H); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(W * .5, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * .42, H); ctx.fill(); ctx.fillStyle = acento; ctx.beginPath(); ctx.moveTo(W * .5, 0); ctx.lineTo(W * .52, 0); ctx.lineTo(W * .44, H); ctx.lineTo(W * .42, H); ctx.fill(); }
    } else {
      if (lado === 'anverso') { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * .36); ctx.lineTo(0, H * .44); ctx.fill(); ctx.fillStyle = acento; ctx.beginPath(); ctx.moveTo(0, H * .44); ctx.lineTo(W, H * .36); ctx.lineTo(W, H * .38); ctx.lineTo(0, H * .46); ctx.fill(); }
      else { ctx.fillRect(0, 0, W, H); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0, H * .82); ctx.lineTo(W, H * .74); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); }
    }
  } else if (p === 'minimal') {
    ctx.fillStyle = '#faf8f4'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c1; if (hor) ctx.fillRect(0, 0, 16, H); else ctx.fillRect(0, 0, W, 16);
    if (lado === 'anverso') { ctx.fillStyle = acento; ctx.fillRect(hor ? M + 10 : W / 2 - 35, hor ? H - M - 4 : H - M - 4, 70, 4); }
  } else if (p === 'foto') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
    if (o.foto) {
      ctx.globalAlpha = lado === 'anverso' ? 1 : .2; cubre(ctx, o.foto, 0, 0, W, H); ctx.globalAlpha = 1;
      const g = hor ? ctx.createLinearGradient(0, 0, W, 0) : ctx.createLinearGradient(0, H, 0, 0);
      const fuerte = lado === 'anverso';
      g.addColorStop(0, css(hex(c1), fuerte ? .94 : .96)); g.addColorStop(.5, css(hex(c1), fuerte ? .6 : .9)); g.addColorStop(1, css(hex(c1), fuerte ? .08 : .86));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    grano(ctx, W, H, .04);
  } else if (p === 'vibrante') {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.filter = 'blur(46px)';
    [[.88, .12, .4], [.05, .98, .5], [.62, 1.08, .3]].forEach(([x, y, r], i) => { ctx.fillStyle = css(hex(i === 1 ? c1 : acento), .6); ctx.beginPath(); ctx.arc(W * x, H * y, Math.max(W, H) * r, 0, 7); ctx.fill(); });
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2;
    const cx = W * (lado === 'anverso' ? .86 : .14), cy = H * .2;
    [.32, .22, .12].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, Math.min(W, H) * r, 0, 7); ctx.stroke(); });
    grano(ctx, W, H, .06);
  } else if (p === 'ondas') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
    const ola = (base, amp, color, fase) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, base + Math.sin(x / W * Math.PI * 2 + fase) * amp);
      ctx.lineTo(W, H); ctx.fill();
    };
    const b = H * (lado === 'anverso' ? (hor ? .8 : .86) : .9);
    ola(b - 26, 18, css(hex(acento), .45), 0.6); ola(b, 22, c2, 2.2); ola(b + 28, 14, css(hex(acento), .95), 4);
    grano(ctx, W, H, .04);
  }
  ctx.restore();
}

export function tintas(o, lado) {
  const base = baseDe(o, lado), claro = esClaro(base);
  return { base, claro, texto: claro ? '#1d1a17' : '#ffffff', suave: claro ? 'rgba(29,26,23,.72)' : 'rgba(255,255,255,.8)', acento: o.acento };
}

function escribe(ctx, txt, x, y, maxW, f, t0, tMin, color, alinear = 'left') {
  ctx.textAlign = alinear; ctx.fillStyle = color;
  const t = ajusta(ctx, txt, maxW, f, t0, tMin); ctx.fillText(txt, x, y); return t;
}

async function contactosEn(ctx, lista, x, y, maxW, color, colorIco, t = 25, paso = 44) {
  for (const c of lista) {
    const im = await icoImg(c.tipo, colorIco);
    if (im) ctx.drawImage(im, x, y - t * .95, t * 1.15, t * 1.15);
    ctx.font = SANS(t, 400); ctx.fillStyle = color; ctx.textAlign = 'left';
    let s = c.texto; while (ctx.measureText(s).width > maxW - t * 1.7 && s.length > 4) s = s.slice(0, -2);
    if (s !== c.texto) s += '…';
    ctx.fillText(s, x + t * 1.6, y);
    y += paso;
  }
  return y;
}

/* ---------- Anverso ---------- */
async function anverso(ctx, W, H, o) {
  const tin = tintas(o, 'anverso'), FT = t => fuente(o.letra, t), hor = W > H, p = o.plantilla;
  const nombre = o.nombre || '', l2 = o.linea2 || '';
  const logo = logoTenido(o.logo, tinteAuto(o, p === 'foto' ? '#000000' : tin.base));
  const cont = (o.contactos || []).slice(0, 4);
  const colNombre = p === 'lujo' ? oro(ctx, W * .2, 0, W * .8, H, o.acento) : tin.texto;
  if (!hor) {
    let y = M + 26;
    if (p === 'moderno') {
      const lg = logoTenido(o.logo, tinteAuto(o, o.c1));
      pintaLogo(ctx, lg, W / 2, M + 40, W - M * 3, H * .36 - M - 80);
      y = H * .46 + 70;
    } else y += pintaLogo(ctx, logo, W / 2, y, W - M * 3, 190) + 66;
    const t = escribe(ctx, nombre, W / 2, y, W - M * 2, FT, 64, 26, colNombre, 'center');
    y += Math.max(38, t * .6);
    if (l2) { ctx.save(); ctx.letterSpacing = '3px'; escribe(ctx, l2.toUpperCase(), W / 2, y, W - M * 2, s => SANS(s, 500), 22, 13, tin.acento, 'center'); ctx.restore(); y += 30; }
    ctx.fillStyle = tin.acento; ctx.fillRect(W / 2 - 34, y + 10, 68, 3); y += 62;
    if (cont.length && p !== 'foto') await contactosEn(ctx, cont, M + 24, y, W - M * 2 - 24, tin.suave, tin.acento, 23, 44);
    if (p !== 'ondas') nfc(ctx, W - M - 36, H - M - 62, 46, p === 'lujo' ? o.acento : tin.acento);
    return;
  }
  if (p === 'elegante' || p === 'lujo') {
    let y = M + 34;
    const hl = pintaLogo(ctx, logo, W / 2, y, 330, cont.length ? 170 : 210);
    y += hl ? hl + 70 : 190;
    const t = escribe(ctx, nombre, W / 2, y, W - M * 3, FT, 74, 28, colNombre, 'center');
    y += Math.max(42, t * .62);
    if (l2) { ctx.save(); ctx.letterSpacing = '5px'; escribe(ctx, l2.toUpperCase(), W / 2, y, W - M * 3, s => SANS(s, 500), 21, 12, p === 'lujo' ? oro(ctx, 0, 0, W, H, o.acento) : tin.acento, 'center'); ctx.restore(); }
    if (cont.length) {
      const items = cont.slice(0, 3).map(c => c.texto); const txt = items.join('   ·   ');
      ctx.fillStyle = tin.suave; ctx.textAlign = 'center'; ajusta(ctx, txt, W - M * 4, s => SANS(s, 400), 24, 14); ctx.fillText(txt, W / 2, H - M - 22);
    } else nfc(ctx, W - M - 34, H - M - 58, 42, o.acento);
  } else if (p === 'moderno') {
    const panelW = W * .37;
    const logoP = logoTenido(o.logo, tinteAuto(o, o.c1));
    if (logoP) pintaLogo(ctx, logoP, panelW / 2 + 4, H / 2 - 100, panelW - 100, 200);
    else { ctx.fillStyle = esClaro(o.c1) ? '#1d1a17' : '#fff'; ctx.font = FT(150); ctx.textAlign = 'center'; ctx.fillText((nombre[0] || '').toUpperCase(), panelW / 2, H / 2 + 50); }
    const x = W * .49, zw = W - x - M;
    let y = M + 92;
    const t = escribe(ctx, nombre, x, y, zw, FT, 58, 24, '#1d1a17');
    y += Math.max(36, t * .6);
    if (l2) { escribe(ctx, l2, x, y, zw, s => SANS(s, 500), 24, 14, o.acento); y += 10; }
    y += 26; ctx.fillStyle = o.c1; ctx.fillRect(x, y, 56, 3);
    await contactosEn(ctx, cont, x, y + 56, zw, 'rgba(29,26,23,.86)', o.c1, 23, 43);
  } else if (p === 'minimal') {
    pintaLogo(ctx, logo, M + 10, M, 230, 110, 'izq');
    const zw = cont.length ? W * .5 : W - M * 2;
    const yN = H - M - 84;
    const t = escribe(ctx, nombre, M + 10, yN, zw, FT, 62, 24, tin.texto);
    if (l2) escribe(ctx, l2, M + 10, yN + Math.max(36, t * .55), zw, s => SANS(s, 400), 23, 13, tin.suave);
    if (cont.length) {
      ctx.fillStyle = 'rgba(29,26,23,.14)'; ctx.fillRect(W * .6, M + 14, 1.5, H - M * 2 - 28);
      const alto = cont.length * 46;
      await contactosEn(ctx, cont, W * .63, (H - alto) / 2 + 26, W * .37 - M, tin.texto, tin.acento, 21, 46);
    }
  } else if (p === 'foto') {
    pintaLogo(ctx, logo, M, M, 230, 120, 'izq');
    const yN = H - M - (l2 ? 62 : 20);
    const t = escribe(ctx, nombre, M, yN, W * .6, FT, 70, 26, '#ffffff');
    if (l2) escribe(ctx, l2, M, yN + Math.max(38, t * .58), W * .6, s => SANS(s, 500), 23, 13, 'rgba(255,255,255,.85)');
    ctx.fillStyle = o.acento; ctx.fillRect(M, yN - t - 16, 54, 4);
    nfc(ctx, W - M - 34, H - M - 58, 42, '#ffffff');
  } else if (p === 'vibrante') {
    pintaLogo(ctx, logo, M, M, 220, 110, 'izq');
    const yN = H * .6;
    const t = escribe(ctx, nombre, M, yN, W * .8, FT, 80, 28, tin.texto);
    if (l2) escribe(ctx, l2, M, yN + Math.max(40, t * .55), W * .8, s => SANS(s, 500), 25, 14, tin.suave);
    if (cont.length) {
      let x = M; ctx.font = SANS(20, 500);
      for (const c of cont.slice(0, 3)) {
        ctx.font = SANS(20, 500);
        const w = ctx.measureText(c.texto).width + 62; if (x + w > W - M) break;
        ctx.fillStyle = tin.claro ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.18)'; rr(ctx, x, H - M - 46, w, 46, 23); ctx.fill();
        const im = await icoImg(c.tipo, tin.texto); if (im) ctx.drawImage(im, x + 14, H - M - 35, 24, 24);
        ctx.fillStyle = tin.texto; ctx.textAlign = 'left'; ctx.fillText(c.texto, x + 46, H - M - 16); x += w + 10;
      }
    }
  } else if (p === 'ondas') {
    const hl = pintaLogo(ctx, logo, M + 4, M + 6, 220, 170, 'izq');
    const x = hl ? M + 262 : M + 4, zw = W - x - M;
    let y = M + 76;
    const t = escribe(ctx, nombre, x, y, zw, FT, 60, 24, tin.texto);
    y += Math.max(36, t * .58);
    if (l2) { escribe(ctx, l2, x, y, zw, s => SANS(s, 500), 23, 13, tin.acento); y += 12; }
    await contactosEn(ctx, cont.slice(0, 3), x, y + 48, zw, tin.suave, tin.acento, 21, 38);
  }
}

/* ---------- Reverso ---------- */
async function reverso(ctx, W, H, o) {
  const tin = tintas(o, 'reverso'), hor = W > H, p = o.plantilla;
  const tc = tin.texto, ac = p === 'moderno' ? (esClaro(o.c1) ? o.c2 : o.acento) : tin.acento;
  const llamada = o.llamada || 'Acerca tu teléfono o escanea';
  const url = (o.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const lg = logoTenido(o.logo, tinteAuto(o, tin.base));
  const qrOpc = { tinta: o.tintaQr || '#111111', estilo: o.estiloQr || 'redondo', margen: 2.6, logo: o.logoEnQr ? o.logo : null };
  if (hor) {
    const lado = H - M * 2, qx = W - M - lado, qy = M;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fff'; rr(ctx, qx, qy, lado, lado, 26); ctx.fill(); ctx.restore();
    await dibujarQr(ctx, o.url, qx, qy, lado, qrOpc);
    const zw = qx - M * 2 - 10;
    nfc(ctx, M + 10, M + 24, 92, p === 'lujo' ? o.acento : ac);
    ctx.textAlign = 'left'; ctx.fillStyle = tc; ctx.font = SANS(34, 600);
    const l = partir(ctx, llamada, zw).slice(0, 3);
    ctx.font = SANS(32, 600);
    l.forEach((s, i) => ctx.fillText(s, M, M + 190 + i * 42));
    let y = M + 190 + l.length * 42 + 6;
    ctx.fillStyle = p === 'lujo' ? oro(ctx, 0, 0, W, H, o.acento) : ac; ctx.fillRect(M, y, 54, 3);
    if (lg && o.logoReverso !== false) pintaLogo(ctx, lg, M, H - M - 100, Math.min(zw, 230), 100, 'izq');
    else { ctx.fillStyle = tc; ctx.globalAlpha = .8; ajusta(ctx, url, zw, t => SANS(t, 400), 22, 11); ctx.fillText(url, M, H - M - 10); ctx.globalAlpha = 1; }
  } else {
    const lado = W - M * 2 - 30, qx = (W - lado) / 2, qy = M + 140;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fff'; rr(ctx, qx, qy, lado, lado, 26); ctx.fill(); ctx.restore();
    await dibujarQr(ctx, o.url, qx, qy, lado, qrOpc);
    nfc(ctx, W / 2 - 16, M + 18, 80, p === 'lujo' ? o.acento : ac);
    ctx.textAlign = 'center'; ctx.fillStyle = tc; ctx.font = SANS(29, 600);
    partir(ctx, llamada, W - M * 2).slice(0, 2).forEach((s, i) => ctx.fillText(s, W / 2, qy + lado + 66 + i * 38));
    if (lg && o.logoReverso !== false) pintaLogo(ctx, lg, W / 2, H - M - 96, 220, 80);
    else { ctx.globalAlpha = .8; ajusta(ctx, url, W - M * 2, t => SANS(t, 400), 20, 11); ctx.fillText(url, W / 2, H - M - 6); ctx.globalAlpha = 1; }
  }
}

/**
 * o: { lado, orientacion, plantilla, c1, c2, acento, letra, nombre, linea2, contactos, logo, logoTinte, logoReverso,
 *      foto, url, estiloQr, tintaQr, logoEnQr, llamada }
 */
export async function dibujarTarjeta(o) {
  const [W, H] = MEDIDAS[o.orientacion === 'v' ? 'v' : 'h'];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  try { await Promise.all([document.fonts.load(fuente(o.letra, 40)), document.fonts.load(SANS(20)), document.fonts.load(SANS(20, 600)), document.fonts.load(SANS(20, 400))]); } catch { }
  fondo(ctx, W, H, o, o.lado);
  ctx.textBaseline = 'alphabetic';
  if (o.lado === 'reverso') await reverso(ctx, W, H, o); else await anverso(ctx, W, H, o);
  return cv;
}

/** Contactos sugeridos a partir de los botones de la tarjeta */
export function contactosDe(d) {
  const l = [];
  const tel = v => String(v).replace(/\D/g, '').slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
  const usr = v => { v = String(v).trim(); const m = v.match(/(?:instagram|tiktok|facebook|x|twitter|threads)\.(?:com|net)\/@?([^/?#]+)/i); return '@' + (m ? m[1] : v.replace(/^@/, '')); };
  (d.enlaces || []).filter(e => e && e.valor && e.visible !== false).forEach(e => {
    if (e.tipo === 'whatsapp' || e.tipo === 'llamar') l.push({ tipo: e.tipo, texto: tel(e.valor) });
    else if (['instagram', 'tiktok', 'facebook', 'x', 'threads'].includes(e.tipo)) l.push({ tipo: e.tipo, texto: usr(e.valor) });
    else if (e.tipo === 'web') l.push({ tipo: 'web', texto: String(e.valor).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') });
    else if (e.tipo === 'correo') l.push({ tipo: 'correo', texto: e.valor });
  });
  if (d.direccion) l.push({ tipo: 'maps', texto: String(d.direccion).split(/\n|,\s*C\.?\s?P/)[0] });
  const vistos = new Set();
  return l.filter(c => { if (vistos.has(c.texto)) return false; vistos.add(c.texto); return true; });
}
