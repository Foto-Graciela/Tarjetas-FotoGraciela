// CONEC-TA · letrero Wi-Fi de 6 × 8 pulgadas (1800 × 2400 px a 300 dpi) para imprimir y poner en el local
import { dibujarQr, fuente, rr, nfc, ajusta } from './qr-imagen.js';
import { fondo, tintas, logoTenido, tinteAuto, pintaLogo, oro } from './pvc.js';
import { icono } from '../kit/tarjeta-kit.js';

export const LETRERO = { w: 1800, h: 2400 };
const SANS = (t, p = 500) => `${p} ${Math.round(t)}px Jost, system-ui, sans-serif`;
const MONO = t => `600 ${Math.round(t)}px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`;

/** Texto del QR de Wi-Fi que entienden las cámaras de Android y iPhone */
export function textoWifi(w) {
  const e = s => String(s || '').replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:T:${w.clave ? (w.seguridad || 'WPA') : 'nopass'};S:${e(w.red)};P:${e(w.clave)};;`;
}

function icoImg(tipo, color) {
  return new Promise(ok => {
    const svg = icono(tipo).replace('stroke="currentColor"', `stroke="${color}"`).replace(/fill="currentColor"/g, `fill="${color}"`).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

async function tarjetaQr(ctx, x, y, w, texto, titulo, sub, o) {
  const lado = w - 80, h = lado + 250;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff'; rr(ctx, x, y, w, h, 48); ctx.fill(); ctx.restore();
  await dibujarQr(ctx, texto, x + 40, y + 40, lado, { tinta: o.tintaQr || '#111111', estilo: o.estiloQr || 'redondo', margen: 2 });
  ctx.textAlign = 'center'; ctx.fillStyle = '#1d1a17';
  ajusta(ctx, titulo, w - 60, t => SANS(t, 600), 56, 30); ctx.fillText(titulo, x + w / 2, y + lado + 115);
  ctx.fillStyle = 'rgba(29,26,23,.62)'; ajusta(ctx, sub, w - 60, t => SANS(t, 400), 36, 22); ctx.fillText(sub, x + w / 2, y + lado + 175);
  return h;
}

/**
 * o: lo mismo que la tarjeta PVC (plantilla, c1, c2, acento, letra, logo, logoTinte, estiloQr, tintaQr)
 *    + { nombre, wifi: { red, clave, seguridad }, url, titulo, mostrarClave }
 */
export async function dibujarLetrero(o) {
  const { w: W, h: H } = LETRERO, M = 110;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const FT = t => fuente(o.letra, t);
  try { await Promise.all([document.fonts.load(FT(60)), document.fonts.load(SANS(40)), document.fonts.load(SANS(40, 600)), document.fonts.load(SANS(40, 400))]); } catch { }
  fondo(ctx, W, H, o, 'reverso');
  const tin = tintas(o, 'reverso');
  const tc = tin.texto, lujo = o.plantilla === 'lujo';
  const ac = o.plantilla === 'moderno' ? (tin.claro ? o.c2 : o.acento) : tin.acento;
  ctx.textBaseline = 'alphabetic';

  // Encabezado: logo y nombre
  let y = M;
  const lg = logoTenido(o.logo, tinteAuto(o, tin.base));
  y += lg ? pintaLogo(ctx, lg, W / 2, y, 760, 280) + 60 : 40;
  ctx.textAlign = 'center';
  ctx.fillStyle = lujo ? oro(ctx, 0, 0, W, H, o.acento) : tc;
  const tn = ajusta(ctx, o.nombre || '', W - M * 2, FT, lg ? 96 : 130, 48);
  ctx.fillText(o.nombre || '', W / 2, y + tn * .78);
  y += tn * .78 + 70;

  // Bloque Wi-Fi
  const w = o.wifi || {};
  const icoW = await icoImg('wifi', lujo ? o.acento : ac);
  if (icoW) ctx.drawImage(icoW, W / 2 - 65, y, 130, 130);
  y += 130 + 95;
  ctx.textAlign = 'center'; ctx.fillStyle = tc;
  ajusta(ctx, o.titulo || 'Wi-Fi gratis', W - M * 2, t => SANS(t, 600), 96, 40); ctx.fillText(o.titulo || 'Wi-Fi gratis', W / 2, y);
  y += 70;
  const caja = (etq, valor, mono) => {
    ctx.fillStyle = tin.claro ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.1)';
    rr(ctx, M, y, W - M * 2, 170, 32); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = tin.suave; ctx.font = SANS(32, 500);
    ctx.save(); ctx.letterSpacing = '6px'; ctx.fillText(etq.toUpperCase(), M + 50, y + 58); ctx.restore();
    ctx.fillStyle = tc; ajusta(ctx, valor, W - M * 2 - 100, mono ? MONO : (t => SANS(t, 600)), 66, 28); ctx.fillText(valor, M + 50, y + 136);
    y += 195;
  };
  caja('Red', w.red || '—', false);
  if (w.clave && o.mostrarClave !== false) caja('Contraseña', w.clave, true);
  else if (!w.clave) caja('Contraseña', 'Sin contraseña', false);
  y += 35;

  // Dos QR: conectarse al Wi-Fi y la página
  const gap = 70, cw = (W - M * 2 - gap) / 2;
  const hq = await tarjetaQr(ctx, M, y, cw, textoWifi(w), 'Conéctate', 'Escanea con la cámara', o);
  await tarjetaQr(ctx, M + cw + gap, y, cw, o.url, o.tituloPagina || 'Síguenos', o.subPagina || 'Redes, contacto y reseñas', o);
  y += hq;

  // Pie: NFC + texto, centrado en el espacio que sobra
  const pie = o.pie ?? 'O acerca tu teléfono a nuestra tarjeta';
  if (pie) {
    ctx.font = SANS(40, 500);
    const tw = ajusta(ctx, pie, W - M * 2 - 140, t => SANS(t, 500), 40, 22) && ctx.measureText(pie).width;
    const yP = y + (H - M / 2 - y) / 2 + 14;
    const x0 = (W - (tw + 110)) / 2;
    nfc(ctx, x0 + 10, yP - 62, 76, lujo ? o.acento : ac);
    ctx.textAlign = 'left'; ctx.fillStyle = tc; ctx.fillText(pie, x0 + 110, yP);
  }
  return cv;
}
