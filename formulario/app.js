// CONEC-TA · formulario del cliente
import { post, miniatura } from '../comun/api.js';
import { ESTUDIO } from '../comun/config.js';
import { el, escapa, toast, confirmar, editorEnlaces, chips, editorColores, AMBIENTES, MODOS, ANIMACIONES, LETRAS, CSS_CAMPOS } from '../comun/campos.js';
import { caja, CSS_CAJAS } from '../comun/cajas.js';

document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS_CAMPOS + CSS_CAJAS }));
const app = document.getElementById('app');
const TOKEN = new URLSearchParams(location.search).get('t') || '';
const LS = 'conecta-form-' + TOKEN.slice(0, 12);

let D = {}, ID = '', enviado = false, tG = null, guardando = false, pendiente = false;

async function inicio() {
  if (!TOKEN) return error('Falta el código de tu liga. Ábrela tal como te llegó por WhatsApp.');
  let r;
  try { r = await post({ a: 'f.abrir', t: TOKEN }); }
  catch (e) { return error(e.message); }
  ID = r.id; enviado = r.enviado; D = r.datos || {};
  // Si quedó algo en este teléfono sin llegar al servidor, lo recupera
  try {
    const loc = JSON.parse(localStorage.getItem(LS) || 'null');
    if (loc && !enviado && loc.pendiente) { Object.assign(D, loc.datos); pendiente = true; }
  } catch { }
  D.enlaces = D.enlaces || []; D.colores = D.colores || []; D.ambiente = Array.isArray(D.ambiente) ? D.ambiente : (D.ambiente ? [D.ambiente] : []);
  D.musica = D.musica || {}; D.wifi = D.wifi || {};
  if (!D.enlaces.length) D.enlaces = [{ tipo: 'whatsapp', valor: '', visible: true }, { tipo: 'instagram', valor: '', visible: true }, { tipo: 'facebook', valor: '', visible: true }, { tipo: 'maps', valor: '', visible: true }, { tipo: 'resena', valor: '', visible: true }];
  enviado ? gracias(true) : pinta();
  if (pendiente) guardarYa();
}

function error(msg) {
  app.innerHTML = '';
  const v = el(`<div class="fin"><h2>Ups</h2><p></p><a class="bt pri" style="margin-top:18px" target="_blank" rel="noopener">Escribir a Foto Estudio Graciela</a></div>`);
  v.querySelector('p').textContent = msg;
  v.querySelector('a').href = `https://wa.me/52${ESTUDIO.whatsapp}?text=${encodeURIComponent('Hola, mi liga del formulario de la tarjeta NFC no abre.')}`;
  app.appendChild(v);
}

/* ---------- Guardado ---------- */

const estado = t => { const e = app.querySelector('[data-guardado]'); if (e) e.textContent = t; };

function cambio() {
  pendiente = true;
  try { localStorage.setItem(LS, JSON.stringify({ pendiente: true, datos: limpio() })); } catch { }
  estado('Guardando…'); progreso();
  clearTimeout(tG); tG = setTimeout(guardarYa, 1500);
}

function limpio() {
  const o = { ...D };
  delete o.referencias; delete o.fotos; delete o.logo; delete o.menuPdf;
  if (o.musica) { o.musica = { ...o.musica }; delete o.musica.archivo; }
  return o;
}

async function guardarYa() {
  clearTimeout(tG);
  if (!pendiente || enviado) return;
  if (guardando) { tG = setTimeout(guardarYa, 700); return; }
  guardando = true; pendiente = false;
  try {
    await post({ a: 'f.guardar', t: TOKEN, datos: limpio() });
    try { localStorage.setItem(LS, JSON.stringify({ pendiente: false })); } catch { }
    estado('Guardado ✓ · puedes seguir después');
  } catch (e) { pendiente = true; estado('Sin conexión, se guarda en tu teléfono'); if (/ya se envi/i.test(e.message)) { enviado = true; gracias(true); } }
  guardando = false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) guardarYa(); });
addEventListener('pagehide', guardarYa);

/* ---------- Vista ---------- */

const campo = (etq, clave, { area = false, ayuda = '', ph = '', tipo = 'text', obj = D, req = false } = {}) => {
  const f = el(`<label class="campo"><span></span>${area ? '<textarea></textarea>' : '<input>'}${ayuda ? '<small></small>' : ''}</label>`);
  f.querySelector('span').innerHTML = escapa(etq) + (req ? ' <em>*</em>' : '');
  if (ayuda) f.querySelector('small').textContent = ayuda;
  const i = f.querySelector('input,textarea');
  if (!area) i.type = tipo;
  i.placeholder = ph; i.value = obj[clave] ?? '';
  i.addEventListener('input', () => { obj[clave] = tipo === 'number' ? (i.value === '' ? '' : Number(i.value)) : i.value; cambio(); });
  return f;
};

