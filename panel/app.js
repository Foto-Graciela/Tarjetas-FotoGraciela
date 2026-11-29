// CONEC-TA · panel de Edgar
import { post, apiLista, miniatura, esDemo } from '../comun/api.js';
import { DOMINIO } from '../comun/config.js';
import { el, escapa, toast, confirmar, editorEnlaces, chips, editorColores, AMBIENTES, MODOS, ANIMACIONES, LETRAS, CSS_CAMPOS } from '../comun/campos.js';
import { caja, CSS_CAJAS } from '../comun/cajas.js';
import { armarPrompt } from '../comun/prompt.js';
import { crearImagenQr, aPng300, FORMATOS, FUENTES } from '../comun/qr-imagen.js';
import { urlTarjeta } from '../kit/tarjeta-kit.js';
import { dibujarTarjeta, contactosDe, PLANTILLAS } from '../comun/pvc.js';
import { dibujarLetrero, textoWifi } from '../comun/letrero.js';

document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS_CAMPOS + CSS_CAJAS }));
const app = document.getElementById('app');

const ESTADOS = {
  borrador: ['Borrador', ''], formulario: ['Esperando formulario', 'wait'], recibido: ['Formulario recibido', 'acc'],
  diseno: ['En diseño', 'wait'], publicada: ['Publicada', 'ok'], pausada: ['Pausada', 'no']
};

let PIN = '';
try { PIN = localStorage.getItem('conecta-pin') || sessionStorage.getItem('conecta-pin') || ''; } catch { }
const api = (a, extra = {}) => post({ a, pin: PIN, ...extra }).catch(e => { if (e.pin) { salir(); } throw e; });

function salir() {
  PIN = '';
  try { localStorage.removeItem('conecta-pin'); sessionStorage.removeItem('conecta-pin'); } catch { }
  acceso('Vuelve a escribir la contraseña');
}

/* ---------- Acceso ---------- */

function acceso(msg = '') {
  app.innerHTML = '';
  const v = el(`<div class="acceso">
    <div class="logo">CONEC<b>-</b>TA</div>
    <p class="sub">Tarjetas NFC · Foto Estudio Graciela</p>
    <form>
      ${apiLista() ? '' : '<p class="aviso-api">Falta pegar la dirección del servidor en <b>comun/config.js</b>. Mientras, puedes ver el panel con datos de prueba agregando <b>?demo</b> a la dirección.</p>'}
      <label class="campo ver-clave"><span>Contraseña</span><input type="password" autocomplete="current-password" required><button type="button">Ver</button></label>
      <label class="toggle"><span>Recordar en este dispositivo</span><input type="checkbox" checked></label>
      <button class="bt pri ancho" style="margin-top:18px">Entrar</button>
      <p class="err"></p>
    </form>
    <p class="marca">Foto Estudio Graciela</p></div>`);
  const f = v.querySelector('form'), inp = f.querySelector('input[type=password]'), err = f.querySelector('.err');
  err.textContent = msg;
  f.querySelector('.ver-clave button').addEventListener('click', () => { inp.type = inp.type === 'password' ? 'text' : 'password'; });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const b = f.querySelector('.bt'); b.classList.add('cargando'); err.textContent = '';
    try {
      await post({ a: 'login', pin: inp.value });
      PIN = inp.value;
      try { (f.querySelector('input[type=checkbox]').checked ? localStorage : sessionStorage).setItem('conecta-pin', PIN); } catch { }
      lista();
    } catch (x) { err.textContent = x.pin ? 'Contraseña incorrecta' : x.message; }
    b.classList.remove('cargando');
  });
  app.appendChild(v);
  inp.focus();
}

/* ---------- Lista ---------- */

let filtro = '';
async function lista() {
  app.innerHTML = '';
  const v = el(`<div>
    <header class="barra"><h1>CONEC<b>-</b>TA</h1>
      <button class="ib" data-publicar title="Publicar ahora" aria-label="Publicar ahora"><svg viewBox="0 0 24 24"><path d="M12 2v13M5 9l7-7 7 7M4 22h16"/></svg></button>
      <button class="ib" data-salir title="Salir" aria-label="Salir"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg></button></header>
    <main>
      <input class="busca" type="search" placeholder="Buscar tarjeta…" aria-label="Buscar">
      <div class="filtros"></div>
      <div class="stats"></div>
      <div data-lista><div class="cargador"></div></div>
    </main>
    <button class="bt acc fab" data-nueva><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Nueva tarjeta</button></div>`);
  app.appendChild(v);
  v.querySelector('[data-salir]').addEventListener('click', salir);
  v.querySelector('[data-nueva]').addEventListener('click', nueva);
  v.querySelector('[data-publicar]').addEventListener('click', publicarAhora);
  let todas = [];
  try { todas = (await api('lista')).tarjetas; } catch (e) { v.querySelector('[data-lista]').innerHTML = `<p class="vacio">${escapa(e.message)}</p>`; return; }
  const est = v.querySelector('.stats');
  est.innerHTML = `<div><b>${todas.length}</b><small>Tarjetas</small></div><div><b>${todas.filter(t => t.estado === 'publicada').length}</b><small>Publicadas</small></div><div><b>${todas.reduce((s, t) => s + t.visitas, 0)}</b><small>Visitas</small></div>`;
  const fl = v.querySelector('.filtros');
  let estadoSel = '';
  [['', 'Todas'], ...Object.entries(ESTADOS).map(([k, x]) => [k, x[0]])].forEach(([k, n]) => {
    const cuantas = k ? todas.filter(t => t.estado === k).length : todas.length;
    if (k && !cuantas) return;
    const b = el(`<button class="tab ${k === estadoSel ? 'on' : ''}"></button>`); b.textContent = `${n} (${cuantas})`;
    b.addEventListener('click', () => { estadoSel = k; fl.querySelectorAll('.tab').forEach(x => x.classList.remove('on')); b.classList.add('on'); pinta(); });
    fl.appendChild(b);
  });
  const busca = v.querySelector('.busca'); busca.value = filtro;
  const cont = v.querySelector('[data-lista]');
  const pinta = () => {
    const q = filtro.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const l = todas.filter(t => (!estadoSel || t.estado === estadoSel) && (!q || (t.negocio + ' ' + t.id + ' ' + t.giro).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)));
    cont.innerHTML = '';
    if (!l.length) { cont.innerHTML = `<div class="vacio"><h3>${todas.length ? 'Sin resultados' : 'Aún no hay tarjetas'}</h3><p>${todas.length ? '' : 'Crea la primera con el botón de abajo.'}</p></div>`; return; }
    l.forEach(t => {
      const [n, c] = ESTADOS[t.estado] || ESTADOS.borrador;
      const f = el(`<button class="card tarj"><div class="av"></div><div class="tx"><h3></h3><small></small></div>
        <div class="der"><span class="chip ${c}">${n}</span><small>${t.visitas} visitas</small></div></button>`);
      f.querySelector('.av').textContent = (t.negocio || t.id).charAt(0).toUpperCase();
      if (t.logo) miniatura(t.id, t.logo).then(u => { if (u) f.querySelector('.av').innerHTML = `<img src="${u}" alt="">`; });
      f.querySelector('h3').textContent = t.negocio || t.id;
      f.querySelector('small').textContent = (t.giro ? t.giro + ' · ' : '') + '/' + t.id;
      f.addEventListener('click', () => abrir(t.id));
      cont.appendChild(f);
    });
  };
  busca.addEventListener('input', () => { filtro = busca.value; pinta(); });
  pinta();
}

