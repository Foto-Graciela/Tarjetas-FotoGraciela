// CONEC-TA · conexión con el servidor (Apps Script)
import { API } from './config.js';

const DEMO = /[?&]demo\b/.test(location.search);
let demoMod;
const demo = () => demoMod ||= import('./demo.js');

export const esDemo = () => DEMO;
export const apiLista = () => !!API || DEMO;

export async function post(cuerpo) {
  if (DEMO) return (await demo()).demo(cuerpo);
  if (!API) throw new Error('Falta configurar la dirección del servidor (comun/config.js)');
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo), redirect: 'follow' }); }
  catch { throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.'); }
  let j;
  try { j = await r.json(); } catch { throw new Error('El servidor no respondió bien. Intenta de nuevo.'); }
  if (!j.ok) { const e = new Error(j.error || 'Error'); e.pin = !!j.pin; throw e; }
  return j;
}

export async function get(params) {
  if (DEMO) return (await demo()).demoGet(params);
  if (!API) throw new Error('Sin servidor');
  const r = await fetch(API + '?' + new URLSearchParams(params), { redirect: 'follow' });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Error');
  return j;
}

/** Miniatura de un archivo de Drive (solo imágenes), con caché en memoria. */
const cache = new Map();
export function miniatura(id, fileId, grande = false) {
  const k = fileId + (grande ? ':g' : '');
  if (!cache.has(k)) cache.set(k, get({ a: 'archivo', id, f: fileId, ...(grande ? { g: '1' } : {}) }).then(j => `data:${j.tipo};base64,${j.b64}`).catch(() => ''));
  return cache.get(k);
}
