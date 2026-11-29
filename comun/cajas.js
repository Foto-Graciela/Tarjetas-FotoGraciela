// CONEC-TA · cajas para subir archivos (logo, referencias, fotos, canción, menú)
import { el, escapa, toast, comprimir, tipoDe, aB64, pesoTxt, confirmar } from './campos.js';

const ICO_SUBIR = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>';

export const GRUPOS = {
  logo:       { titulo: 'Logo', ayuda: 'PNG con fondo transparente si lo tienes', acepta: 'image/*', max: 1, campo: d => d.logo ? [d.logo] : [] },
  referencia: { titulo: 'Referencias de diseño', ayuda: 'Capturas de páginas, tarjetas, colores o estilos que te gusten. Puedes escribir qué te gusta de cada una.', acepta: 'image/*', max: 15, campo: d => d.referencias || [], notas: true },
  foto:       { titulo: 'Fotos del negocio', ayuda: 'Local, productos, equipo… (opcional)', acepta: 'image/*', max: 12, campo: d => d.fotos || [] },
  cancion:    { titulo: 'Canción', ayuda: 'MP3 o M4A. Suena al abrir la página, con un disquito para quitarla.', acepta: 'audio/*,.mp3,.m4a', max: 1, campo: d => d.musica && d.musica.archivo ? [d.musica.archivo] : [] },
  menu:       { titulo: 'Menú o catálogo (PDF)', ayuda: 'Opcional', acepta: 'application/pdf,image/*', max: 1, campo: d => d.menuPdf ? [d.menuPdf] : [] }
};

/**
 * api: { subir(grupo, {nombre,tipo,b64,nota}) → datos, quitar(fileId) → datos, mini(fileId) → dataURL, bloqueado() → bool }
 * alCambiar(datos) cuando el servidor devuelve datos nuevos.
 */
export function caja(cont, grupo, datos, api, alCambiar) {
  const g = GRUPOS[grupo];
  const pinta = d => {
    datos = d;
    const lista = g.campo(d);
    cont.innerHTML = '';
    const cab = el(`<div class="caja-cab"><b></b><small></small></div>`);
    cab.querySelector('b').textContent = g.titulo + (g.max > 1 ? ` (${lista.length}/${g.max})` : '');
    cab.querySelector('small').textContent = g.ayuda;
    cont.appendChild(cab);
    const rej = el(`<div class="archivos"></div>`);
    lista.forEach(a => {
      const esImg = /^image\//.test(a.tipo);
      const c = el(`<div class="arch ${esImg ? '' : 'doc'}">${esImg ? '<img alt="">' : `<span>${grupo === 'cancion' ? '🎵' : '📄'}<br>${escapa(a.nombre)}<br>${pesoTxt(a.tam || 0)}</span>`}
        ${esImg ? `<span class="nom">${escapa(a.nombre)}</span>` : ''}<button type="button" class="x" aria-label="Quitar">×</button></div>`);
      if (esImg) api.mini(a.id).then(u => { if (u) c.querySelector('img').src = u; });
      c.querySelector('.x').addEventListener('click', async () => {
        if (api.bloqueado()) return;
        if (!await confirmar('¿Quitar archivo?', a.nombre, 'Quitar', true)) return;
        try { pinta(await api.quitar(a.id)); alCambiar(datos); } catch (e) { toast(e.message); }
      });
      rej.appendChild(c);
    });
    if (lista.length < g.max) {
      const s = el(`<label class="subir">${ICO_SUBIR}<span>${g.max === 1 && lista.length ? 'Cambiar' : 'Subir'} ${g.max > 1 ? 'imágenes' : ''}</span><input type="file"></label>`);
      const inp = s.querySelector('input');
      inp.accept = g.acepta; inp.multiple = g.max > 1;
      inp.addEventListener('change', async () => {
        const files = [...inp.files].slice(0, g.max - lista.length);
        if (!files.length || api.bloqueado()) return;
        let nota = '';
        if (g.notas) nota = (prompt('¿Qué te gusta de ' + (files.length > 1 ? 'estas imágenes' : 'esta imagen') + '? (opcional: colores, letras, forma de los botones…)') || '').slice(0, 300);
        s.classList.add('cargando');
        let n = 0;
        for (const f0 of files) {
          s.querySelector('span').textContent = `Subiendo ${++n} de ${files.length}…`;
          try {
            const f = /^image\//.test(f0.type) ? await comprimir(f0, grupo === 'logo' ? 1600 : 2200) : f0;
            const tipo = tipoDe(f);
            if (f.size > 24e6) { toast(f0.name + ': pesa más de 24 MB'); continue; }
            const d = await api.subir(grupo, { nombre: f0.name, tipo, b64: await aB64(f), nota });
            datos = d;
          } catch (e) { toast(f0.name + ': ' + e.message); }
        }
        pinta(datos); alCambiar(datos);
      });
      rej.appendChild(s);
    }
    cont.appendChild(rej);
    if (g.notas && lista.some(a => a.nota)) {
      const n = el(`<ul class="notas"></ul>`);
      lista.forEach((a, i) => { if (a.nota) { const li = document.createElement('li'); li.textContent = `${i + 1}. ${a.nota}`; n.appendChild(li); } });
      cont.appendChild(n);
    }
  };
  pinta(datos);
  return pinta;
}

export const CSS_CAJAS = `
.caja{margin-top:18px}
.caja-cab b{display:block;font-size:.95rem}
.caja-cab small{display:block;color:var(--ink2);font-size:.8rem;margin-top:2px}
.notas{margin:8px 0 0 18px;color:var(--ink2);font-size:.82rem}
`;