async function publicarAhora() {
  await confirmar('Publicación automática', 'Todo lo que Claude sube a GitHub se publica solo en nfc-foto-graciela.web.app en máximo 10 minutos. Los cambios que haces aquí (teléfonos, redes, horario) se ven al instante.', 'Entendido');
}

function nueva() {
  const h = el(`<div class="hoja"><div class="in"><div class="tira"></div><h2 style="font-size:1.6rem">Nueva tarjeta</h2>
    <label class="campo"><span>Nombre del negocio o persona <em>*</em></span><input data-n placeholder="Ej. Kyozo Roll" required></label>
    <label class="campo"><span>Dirección de la página</span><input data-id autocapitalize="off" spellcheck="false"><small data-url></small></label>
    <label class="campo"><span>WhatsApp del cliente (para mandarle el formulario)</span><input data-tel inputmode="tel" placeholder="10 dígitos"></label>
    <div class="fila-bts"><button class="bt sec" data-no>Cancelar</button><button class="bt pri" data-si style="flex:1">Crear</button></div></div></div>`);
  document.body.appendChild(h);
  const n = h.querySelector('[data-n]'), id = h.querySelector('[data-id]'), u = h.querySelector('[data-url]');
  let tocado = false;
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const pintaU = () => { u.textContent = DOMINIO + (slug(id.value) || '…') + '/'; };
  n.addEventListener('input', () => { if (!tocado) id.value = slug(n.value); pintaU(); });
  id.addEventListener('input', () => { tocado = true; pintaU(); });
  pintaU();
  h.addEventListener('click', e => { if (e.target === h || e.target.closest('[data-no]')) h.remove(); });
  h.querySelector('[data-si]').addEventListener('click', async e => {
    if (!n.value.trim()) return n.focus();
    const b = e.currentTarget; b.classList.add('cargando');
    try {
      const datos = { negocio: n.value.trim(), contactoCliente: h.querySelector('[data-tel]').value.trim(), enlaces: [], colores: [], ambiente: [], vcard: true };
      const r = await api('crear', { id: slug(id.value || n.value), negocio: n.value.trim(), datos });
      h.remove(); abrir(r.tarjeta.id);
    } catch (x) { toast(x.message); b.classList.remove('cargando'); }
  });
  n.focus();
}

/* ---------- Editor ---------- */

let T = null, D = null, tabActual = 'datos', tGuardar = null, guardando = false, pendiente = false;

async function abrir(id) {
  app.innerHTML = '<div class="cargador"></div>';
  try { const r = await api('leer', { id }); T = r.tarjeta; D = r.datos; }
  catch (e) { toast(e.message); return lista(); }
  D.enlaces = D.enlaces || []; D.colores = D.colores || []; D.ambiente = Array.isArray(D.ambiente) ? D.ambiente : (D.ambiente ? [D.ambiente] : []);
  D.musica = D.musica || {}; D.wifi = D.wifi || {};
  editor();
}

const tabs = [['datos', 'Datos'], ['botones', 'Botones'], ['diseno', 'Diseño'], ['archivos', 'Archivos'], ['compartir', 'Formulario y NFC'], ['pvc', 'Tarjeta PVC'], ['letrero', 'Letrero Wi-Fi'], ['qr', 'Imagen QR'], ['claude', 'Claude']];

function editor() {
  app.innerHTML = '';
  const [n, c] = ESTADOS[T.estado] || ESTADOS.borrador;
  const v = el(`<div>
    <header class="barra">
      <button class="ib" data-atras aria-label="Volver"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <h1></h1><span class="estado-guardado"></span>
      <a class="ib" data-ver target="_blank" rel="noopener" title="Ver página" aria-label="Ver página"><svg viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg></a>
    </header>
    <nav class="tabs" role="tablist"></nav>
    <main><div class="sec"></div></main></div>`);
  v.querySelector('h1').textContent = D.negocio || T.id;
  v.querySelector('[data-ver]').href = urlTarjeta(T.id);
  v.querySelector('[data-atras]').addEventListener('click', async () => { await guardarYa(); lista(); });
  const nav = v.querySelector('.tabs');
  tabs.forEach(([k, n]) => {
    const b = el(`<button class="tab" role="tab"></button>`); b.textContent = n;
    b.classList.toggle('on', k === tabActual);
    b.addEventListener('click', () => { tabActual = k; nav.querySelectorAll('.tab').forEach(x => x.classList.remove('on')); b.classList.add('on'); pintaTab(); });
    nav.appendChild(b);
  });
  app.appendChild(v);
  pintaTab();
  marca(`<span class="chip ${c}">${n}</span>`);
}

