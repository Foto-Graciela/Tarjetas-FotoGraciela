// CONEC-TA · piezas compartidas del panel y del formulario
import { TIPOS, icono } from '../kit/tarjeta-kit.js';

export const AMBIENTES = ['Elegante', 'Moderno', 'Minimalista', 'Divertido', 'Lujo', 'Natural', 'Tecnológico', 'Retro', 'Urbano', 'Romántico', 'Mexicano', 'Infantil'];
export const MODOS = ['Claro', 'Oscuro', 'Que Claude decida'];
export const ANIMACIONES = ['Sutil', 'Media', 'Llamativa'];
export const LETRAS = ['Que Claude decida', 'Elegante con serifa', 'Moderna sin serifa', 'Manuscrita / script', 'Gruesa e impactante', 'Redondeada y amigable', 'Máquina de escribir'];

/** Orden sugerido en el formulario */
export const TIPOS_PRINCIPALES = ['whatsapp', 'llamar', 'instagram', 'facebook', 'tiktok', 'maps', 'resena', 'web'];

export const escapa = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function toast(txt) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = txt; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600);
}

export function confirmar(titulo, texto, si = 'Sí', peligro = false) {
  return new Promise(ok => {
    const f = el(`<div class="dlg-fondo"><div class="dlg" role="dialog" aria-modal="true"><h3></h3><p></p>
      <div class="dlg-bts"><button class="bt sec" data-no>Cancelar</button><button class="bt ${peligro ? 'peligro' : 'pri'}" data-si></button></div></div></div>`);
    f.querySelector('h3').textContent = titulo; f.querySelector('p').textContent = texto; f.querySelector('[data-si]').textContent = si;
    document.body.appendChild(f);
    f.addEventListener('click', e => {
      if (e.target.closest('[data-si]')) { f.remove(); ok(true); }
      else if (e.target === f || e.target.closest('[data-no]')) { f.remove(); ok(false); }
    });
  });
}

/* ---------- Archivos ---------- */

export function aB64(blob) {
  return new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = mal; r.readAsDataURL(blob);
  });
}

/** Reduce fotos a máx. `max` px (JPG). PNG (logos con transparencia) se quedan en PNG. */
export async function comprimir(file, max = 2000, calidad = 0.86) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return file;
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { return file; }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  if (k === 1 && file.size < 1.5e6 && !/heic|heif/.test(file.type)) return file;
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const png = file.type === 'image/png';
  const blob = await new Promise(ok => c.toBlob(ok, png ? 'image/png' : 'image/jpeg', calidad));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + (png ? '.png' : '.jpg'), { type: blob.type });
}

export function tipoDe(file) {
  if (file.type) return file.type;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic' }[ext] || '';
}

export const pesoTxt = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';

const SVG = p => `<svg viewBox="0 0 24 24">${p}</svg>`;

/* ---------- Editor de enlaces ---------- */

/**
 * lista: [{ tipo, valor, etiqueta, mensaje, visible }]
 * completo: muestra texto del botón, ocultar y mover (panel). En el formulario se ve más sencillo.
 */