const seccion = (n, titulo, sub) => {
  const s = el(`<section class="sec"><div class="sec-cab"><span class="n">${n}</span><div><h2></h2><p></p></div></div><div class="card"></div></section>`);
  s.querySelector('h2').textContent = titulo; s.querySelector('p').textContent = sub;
  return [s, s.querySelector('.card')];
};

function pinta() {
  app.innerHTML = '';
  const v = el(`<div>
    <div class="hero"><p class="marca">Foto Estudio Graciela</p><h1>Tu tarjeta NFC</h1>
    <p>Llena lo que quieras que aparezca en tu página. Se guarda solo: puedes cerrar y seguir después con la misma liga.</p></div>
    <div class="prog"><span class="b"><i></i></span><small></small></div>
    <main><fieldset></fieldset></main>
    <div class="pie"><div class="in"><small data-guardado>Se guarda solo</small><button class="bt acc" data-enviar>Enviar</button></div></div></div>`);
  app.appendChild(v);
  const fs = v.querySelector('fieldset');

  let [s, c] = seccion(1, 'Tu negocio', 'Cómo te llamas y a qué te dedicas');
  c.append(campo('Nombre del negocio', 'negocio', { req: true }), campo('¿A qué se dedica?', 'giro', { ph: 'Ej. Sushi a domicilio, estética, consultorio…' }),
    campo('Frase o eslogan', 'eslogan', { ph: 'Opcional' }), campo('Descripción corta', 'descripcion', { area: true, ph: 'Opcional: dos o tres líneas sobre ti o tu negocio' }));
  const f2 = el('<div class="fila2"></div>'); f2.append(campo('Tu nombre (si es tarjeta personal)', 'persona'), campo('Puesto', 'puesto'));
  c.append(f2, campo('Dirección', 'direccion', { area: true }), campo('Horario', 'horario', { area: true, ph: 'Lun a Vie 9:00 a 18:00\nSáb 9:00 a 14:00' }));
  fs.appendChild(s);

  [s, c] = seccion(2, 'WhatsApp y redes', 'Deja vacío lo que no uses. Agrega más con los botones de abajo.');
  editorEnlaces(c, D.enlaces, cambio);
  c.appendChild(el(`<p style="margin-top:14px;font-size:.82rem;color:var(--ink2)"><b>Califícanos en Google:</b> entra a tu perfil de empresa de Google → "Pedir reseñas" → copia el link. Si no lo encuentras, déjalo vacío y nosotros te ayudamos.</p>`));
  const w = el('<div style="margin-top:16px"></div>');
  const fw = el('<div class="fila2"></div>'); fw.append(campo('Wi-Fi: nombre de la red', 'red', { obj: D.wifi, ph: 'Opcional' }), campo('Wi-Fi: contraseña', 'clave', { obj: D.wifi }));
  const tw = el(`<label class="toggle"><span>Mostrar el Wi-Fi en mi página</span><input type="checkbox"></label>`);
  tw.querySelector('input').checked = !!D.wifi.mostrar; tw.querySelector('input').addEventListener('change', e => { D.wifi.mostrar = e.target.checked; cambio(); });
  w.append(fw, tw); c.appendChild(w);
  fs.appendChild(s);

  [s, c] = seccion(3, '¿Qué quieres en tu página?', 'Cuéntanos con tus palabras');
  c.append(campo('¿Qué quieres que tenga y cómo te imaginas tu página?', 'queQuiero', { area: true, ph: 'Ej. Que se vea elegante, con mi menú, botón para pedir por WhatsApp y que la gente nos califique en Google…' }));
  fs.appendChild(s);

  [s, c] = seccion(4, 'Estilo', 'Elige lo que más te guste');
  const am = el('<div class="campo"><span>Ambiente (puedes elegir varios)</span><div></div></div>'); chips(am.lastChild, AMBIENTES, D.ambiente, x => { D.ambiente = x; cambio(); }, { multiple: true });
  const mo = el('<div class="campo"><span>Fondo</span><div></div></div>'); chips(mo.lastChild, MODOS, D.modo, x => { D.modo = x; cambio(); });
  const an = el('<div class="campo"><span>Animaciones</span><div></div></div>'); chips(an.lastChild, ANIMACIONES, D.animacion, x => { D.animacion = x; cambio(); });
  const le = el('<div class="campo"><span>Tipo de letra</span><div></div></div>'); chips(le.lastChild, LETRAS, D.letra, x => { D.letra = x; cambio(); });
  const co = el('<div class="campo"><span>Colores de tu marca</span><div></div><small>Toca + para agregar y luego toca el color para cambiarlo.</small></div>'); editorColores(co.children[1], D.colores, cambio);
  c.append(am, mo, an, le, co);
  fs.appendChild(s);

  [s, c] = seccion(5, 'Logo y referencias', 'Imágenes que nos ayuden a diseñar');
  const apiA = {
    subir: async (grupo, f) => { const r = await post({ a: 'f.subir', t: TOKEN, grupo, ...f }); toma(r.datos); progreso(); return D; },
    quitar: async fileId => { const r = await post({ a: 'f.quitar', t: TOKEN, fileId }); toma(r.datos); progreso(); return D; },
    mini: fid => miniatura(ID, fid),
    bloqueado: () => enviado
  };
  ['logo', 'referencia', 'foto', 'menu'].forEach(g => { const b = el('<div class="caja"></div>'); c.appendChild(b); caja(b, g, D, apiA, () => { }); });
  fs.appendChild(s);

  [s, c] = seccion(6, 'Música', 'Opcional: una canción que suene al abrir tu página');
  const bm = el('<div class="caja"></div>'); c.appendChild(bm); caja(bm, 'cancion', D, apiA, () => { });
  const fm = el('<div class="fila2"></div>'); fm.append(campo('Nombre de la canción', 'titulo', { obj: D.musica }), campo('¿Desde qué segundo empieza?', 'inicio', { obj: D.musica, tipo: 'number', ph: '0' }));
  c.appendChild(fm);
  fs.appendChild(s);

  [s, c] = seccion(7, 'Datos extra para diseños un poco más específicos', 'Todo lo que nos ayude a hacerla a tu gusto');
  c.append(campo('Detalles extra', 'extra', { area: true, ph: 'Ej. botones redondos, que se vea como mi local, usar mi frase "…", textura de madera, nada de rosa, que la foto del local salga arriba…' }),
    campo('Tu WhatsApp (por si tenemos dudas)', 'contactoCliente', { tipo: 'tel', ph: '10 dígitos' }));
  fs.appendChild(s);

  v.querySelector('[data-enviar]').addEventListener('click', enviar);
  progreso();
}