function marca(html) { const e = app.querySelector('.estado-guardado'); if (e) e.innerHTML = html; }

function cambio() {
  marca('Guardando…');
  pendiente = true;
  clearTimeout(tGuardar); tGuardar = setTimeout(guardarYa, 1200);
}

async function guardarYa() {
  clearTimeout(tGuardar);
  if (!pendiente) return;
  if (guardando) { tGuardar = setTimeout(guardarYa, 600); return; }
  guardando = true; pendiente = false;
  try {
    const r = await api('guardar', { id: T.id, datos: D });
    T = r.tarjeta;
    marca('Guardado ✓');
    const h = app.querySelector('.barra h1'); if (h) h.textContent = D.negocio || T.id;
  } catch (e) { pendiente = true; marca('Sin guardar'); toast(e.message); }
  guardando = false;
}
addEventListener('beforeunload', e => { if (pendiente) { guardarYa(); e.preventDefault(); } });

const campo = (etq, clave, { tipo = 'text', area = false, ayuda = '', ph = '', obj = D } = {}) => {
  const f = el(`<label class="campo"><span></span>${area ? '<textarea></textarea>' : '<input>'}${ayuda ? '<small></small>' : ''}</label>`);
  f.querySelector('span').textContent = etq;
  if (ayuda) f.querySelector('small').textContent = ayuda;
  const i = f.querySelector('input,textarea');
  if (!area) i.type = tipo;
  i.placeholder = ph; i.value = obj[clave] ?? '';
  i.addEventListener('input', () => { obj[clave] = tipo === 'number' ? (i.value === '' ? '' : Number(i.value)) : i.value; cambio(); });
  return f;
};

const toggle = (etq, valor, alCambiar) => {
  const t = el(`<label class="toggle"><span></span><input type="checkbox"></label>`);
  t.querySelector('span').textContent = etq;
  const i = t.querySelector('input'); i.checked = !!valor;
  i.addEventListener('change', () => alCambiar(i.checked));
  return t;
};

function pintaTab() {
  const s = app.querySelector('.sec');
  s.innerHTML = '';
  ({ datos: tabDatos, botones: tabBotones, diseno: tabDiseno, archivos: tabArchivos, compartir: tabCompartir, pvc: tabPvc, letrero: tabLetrero, qr: tabQr, claude: tabClaude })[tabActual](s);
}

function tabDatos(s) {
  s.append(el('<h2>Datos del negocio</h2>'), el('<p class="ayuda">Lo que cambies aquí se ve en la página en vivo (sin volver a pedir a Claude).</p>'));
  const c = el('<div class="card"></div>');
  c.append(campo('Nombre del negocio', 'negocio'), campo('Giro', 'giro', { ph: 'Ej. Sushi, estética, abogado…' }), campo('Eslogan o frase', 'eslogan'),
    campo('Descripción corta', 'descripcion', { area: true }));
  const f2 = el('<div class="fila2"></div>'); f2.append(campo('Persona (si es tarjeta personal)', 'persona'), campo('Puesto', 'puesto'));
  c.append(f2, campo('Dirección', 'direccion', { area: true }), campo('Horario', 'horario', { area: true, ph: 'Lun a Sáb 9:00 a 19:45\nDom 9:00 a 13:45' }));
  c.append(toggle('Botón "Guardar contacto"', D.vcard !== false, v => { D.vcard = v; cambio(); }));
  s.appendChild(c);
  const w = el('<div class="card"><h3 style="font-size:1.3rem">Wi-Fi del lugar</h3><p class="ayuda" style="color:var(--ink2);font-size:.85rem">Opcional: el cliente toca "Wi-Fi" y ve la clave y un QR para conectarse.</p></div>');
  const f3 = el('<div class="fila2"></div>'); f3.append(campo('Nombre de la red', 'red', { obj: D.wifi }), campo('Contraseña', 'clave', { obj: D.wifi }));
  w.append(f3, toggle('Mostrar en la página', D.wifi.mostrar, v => { D.wifi.mostrar = v; cambio(); }));
  s.appendChild(w);
  const est = el(`<div class="card"><h3 style="font-size:1.3rem">Estado</h3><div class="fila-bts" data-est></div>
    <div class="fila-bts" style="margin-top:22px"><button class="bt peligro chico" data-borrar>Borrar tarjeta</button></div></div>`);
  Object.entries(ESTADOS).forEach(([k, [n]]) => {
    const b = el(`<button class="opc ${T.estado === k ? 'on' : ''}"></button>`); b.textContent = n;
    b.addEventListener('click', async () => { try { T = (await api('estado', { id: T.id, estado: k })).tarjeta; editor(); toast(k === 'pausada' ? 'La página muestra "no disponible"' : 'Estado: ' + n); } catch (e) { toast(e.message); } });
    est.querySelector('[data-est]').appendChild(b);
  });
  est.querySelector('[data-borrar]').addEventListener('click', async () => {
    if (!await confirmar('¿Borrar esta tarjeta?', 'Se borra de la lista y su carpeta de Drive va a la papelera. La página publicada sigue hasta que quites su carpeta del repo.', 'Borrar', true)) return;
    try { await api('borrar', { id: T.id }); pendiente = false; lista(); } catch (e) { toast(e.message); }
  });
  s.appendChild(est);
}