export function editorEnlaces(cont, lista, alCambiar, { completo = false } = {}) {
  const opts = Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${escapa(t.nombre)}</option>`).join('');
  const pinta = () => {
    cont.innerHTML = '';
    lista.forEach((e, i) => {
      const tipo = e.tipo in TIPOS ? e.tipo : 'otro', t = TIPOS[tipo];
      const fila = el(`<div class="enl ${e.visible === false ? 'oculto' : ''}">
        <div class="enl-cab">
          <span class="enl-ico">${icono(tipo)}</span>
          <select aria-label="Tipo de enlace">${opts}</select>
          ${completo ? `<button type="button" class="ib" data-sube title="Subir" aria-label="Subir">${SVG('<path d="M12 19V5M5 12l7-7 7 7"/>')}</button>
          <button type="button" class="ib" data-baja title="Bajar" aria-label="Bajar">${SVG('<path d="M12 5v14M5 12l7 7 7-7"/>')}</button>
          <button type="button" class="ib" data-ver title="Mostrar u ocultar" aria-label="Mostrar u ocultar">${SVG(e.visible === false ? '<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>' : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>')}</button>` : ''}
          <button type="button" class="ib" data-quita title="Quitar" aria-label="Quitar">${SVG('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>')}</button>
        </div>
        <input data-valor autocomplete="off">
        ${completo || tipo === 'otro' ? '<input data-etiqueta placeholder="Texto del botón (opcional)">' : ''}
        ${tipo === 'whatsapp' ? '<input data-mensaje placeholder="Mensaje que ya va escrito (opcional)">' : ''}
      </div>`);
      fila.querySelector('select').value = tipo;
      const v = fila.querySelector('[data-valor]'); v.value = e.valor || ''; v.placeholder = t.campo;
      v.inputMode = (tipo === 'whatsapp' || tipo === 'llamar') ? 'tel' : (tipo === 'correo' ? 'email' : 'url');
      const et = fila.querySelector('[data-etiqueta]'); if (et) et.value = e.etiqueta || '';
      const ms = fila.querySelector('[data-mensaje]'); if (ms) ms.value = e.mensaje || '';
      fila.querySelector('select').addEventListener('change', ev => { e.tipo = ev.target.value; pinta(); alCambiar(); });
      v.addEventListener('input', () => { e.valor = v.value; alCambiar(); });
      et?.addEventListener('input', () => { e.etiqueta = et.value; alCambiar(); });
      ms?.addEventListener('input', () => { e.mensaje = ms.value; alCambiar(); });
      fila.querySelector('[data-quita]').addEventListener('click', () => { lista.splice(i, 1); pinta(); alCambiar(); });
      fila.querySelector('[data-sube]')?.addEventListener('click', () => { if (i > 0) { [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; pinta(); alCambiar(); } });
      fila.querySelector('[data-baja]')?.addEventListener('click', () => { if (i < lista.length - 1) { [lista[i + 1], lista[i]] = [lista[i], lista[i + 1]]; pinta(); alCambiar(); } });
      fila.querySelector('[data-ver]')?.addEventListener('click', () => { e.visible = e.visible === false; pinta(); alCambiar(); });
      cont.appendChild(fila);
    });
    const agregar = el(`<div class="enl-agrega"><span>Agregar:</span></div>`);
    const rapidos = completo ? Object.keys(TIPOS) : [...TIPOS_PRINCIPALES, 'youtube', 'menu', 'pedidos', 'citas', 'correo', 'otro'];
    rapidos.forEach(k => {
      const b = el(`<button type="button" class="chip-bt">${icono(k)}<span>${escapa(TIPOS[k].nombre)}</span></button>`);
      b.addEventListener('click', () => {
        if (lista.length >= 30) return toast('Máximo 30 botones');
        lista.push({ tipo: k, valor: '', etiqueta: '', visible: true });
        pinta(); alCambiar();
        const ins = cont.querySelectorAll('[data-valor]'); ins[ins.length - 1]?.focus();
      });
      agregar.appendChild(b);
    });
    cont.appendChild(agregar);
  };
  pinta();
  return pinta;
}

/* ---------- Chips de opción ---------- */

export function chips(cont, opciones, valor, alCambiar, { multiple = false } = {}) {
  let sel = multiple ? new Set(Array.isArray(valor) ? valor : (valor ? [valor] : [])) : (valor || '');
  cont.classList.add('chips');
  cont.innerHTML = '';
  opciones.forEach(o => {
    const b = el(`<button type="button" class="opc"></button>`);
    b.textContent = o;
    b._marca = () => b.classList.toggle('on', multiple ? sel.has(o) : sel === o);
    b.addEventListener('click', () => {
      if (multiple) { sel.has(o) ? sel.delete(o) : sel.add(o); } else sel = sel === o ? '' : o;
      cont.querySelectorAll('.opc').forEach(x => x._marca());
      alCambiar(multiple ? [...sel] : sel);
    });
    b._marca();
    cont.appendChild(b);
  });
}

/* ---------- Colores ---------- */

export function editorColores(cont, lista, alCambiar) {
  const pinta = () => {
    cont.innerHTML = '';
    cont.classList.add('colores');
    lista.forEach((c, i) => {
      const f = el(`<span class="color"><input type="color" aria-label="Color ${i + 1}"><button type="button" aria-label="Quitar color">×</button></span>`);
      const inp = f.querySelector('input'); inp.value = /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000';
      inp.addEventListener('input', () => { lista[i] = inp.value; alCambiar(); });
      f.querySelector('button').addEventListener('click', () => { lista.splice(i, 1); pinta(); alCambiar(); });
      cont.appendChild(f);
    });
    if (lista.length < 5) {
      const b = el(`<button type="button" class="color-mas" aria-label="Agregar color">+</button>`);
      b.addEventListener('click', () => { lista.push(['#c5572a', '#241d16', '#f6efe5', '#d4a373', '#2a9d8f'][lista.length] || '#888888'); pinta(); alCambiar(); });
      cont.appendChild(b);
    }
  };
  pinta();
}

/** Estilos extra que usan panel y formulario */
export const CSS_CAMPOS = `
.enl{border:1.5px solid var(--line);border-radius:14px;padding:10px;margin-top:10px;background:var(--paper2)}
.enl.oculto{opacity:.55}
.enl-cab{display:flex;align-items:center;gap:2px}
.enl-cab select{flex:1;min-width:0;padding:9px 10px;height:42px}
.enl-cab .ib{width:32px;height:36px;flex:none}.enl-cab .ib svg{width:18px;height:18px}
.enl-cab select{margin-right:4px}
.enl-ico{width:34px;height:34px;display:grid;place-items:center;border-radius:10px;background:var(--acc-s);color:var(--acc2);flex:none}
.enl-ico svg{width:19px;height:19px}
.enl input{margin-top:8px}
.enl-agrega{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;align-items:center}
.enl-agrega>span{font-size:.8rem;color:var(--ink2);margin-right:4px}
.chip-bt{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:999px;border:1.5px solid var(--line2);background:#fff;font-size:.82rem}
.chip-bt svg{width:16px;height:16px}
.chip-bt:active{transform:scale(.96)}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.opc{height:38px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line2);background:#fff;font-size:.9rem}
.opc.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.colores{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.color{position:relative;width:52px;height:52px}
.color input{width:52px;height:52px;padding:0;border-radius:14px;border:2px solid var(--line2);cursor:pointer;overflow:hidden}
.color input::-webkit-color-swatch-wrapper{padding:0}.color input::-webkit-color-swatch{border:0;border-radius:12px}
.color button{position:absolute;top:-7px;right:-7px;width:22px;height:22px;border-radius:50%;background:var(--ink);color:#fff;font-size:14px;line-height:22px}
.color-mas{width:52px;height:52px;border-radius:14px;border:2px dashed var(--line2);font-size:1.5rem;color:var(--ink2)}
.archivos{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;margin-top:10px}
.arch{position:relative;border-radius:12px;overflow:hidden;background:var(--paper);aspect-ratio:1;border:1.5px solid var(--line)}
.arch img{width:100%;height:100%;object-fit:cover;display:block}
.arch .nom{position:absolute;inset:auto 0 0;padding:4px 6px;font-size:.68rem;background:rgba(0,0,0,.55);color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arch .x{position:absolute;top:5px;right:5px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:16px;line-height:26px}
.arch.doc{display:grid;place-items:center;text-align:center;padding:8px;font-size:.78rem;color:var(--ink2)}
.subir{display:flex;align-items:center;justify-content:center;gap:8px;min-height:96px;border:2px dashed var(--line2);border-radius:14px;color:var(--ink2);font-size:.9rem;cursor:pointer;text-align:center;padding:10px;background:var(--paper2)}
.subir input{display:none}
.subir svg{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8}
.subir.cargando{opacity:.6;pointer-events:none}
`;
