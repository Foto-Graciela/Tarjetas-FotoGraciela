// CONEC-TA · arma el prompt para Claude con todo lo de la tarjeta
import { TIPOS } from '../kit/tarjeta-kit.js';
import { DOMINIO } from './config.js';

const lin = (k, v) => v ? `- ${k}: ${v}\n` : '';

export function armarPrompt(t, d) {
  const url = DOMINIO + t.id + '/';
  const pv = d.pvc || {};
  let p = '';
  p += `Usa la skill **tarjeta-nfc-foto-graciela**.\n\n`;
  p += `Crea la página de la tarjeta NFC/PVC de "${d.negocio || t.id}" para Foto Estudio Graciela.\n`;
  p += `Adjunto el ZIP "tarjeta-${t.id}.zip" (descomprímelo: trae PROMPT.txt, datos.json, referencias/, logo/, fotos/, musica/ y menu/ si los hay).\n\n`;

  p += `## Dónde va\n`;
  p += `- Repo: Foto-Graciela/Tarjetas-FotoGraciela, rama main, carpeta \`${t.id}/\`\n`;
  p += `- Dirección final: ${url}\n`;
  p += `- La dirección NO debe cambiar nunca (va grabada en el chip NFC y en el QR impreso).\n\n`;

  p += `## Negocio\n`;
  p += lin('Nombre', d.negocio) + lin('Giro', d.giro) + lin('Eslogan', d.eslogan) + lin('Descripción', d.descripcion);
  p += lin('Persona', d.persona) + lin('Puesto', d.puesto) + lin('Dirección', d.direccion) + lin('Horario', d.horario);
  if (d.wifi && d.wifi.red) p += `- Wi-Fi: ${d.wifi.mostrar ? 'mostrar botón' : 'NO mostrar'} (red "${d.wifi.red}")\n`;
  p += `- Botón "Guardar contacto": ${d.vcard === false ? 'no' : 'sí'}\n\n`;

  const en = (d.enlaces || []).filter(e => e && e.valor);
  p += `## Botones (en este orden; los ocultos no van)\n`;
  if (!en.length) p += `- (sin botones todavía)\n`;
  en.forEach((e, i) => {
    const tn = (TIPOS[e.tipo] || TIPOS.otro).nombre;
    p += `${i + 1}. ${tn}${e.etiqueta ? ` — texto "${e.etiqueta}"` : ''}: ${e.valor}${e.mensaje ? ` (mensaje: "${e.mensaje}")` : ''}${e.visible === false ? ' [OCULTO]' : ''}\n`;
  });
  p += `Los botones se pintan desde los datos (kit), así Edgar los edita después en CONEC-TA sin tocar el diseño.\n\n`;

  p += `## Lo que quiere el cliente\n${(d.queQuiero || '(no escribió)').trim()}\n\n`;

  p += `## Estilo\n`;
  p += lin('Ambiente', (d.ambiente || []).join(', ')) + lin('Modo', d.modo) + lin('Animación', d.animacion) + lin('Letra', d.letra);
  p += lin('Colores', (d.colores || []).join(', '));
  const refs = d.referencias || [];
  p += `- Referencias: ${refs.length} imagen(es) en referencias/ — tómalas como guía de estilo, creatividad y composición (no las copies tal cual).\n`;
  refs.forEach((r, i) => { if (r.nota) p += `  - ${String(i + 1).padStart(2, '0')}: ${r.nota}\n`; });
  if (d.logo) p += `- Logo: logo/ (úsalo en la página y en el QR)\n`;
  if ((d.fotos || []).length) p += `- Fotos del negocio: ${(d.fotos || []).length} en fotos/\n`;
  if (d.menuPdf) p += `- Menú/catálogo en menu/ (cópialo a la carpeta y enlázalo)\n`;
  p += '\n';

  p += `## Música\n`;
  if (d.musica && d.musica.archivo) {
    p += `- Canción en musica/ ("${d.musica.archivo.nombre}")${d.musica.titulo ? ` — ${d.musica.titulo}` : ''}. Pásala a \`${t.id}/cancion.mp3\` (≤ 3 MB, 128 kbps)`;
    p += d.musica.inicio ? `, empieza en el segundo ${d.musica.inicio}` : '';
    p += `. Con disquito para quitarla.\n\n`;
  } else p += `- Sin música.\n\n`;

  p += `## Datos extra para el diseño\n${(d.extra || '(nada)').trim()}\n\n`;

  if (d.pvc) p += `## Tarjeta PVC (lo que elegiste en el panel, úsalo de guía)\n- Plantilla: ${pv.plantilla || ''} · orientación ${pv.orientacion === 'v' ? 'vertical' : 'horizontal'} · colores ${[pv.c1, pv.c2, pv.acento].filter(Boolean).join(', ')} · letra ${pv.letra || ''}\n\n`;
  if (d.notasEdgar) p += `## Notas de Edgar\n${d.notasEdgar.trim()}\n\n`;

  p += `## Entregables\n`;
  p += `1. \`${t.id}/index.html\` con diseño propio y animaciones, móvil primero.\n`;
  p += `2. \`${t.id}/datos.json\` (datos públicos) y conexión con el kit para que lo que Edgar cambie en CONEC-TA se vea solo.\n`;
  p += `3. \`${t.id}/portada.jpg\` 1200×630 para la vista previa en WhatsApp.\n`;
  p += `4. \`${t.id}/qr.png\` (1200×1200) y \`${t.id}/qr-tarjeta.png\` (CR80 1011×638, 300 dpi) con el QR a ${url}, con el mismo estilo de la página. Decodifícalos para comprobar.\n`;
  p += `5. Tarjeta PVC con el estilo de la página: \`${t.id}/tarjeta-anverso.png\` y \`${t.id}/tarjeta-reverso.png\` (CR80 ${pv.orientacion === 'v' ? '638×1011 vertical' : '1011×638 horizontal'}, 300 dpi, margen seguro de 4 mm). Anverso: logo, nombre${pv.linea2 ? ' y "' + pv.linea2 + '"' : ''} y datos de contacto; reverso: QR a ${url} + ícono NFC + "${pv.llamada || 'Acerca tu teléfono o escanea'}". Decodifica el QR.\n`;
  if (d.wifi && d.wifi.red) p += `6. Letrero Wi-Fi \`${t.id}/letrero-wifi.png\` de 6×8 pulgadas (1800×2400, 300 dpi) con el estilo de la página: logo, nombre, red "${d.wifi.red}" y su contraseña (está en datos.json), QR para conectarse (formato WIFI:T:WPA;S:…;P:…;;) y QR a ${url}. Decodifica los dos QR.\n`;
  p += `${d.wifi && d.wifi.red ? 7 : 6}. Actualiza archivos.txt, commit y push a main. Dame los links de todo.\n`;
  return p;
}