function tabBotones(s) {
  s.append(el('<h2>Botones</h2>'), el('<p class="ayuda">WhatsApp, redes, "Califícanos en Google", ubicación… Ordénalos con las flechas y oculta los que no quieras sin borrarlos.</p>'));
  const c = el('<div class="card"></div>'); s.appendChild(c);
  editorEnlaces(c, D.enlaces, cambio, { completo: true });
  s.appendChild(el(`<p class="ayuda" style="margin-top:14px">Para el link de reseñas: en Google Business Profile → "Pedir reseñas" → copiar el link (empieza con g.page/r/…).</p>`));
}

function tabDiseno(s) {
  s.append(el('<h2>Diseño</h2>'), el('<p class="ayuda">Esto lo usa Claude para crear la página. No cambia la página ya hecha.</p>'));
  const c = el('<div class="card"></div>');
  c.append(campo('¿Qué quiere en su página?', 'queQuiero', { area: true, ph: 'Ej. Que se vea elegante, con el menú, botón de pedidos y que resalte la reseña de Google…' }));
  const am = el('<div class="campo"><span>Ambiente</span><div></div></div>'); chips(am.lastChild, AMBIENTES, D.ambiente, v => { D.ambiente = v; cambio(); }, { multiple: true });
  const mo = el('<div class="campo"><span>Modo</span><div></div></div>'); chips(mo.lastChild, MODOS, D.modo, v => { D.modo = v; cambio(); });
  const an = el('<div class="campo"><span>Animaciones</span><div></div></div>'); chips(an.lastChild, ANIMACIONES, D.animacion, v => { D.animacion = v; cambio(); });
  const le = el('<div class="campo"><span>Tipo de letra</span><div></div></div>'); chips(le.lastChild, LETRAS, D.letra, v => { D.letra = v; cambio(); });
  const co = el('<div class="campo"><span>Colores</span><div></div></div>'); editorColores(co.lastChild, D.colores, cambio);
  c.append(am, mo, an, le, co);
  s.appendChild(c);
  const m = el('<div class="card"><h3 style="font-size:1.3rem">Música</h3><p class="ayuda" style="color:var(--ink2);font-size:.85rem">La canción se sube en Archivos.</p></div>');
  const f = el('<div class="fila2"></div>'); f.append(campo('Canción / artista', 'titulo', { obj: D.musica }), campo('Empezar en el segundo', 'inicio', { tipo: 'number', obj: D.musica, ph: '0' }));
  m.appendChild(f); s.appendChild(m);
  const x = el('<div class="card"></div>');
  x.append(campo('Datos extra para diseños un poco más específicos', 'extra', { area: true, ph: 'Detalles finos: forma de los botones, textura, iconos, frases, qué NO quiere…' }),
    campo('Notas tuyas para Claude (el cliente no las ve)', 'notasEdgar', { area: true }));
  s.appendChild(x);
}

function tabArchivos(s) {
  s.append(el('<h2>Archivos</h2>'), el('<p class="ayuda">Todo se guarda en Drive, en la carpeta de esta tarjeta.</p>'));
  if (T.carpeta) { const a = el('<a class="bt chico sec" target="_blank" rel="noopener" style="margin-top:10px">Abrir carpeta en Drive</a>'); a.href = T.carpeta; s.appendChild(a); }
  const c = el('<div class="card"></div>'); s.appendChild(c);
  const apiA = {
    subir: async (grupo, f) => { const r = await api('subir', { id: T.id, grupo, ...f }); mezcla(r.datos); return D; },
    quitar: async fileId => { const r = await api('quitar', { id: T.id, fileId }); mezcla(r.datos); return D; },
    mini: fid => miniatura(T.id, fid),
    bloqueado: () => false
  };
  ['logo', 'referencia', 'foto', 'cancion', 'menu'].forEach(g => { const b = el('<div class="caja"></div>'); c.appendChild(b); caja(b, g, D, apiA, () => { }); });
}

/** Solo toma del servidor los archivos (lo demás puede tener cambios sin guardar). */
function mezcla(d) {
  ['logo', 'referencias', 'fotos', 'menuPdf'].forEach(k => { if (d[k] === undefined) delete D[k]; else D[k] = d[k]; });
  D.musica = D.musica || {}; if (d.musica && d.musica.archivo) D.musica.archivo = d.musica.archivo; else delete D.musica.archivo;
}