/** Solo toma del servidor los archivos */
function toma(d) {
  ['logo', 'referencias', 'fotos', 'menuPdf'].forEach(k => { D[k] = d[k]; });
  D.musica = D.musica || {}; if (d.musica && d.musica.archivo) D.musica.archivo = d.musica.archivo; else delete D.musica.archivo;
}

function progreso() {
  const checks = [D.negocio, D.giro, (D.enlaces || []).some(e => e.valor), D.queQuiero, (D.ambiente || []).length || D.modo, (D.colores || []).length, D.logo || (D.referencias || []).length, D.extra || D.contactoCliente];
  const n = checks.filter(Boolean).length, p = Math.round(n / checks.length * 100);
  const b = app.querySelector('.prog i'); if (b) b.style.width = p + '%';
  const s = app.querySelector('.prog small'); if (s) s.textContent = p + '% listo';
}

async function enviar() {
  if (!String(D.negocio || '').trim()) { toast('Falta el nombre del negocio'); app.querySelector('input')?.focus(); return; }
  if (!(D.enlaces || []).some(e => e.valor)) { toast('Agrega al menos un WhatsApp o una red'); return; }
  if (!await confirmar('¿Enviar ya?', 'Después de enviarlo ya no se puede cambiar desde aquí. Si te falta algo, puedes seguir llenándolo después.', 'Enviar')) return;
  const b = app.querySelector('[data-enviar]'); b.classList.add('cargando');
  clearTimeout(tG);
  try {
    await post({ a: 'f.enviar', t: TOKEN, datos: limpio() });
    enviado = true; pendiente = false;
    try { localStorage.removeItem(LS); } catch { }
    gracias(false);
  } catch (e) { toast(e.message); b.classList.remove('cargando'); }
}

function gracias(yaEstaba) {
  app.innerHTML = '';
  const v = el(`<div class="fin"><div class="ok"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></div>
    <h2>${yaEstaba ? 'Ya lo recibimos' : '¡Gracias!'}</h2>
    <p>${yaEstaba ? 'Tu formulario ya está enviado. Si quieres cambiar algo, escríbenos.' : 'Recibimos tus datos. Te avisamos por WhatsApp cuando tu página y tu tarjeta estén listas.'}</p>
    <a class="bt sec" style="margin-top:20px" target="_blank" rel="noopener">Escribir a Foto Estudio Graciela</a>
    <p class="marca" style="margin-top:40px;font-size:.72rem;letter-spacing:.18em;text-transform:uppercase"></p></div>`);
  v.querySelector('a').href = `https://wa.me/52${ESTUDIO.whatsapp}?text=${encodeURIComponent('Hola, es sobre mi tarjeta NFC' + (D.negocio ? ' de ' + D.negocio : '') + '.')}`;
  v.querySelector('.marca').textContent = ESTUDIO.nombre + ' · ' + ESTUDIO.lema;
  app.appendChild(v);
}

inicio();