function tabCompartir(s) {
  const ligaF = esDemo() ? new URL('../formulario/?demo&t=' + T.token, location.href).href : DOMINIO + 'formulario/?t=' + T.token;
  const ligaP = urlTarjeta(T.id);
  s.append(el('<h2>Formulario y NFC</h2>'));
  const f = el(`<div class="card"><h3 style="font-size:1.3rem">Formulario para el cliente</h3>
    <p class="ayuda" style="color:var(--ink2);font-size:.88rem">Se guarda solo. Cuando lo envía, se bloquea y te llega un correo. También puedes llenarlo tú.</p>
    <div class="liga"><input readonly aria-label="Liga del formulario"><button class="bt chico" data-copia>Copiar</button></div>
    <div class="fila-bts"><a class="bt acc chico" data-wa target="_blank" rel="noopener">Mandar por WhatsApp</a><a class="bt chico sec" data-abre target="_blank" rel="noopener">Abrir</a>
    <button class="bt chico sec" data-token>Nueva liga</button>${T.enviado ? '<button class="bt chico sec" data-desb>Dejar que lo edite otra vez</button>' : ''}</div>
    <p style="margin-top:10px">${T.enviado ? '<span class="chip ok">Ya lo envió</span>' : '<span class="chip wait">Aún no lo envía</span>'}</p></div>`);
  f.querySelector('input').value = ligaF;
  f.querySelector('[data-abre]').href = ligaF;
  const tel = String(D.contactoCliente || '').replace(/\D/g, '');
  const msg = `Hola${D.negocio ? ' ' + D.negocio : ''} 👋 Aquí puedes llenar los datos de tu tarjeta NFC (redes, WhatsApp, estilo y referencias). Se guarda solo:\n${ligaF}\n\nFoto Estudio Graciela`;
  f.querySelector('[data-wa]').href = `https://wa.me/${tel.length === 10 ? '52' + tel : tel}?text=${encodeURIComponent(msg)}`;
  f.querySelector('[data-copia]').addEventListener('click', () => copiar(ligaF));
  f.querySelector('[data-token]').addEventListener('click', async () => {
    if (!await confirmar('¿Crear liga nueva?', 'La liga anterior deja de funcionar.', 'Crear')) return;
    try { T = (await api('nuevoToken', { id: T.id })).tarjeta; pintaTab(); toast('Liga nueva lista'); } catch (e) { toast(e.message); }
  });
  f.querySelector('[data-desb]')?.addEventListener('click', async () => { try { T = (await api('desbloquear', { id: T.id })).tarjeta; pintaTab(); toast('Ya puede editarlo'); } catch (e) { toast(e.message); } });
  s.appendChild(f);
  s.appendChild(campo('WhatsApp del cliente', 'contactoCliente', { tipo: 'tel', ph: '10 dígitos' }));

  const p = el(`<div class="card"><h3 style="font-size:1.3rem">Página de la tarjeta</h3>
    <div class="liga"><input readonly aria-label="Liga de la página"><button class="bt chico" data-copia>Copiar</button></div>
    <div class="stats"><div><b>${T.visitas}</b><small>Visitas</small></div><div><b>${(D.enlaces || []).filter(e => e.valor && e.visible !== false).length}</b><small>Botones</small></div><div><b>${(D.referencias || []).length}</b><small>Referencias</small></div></div>
    <h3 style="font-size:1.15rem;margin-top:18px">Grabar el chip NFC</h3>
    <div class="paso"><b>1</b><span>Usa chips <b>NTAG213</b> o <b>NTAG215</b> (los de tarjeta PVC NFC normales).</span></div>
    <div class="paso"><b>2</b><span>En el teléfono abre <b>NFC Tools</b> → Escribir → Agregar registro → <b>URL</b> y pega la liga de arriba.</span></div>
    <div class="paso"><b>3</b><span>Acerca la tarjeta y escribe. Prueba con un iPhone y un Android.</span></div>
    <div class="paso"><b>4</b><span>Opcional: "Bloquear" la etiqueta para que nadie la cambie. Como la página se edita aquí, nunca hace falta volver a grabarla.</span></div></div>`);
  p.querySelector('input').value = ligaP;
  p.querySelector('[data-copia]').addEventListener('click', () => copiar(ligaP));
  s.appendChild(p);
}

async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { prompt('Copia:', t); } }


/* ---------- Tarjeta PVC ---------- */

const imgs = {};
async function imagenDrive(item) {
  if (!item) return null;
  if (imgs[item.id]) return imgs[item.id];
  const u = await miniatura(T.id, item.id, true); if (!u) return null;
  const im = new Image(); im.src = u; try { await im.decode(); } catch { return null; }
  return (imgs[item.id] = im);
}

function opcionesPvc() {
  const col = D.colores || [];
  const base = {
    plantilla: 'elegante', orientacion: 'h', c1: col[0] || '#241d16', c2: col[1] || '#c5572a', acento: col[2] || '#d8b07a',
    letra: 'Cormorant Garamond', nombre: D.negocio || '', linea2: D.giro || D.eslogan || '', ocultos: [], logoTinte: 'auto',
    logoReverso: true, usarFoto: true, estiloQr: 'redondo', tintaQr: '#111111', logoEnQr: false, llamada: 'Acerca tu teléfono o escanea'
  };
  D.pvc = D.pvc || {};
  Object.keys(base).forEach(k => { if (D.pvc[k] === undefined) D.pvc[k] = base[k]; });
  return D.pvc;
}

async function opcionesDibujo(lado, extra = {}) {
  const v = opcionesPvc();
  const logo = await imagenDrive(D.logo);
  const foto = v.usarFoto ? await imagenDrive((D.fotos || [])[0]) : null;
  const contactos = contactosDe(D).filter(c => !v.ocultos.includes(c.texto));
  return { ...v, ...extra, lado, logo, foto, contactos, url: urlTarjeta(T.id) };
}

function tabPvc(s) {
  const v = opcionesPvc();
  s.append(el('<h2>Tarjeta PVC</h2>'), el('<p class="ayuda">Diseño del anverso y reverso para imprimir en la Zebra con cardPresso (CR80 · 85.6 × 54 mm · 300 dpi). El reverso lleva el QR a la página; el chip NFC va dentro de la tarjeta.</p>'));

  const vista = el(`<div class="card"><div class="pvc-vista"><figure><canvas data-a></canvas><figcaption>Anverso</figcaption></figure><figure><canvas data-r></canvas><figcaption>Reverso</figcaption></figure></div>
    <div class="fila-bts"><button class="bt pri" data-ba>Descargar anverso</button><button class="bt pri" data-br>Descargar reverso</button><button class="bt sec" data-bb>Descargar ambos</button></div></div>`);
  s.appendChild(vista);

  const pl = el('<div class="card"><h3 style="font-size:1.3rem">Plantilla</h3><div class="pvc-plantillas"></div></div>');
  s.appendChild(pl);
  const rejP = pl.querySelector('.pvc-plantillas');
  Object.entries(PLANTILLAS).forEach(([k, n]) => {
    const b = el(`<button type="button" class="pvc-pl ${v.plantilla === k ? 'on' : ''}"><canvas></canvas><span></span></button>`);
    b.querySelector('span').textContent = n; b.dataset.k = k;
    b.addEventListener('click', () => { v.plantilla = k; rejP.querySelectorAll('.pvc-pl').forEach(x => x.classList.toggle('on', x === b)); cambio(); dibuja(); });
    rejP.appendChild(b);
  });

  const c = el('<div class="card"></div>');
  const sel = (etq, clave, opciones) => {
    const f = el(`<label class="campo"><span></span><select></select></label>`); f.querySelector('span').textContent = etq;
    const se = f.querySelector('select'); Object.entries(opciones).forEach(([k, n]) => se.appendChild(Object.assign(document.createElement('option'), { value: k, textContent: n })));
    se.value = v[clave]; se.addEventListener('change', () => { v[clave] = se.value; cambio(); dibuja(clave !== 'plantilla'); }); return f;
  };
  const color = (etq, clave) => {
    const f = el(`<label class="campo"><span></span><input type="color" style="height:46px;padding:4px"></label>`); f.querySelector('span').textContent = etq;
    const i = f.querySelector('input'); i.value = v[clave]; i.addEventListener('input', () => { v[clave] = i.value; cambio(); dibuja(true); }); return f;
  };
  const texto = (etq, clave) => { const f = campo(etq, clave, { obj: v }); f.querySelector('input').addEventListener('input', () => dibuja()); return f; };
  const f1 = el('<div class="fila2"></div>'); f1.append(sel('Orientación', 'orientacion', { h: 'Horizontal', v: 'Vertical' }), sel('Letra del nombre', 'letra', Object.fromEntries(Object.keys(FUENTES).map(k => [k, k]))));
  const f2 = el('<div class="fila2"></div>'); f2.append(color('Color principal', 'c1'), color('Color secundario', 'c2'));
  const f3 = el('<div class="fila2"></div>'); f3.append(color('Acento (detalles, oro)', 'acento'), color('Color del código QR', 'tintaQr'));
  const f4 = el('<div class="fila2"></div>'); f4.append(sel('Color del logo', 'logoTinte', { auto: 'Automático', original: 'Original', claro: 'Blanco', oscuro: 'Oscuro' }), sel('Estilo del QR', 'estiloQr', { redondo: 'Redondeado', puntos: 'Puntos', cuadros: 'Clásico' }));
  c.append(f1, f2, f3, texto('Nombre', 'nombre'), texto('Segunda línea', 'linea2'), texto('Texto del reverso', 'llamada'), f4);
  if (!D.logo) c.append(el('<p class="ayuda" style="margin-top:12px;color:var(--ink2);font-size:.85rem">Sube el logo en Archivos para ponerlo en la tarjeta.</p>'));
  c.append(toggle('Logo también en el reverso', v.logoReverso, x => { v.logoReverso = x; cambio(); dibuja(); }));
  if (D.logo) c.append(toggle('Logo en el centro del QR', v.logoEnQr, x => { v.logoEnQr = x; cambio(); dibuja(); }));
  if ((D.fotos || []).length) c.append(toggle('Usar la primera foto (plantilla "Con foto")', v.usarFoto, x => { v.usarFoto = x; cambio(); dibuja(true); }));
  s.appendChild(c);

  const cs = contactosDe(D);
  const ct = el('<div class="card"><h3 style="font-size:1.3rem">Datos en el anverso</h3><p class="ayuda" style="color:var(--ink2);font-size:.85rem">Salen de los Botones y la dirección. Caben hasta 4.</p><div data-c></div></div>');
  if (!cs.length) ct.querySelector('[data-c]').append(el('<p style="margin-top:10px;color:var(--ink2)">Agrega WhatsApp o redes en Botones.</p>'));
  cs.forEach(x => ct.querySelector('[data-c]').append(toggle(x.texto, !v.ocultos.includes(x.texto), on => { v.ocultos = on ? v.ocultos.filter(t => t !== x.texto) : [...v.ocultos, x.texto]; cambio(); dibuja(); })));
  s.appendChild(ct);

  const cl = el(`<div class="card" hidden data-claude><h3 style="font-size:1.3rem">Diseño hecho por Claude</h3><p class="ayuda" style="color:var(--ink2);font-size:.85rem">Con el estilo exacto de la página.</p>
    <div class="pvc-vista"><figure><img data-ca alt="Anverso hecho por Claude"><figcaption><a data-da download>Descargar anverso</a></figcaption></figure><figure><img data-cr alt="Reverso hecho por Claude"><figcaption><a data-dr download>Descargar reverso</a></figcaption></figure></div></div>`);
  const base = urlTarjeta(T.id);
  const ia = cl.querySelector('[data-ca]'), ir = cl.querySelector('[data-cr]');
  ia.onload = () => { cl.hidden = false; }; ia.src = base + 'tarjeta-anverso.png'; ir.src = base + 'tarjeta-reverso.png';
  cl.querySelector('[data-da]').href = ia.src; cl.querySelector('[data-dr]').href = ir.src;
  s.appendChild(cl);

  const cvA = vista.querySelector('[data-a]'), cvR = vista.querySelector('[data-r]');
  let n = 0, tMin = null;
  const copia = (dst, src) => { dst.width = src.width; dst.height = src.height; dst.getContext('2d').drawImage(src, 0, 0); dst.classList.toggle('vert', src.height > src.width); };
  async function dibuja(minis = false) {
    const yo = ++n;
    const [a, r] = await Promise.all([dibujarTarjeta(await opcionesDibujo('anverso')), dibujarTarjeta(await opcionesDibujo('reverso'))]);
    if (yo !== n) return;
    copia(cvA, a); copia(cvR, r);
    if (minis) { clearTimeout(tMin); tMin = setTimeout(miniaturas, 300); }
  }
  async function miniaturas() {
    for (const b of rejP.querySelectorAll('.pvc-pl')) {
      const cv = await dibujarTarjeta(await opcionesDibujo('anverso', { plantilla: b.dataset.k }));
      copia(b.querySelector('canvas'), cv);
    }
  }
  const baja = async lado => {
    const cv = await dibujarTarjeta(await opcionesDibujo(lado));
    const blob = await aPng300(cv);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${T.id}-tarjeta-${lado}.png`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  vista.querySelector('[data-ba]').addEventListener('click', () => baja('anverso'));
  vista.querySelector('[data-br]').addEventListener('click', () => baja('reverso'));
  vista.querySelector('[data-bb]').addEventListener('click', async () => { await baja('anverso'); await baja('reverso'); });
  dibuja(true);
}


/* ---------- Letrero Wi-Fi 6×8" ---------- */

function tabLetrero(s) {
  const v = opcionesPvc();
  D.letrero = Object.assign({ titulo: 'Wi-Fi gratis', mostrarClave: true, tituloPagina: 'Síguenos', subPagina: 'Redes, contacto y reseñas', pie: 'O acerca tu teléfono a nuestra tarjeta' }, D.letrero || {});
  const L = D.letrero;
  s.append(el('<h2>Letrero Wi-Fi</h2>'), el('<p class="ayuda">Para imprimir a 6 × 8 pulgadas (300 dpi) y ponerlo en el mostrador o la pared: red y contraseña, QR para conectarse con la cámara y QR a la página. Usa la plantilla y colores de la pestaña Tarjeta PVC.</p>'));
  const vista = el(`<div class="card"><div class="letrero-vista"><canvas></canvas></div>
    <div class="fila-bts"><button class="bt pri" data-b>Descargar letrero (PNG 6×8")</button></div></div>`);
  s.appendChild(vista);
  const c = el('<div class="card"><h3 style="font-size:1.3rem">Wi-Fi</h3></div>');
  const f = el('<div class="fila2"></div>');
  const red = campo('Nombre de la red', 'red', { obj: D.wifi }), clave = campo('Contraseña', 'clave', { obj: D.wifi });
  f.append(red, clave);
  [red, clave].forEach(x => x.querySelector('input').addEventListener('input', () => dibuja()));
  const sel = el(`<label class="campo"><span>Seguridad</span><select><option value="WPA">WPA / WPA2 / WPA3 (la normal)</option><option value="WEP">WEP (módems viejos)</option></select></label>`);
  sel.querySelector('select').value = D.wifi.seguridad || 'WPA';
  sel.querySelector('select').addEventListener('change', e => { D.wifi.seguridad = e.target.value; cambio(); dibuja(); });
  c.append(f, sel,
    toggle('Escribir la contraseña en el letrero', L.mostrarClave, x => { L.mostrarClave = x; cambio(); dibuja(); }),
    toggle('Mostrar el Wi-Fi también en la página', D.wifi.mostrar, x => { D.wifi.mostrar = x; cambio(); }));
  s.appendChild(c);
  const t = el('<div class="card"><h3 style="font-size:1.3rem">Textos</h3></div>');
  const tx = (etq, k) => { const x = campo(etq, k, { obj: L }); x.querySelector('input').addEventListener('input', () => dibuja()); return x; };
  const f2 = el('<div class="fila2"></div>'); f2.append(tx('Texto del QR de la página', 'tituloPagina'), tx('Debajo', 'subPagina'));
  t.append(tx('Título', 'titulo'), f2, tx('Pie (vacío para quitarlo)', 'pie'));
  s.appendChild(t);
  const cv = vista.querySelector('canvas');
  let n = 0;
  const hacer = async () => dibujarLetrero({ ...(await opcionesDibujo('reverso')), ...L, nombre: v.nombre || D.negocio, wifi: D.wifi });
  async function dibuja() {
    const yo = ++n;
    if (!D.wifi.red) { vista.querySelector('.letrero-vista').innerHTML = '<p class="vacio">Escribe el nombre de la red abajo.</p>'; return; }
    const r = await hacer(); if (yo !== n) return;
    const box = vista.querySelector('.letrero-vista'); if (!box.contains(cv)) { box.innerHTML = ''; box.appendChild(cv); }
    cv.width = r.width; cv.height = r.height; cv.getContext('2d').drawImage(r, 0, 0);
  }
  vista.querySelector('[data-b]').addEventListener('click', async () => {
    if (!D.wifi.red) return toast('Falta el nombre de la red');
    const blob = await aPng300(await hacer());
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${T.id}-letrero-wifi-6x8.png`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  });
  dibuja();
}

/* ---------- Imagen QR ---------- */

const logoImg = {};
async function cargaLogo() {
  if (!D.logo) return null;
  if (logoImg[D.logo.id]) return logoImg[D.logo.id];
  const u = await miniatura(T.id, D.logo.id); if (!u) return null;
  const im = new Image(); im.src = u; await im.decode().catch(() => { });
  return (logoImg[D.logo.id] = im);
}

function tabQr(s) {
  const col = D.colores || [];
  D.qr = Object.assign({ formato: 'cr80', estilo: 'redondo', fondo: col[0] || '#241d16', fondo2: col[1] || col[0] || '#3a2c20', tinta: '#111111', textoColor: '#ffffff', fuente: 'Cormorant Garamond', titulo: D.negocio || '', subtitulo: D.eslogan || D.giro || '', llamada: 'Acerca tu teléfono o escanea', logo: true, logoEnQr: false }, D.qr || {});
  const q = D.qr;
  s.append(el('<h2>Imagen con QR</h2>'), el('<p class="ayuda">Para la tarjeta PVC (Zebra / cardPresso) o para compartir. Claude además hace una versión con el diseño exacto de la página.</p>'));
  const c = el('<div class="card"></div>');
  const sel = (etq, clave, opciones) => {
    const f = el(`<label class="campo"><span></span><select></select></label>`); f.querySelector('span').textContent = etq;
    const se = f.querySelector('select'); Object.entries(opciones).forEach(([k, n]) => se.appendChild(Object.assign(document.createElement('option'), { value: k, textContent: n })));
    se.value = q[clave]; se.addEventListener('change', () => { q[clave] = se.value; cambio(); dibuja(); }); return f;
  };
  const color = (etq, clave) => {
    const f = el(`<label class="campo"><span></span><input type="color" style="height:46px;padding:4px"></label>`); f.querySelector('span').textContent = etq;
    const i = f.querySelector('input'); i.value = q[clave]; i.addEventListener('input', () => { q[clave] = i.value; cambio(); dibuja(); }); return f;
  };
  const f1 = el('<div class="fila2"></div>');
  f1.append(sel('Formato', 'formato', Object.fromEntries(Object.entries(FORMATOS).map(([k, v]) => [k, v.nombre]))), sel('Estilo del código', 'estilo', { redondo: 'Redondeado', puntos: 'Puntos', cuadros: 'Clásico' }));
  const f2 = el('<div class="fila2"></div>'); f2.append(color('Fondo', 'fondo'), color('Fondo 2 (degradado)', 'fondo2'));
  const f3 = el('<div class="fila2"></div>'); f3.append(color('Color del código', 'tinta'), color('Color del texto', 'textoColor'));
  const tx = (etq, clave) => { const f = campo(etq, clave, { obj: q }); f.querySelector('input').addEventListener('input', () => dibuja()); return f; };
  c.append(f1, f2, f3, sel('Letra del título', 'fuente', Object.fromEntries(Object.keys(FUENTES).map(k => [k, k]))), tx('Título', 'titulo'), tx('Subtítulo', 'subtitulo'), tx('Texto de llamada', 'llamada'));
  if (D.logo) {
    c.append(toggle('Mostrar logo', q.logo, v => { q.logo = v; cambio(); dibuja(); }), toggle('Logo en el centro del código', q.logoEnQr, v => { q.logoEnQr = v; cambio(); dibuja(); }));
  } else c.append(el('<p class="ayuda" style="margin-top:12px;color:var(--ink2);font-size:.85rem">Sube el logo en Archivos para ponerlo en la imagen.</p>'));
  const pv = el('<div class="prev-qr"></div>');
  const bts = el('<div class="fila-bts"><button class="bt pri" data-png>Descargar PNG</button><button class="bt sec" data-todo>Descargar los 3 formatos</button></div>');
  c.append(pv, bts);
  s.appendChild(c);
  let n = 0;
  async function hacer(formato) {
    const logo = q.logo || q.logoEnQr ? await cargaLogo() : null;
    return crearImagenQr({ ...q, formato, url: urlTarjeta(T.id), logo, mostrarLogo: !!q.logo, logoEnQr: !!q.logoEnQr });
  }
  async function dibuja() {
    const yo = ++n;
    const cv = await hacer(q.formato);
    if (yo === n) { pv.innerHTML = ''; pv.appendChild(cv); }
  }
  const baja = async (formato) => {
    const cv = await hacer(formato);
    const blob = formato === 'cuadro' ? await new Promise(ok => cv.toBlob(ok, 'image/png')) : await aPng300(cv);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${T.id}-${formato === 'cuadro' ? 'qr' : formato === 'cr80' ? 'qr-tarjeta' : 'qr-tarjeta-vertical'}.png`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  bts.querySelector('[data-png]').addEventListener('click', () => baja(q.formato));
  bts.querySelector('[data-todo]').addEventListener('click', async () => { for (const k of Object.keys(FORMATOS)) await baja(k); });
  dibuja();
}

/* ---------- Claude ---------- */

function tabClaude(s) {
  s.append(el('<h2>Crear con Claude</h2>'));
  const c = el(`<div class="card">
    <div class="paso"><b>1</b><span>Descarga el paquete (ZIP con referencias, logo, fotos, canción y datos).</span></div>
    <div class="paso"><b>2</b><span>Abre Claude, pega el prompt y adjunta el ZIP.</span></div>
    <div class="paso"><b>3</b><span>Claude crea la página, la portada y las imágenes con QR, y la sube a GitHub. Se publica sola en ~10 min.</span></div>
    <div class="fila-bts"><button class="bt acc" data-zip>Descargar paquete</button><button class="bt pri" data-copia>Copiar prompt</button><a class="bt sec" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></div>
    <label class="campo"><span>Prompt</span><textarea class="prompt" spellcheck="false"></textarea><small>Puedes editarlo antes de copiarlo. Se rehace al volver a esta pestaña.</small></label></div>`);
  const ta = c.querySelector('textarea');
  ta.value = armarPrompt(T, D);
  c.querySelector('[data-copia]').addEventListener('click', () => copiar(ta.value));
  c.querySelector('[data-zip]').addEventListener('click', async e => {
    const b = e.currentTarget; b.classList.add('cargando');
    try {
      await guardarYa();
      const r = await api('paquete', { id: T.id, prompt: ta.value });
      if (r.b64) {
        const bin = atob(r.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u8], { type: 'application/zip' })); a.download = r.nombre;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
      } else window.open(r.drive, '_blank', 'noopener');
      if (T.estado !== 'publicada') T.estado = 'diseno';
      toast('Paquete listo');
    } catch (x) { toast(x.message); }
    b.classList.remove('cargando');
  });
  s.appendChild(c);
}

/* ---------- Inicio ---------- */

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
if (!apiLista() && !/[?&]demo\b/.test(location.search)) acceso();
else if (PIN) lista(); else acceso();
