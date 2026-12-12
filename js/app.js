/* Armazón: rutas, menú por rol, eventos y notificaciones. */


let panelNotif = false;

const MENU = {
  asesor:  [['bandeja', 'Bandeja'], ['agenda', 'Agenda de visitas'], ['indicadores', 'Indicadores'], ['catalogos', 'Catálogos']],
  diseno:  [['bandeja', 'Bandeja de diseño'], ['indicadores', 'Indicadores'], ['catalogos', 'Catálogos']],
  jefe:    [['bandeja', 'Respaldos del comité'], ['indicadores', 'Indicadores']],
  gerente: [['bandeja', 'Respaldos del comité'], ['control', 'Control de cotizaciones'], ['indicadores', 'Indicadores'], ['recordatorios', 'Recordatorios'], ['catalogos', 'Catálogos']],
  cliente: [['solicitar', 'Solicitar cotización']]
};

function ruta() {
  const p = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  if (!p.length) return { v: ROL === 'cliente' ? 'solicitar' : 'bandeja', a: [] };
  return { v: p[0], a: p.slice(1).map(decodeURIComponent) };
}
function ir(h) { if (location.hash === '#/' + h) render(); else location.hash = '#/' + h; }

function render() {
  const r = ruta();
  const raiz = document.getElementById('raiz');
  // Mantener el foco y el scroll al volver a pintar
  const foco = document.activeElement?.id, scroll = window.scrollY;
  if (r.v === 'solicitar') { raiz.innerHTML = VISTAS.solicitar(); document.title = 'Solicitar cotización · Rackers'; despues(); return; }
  if (MODO === 'nube') {
    if (CARGANDO) { raiz.innerHTML = '<div class="vacio" style="padding-top:30vh">Cargando…</div>'; return; }
    if (!SESION || !PERFIL || window.RECUPERAR) { raiz.innerHTML = vistaLogin(); document.title = 'Ingresar · Rackers'; return; }
    if (!DB) { raiz.innerHTML = '<div class="vacio" style="padding-top:30vh">No se pudo cargar la información. <a href="#" onclick="location.reload()">Reintentar</a></div>'; return; }
  }
  const fn = VISTAS[r.v] || VISTAS.bandeja;
  const { titulo, html } = fn(...r.a);
  const sinLeer = DB.notifs.filter(n => n.para === ROL && !n.leida).length;
  const items = [...(MENU[ROL] || []), ...(MODO === 'nube' ? [['usuarios', ROL === 'gerente' ? 'Usuarios' : 'Mi perfil']] : [])];
  const menu = items.map(([k, l]) => {
    const n = k === 'bandeja' ? pendientesDe(ROL).length : 0;
    return `<a href="#/${k}" class="${r.v === k || (k === 'bandeja' && r.v === 'cot') ? 'act' : ''}">${esc(l)}${n ? `<span class="cuenta">${n}</span>` : ''}</a>`;
  }).join('');
  raiz.innerHTML = `
  <div class="app" id="app">
    <nav class="lat" aria-label="Menú principal">
      <div class="marca"><i><b></b><b></b><b></b><b></b></i>RACKERS</div>
      <div class="marca-sub">Sistema Automatizado de Ventas - Racks Estándar</div>
      ${menu}
      <div class="pie">${MODO === 'nube'
        ? `${esc(usuario().nombre)} · ${esc(usuario().cargo)}<br><span id="estadoNube" class="estado-nube ok">● Guardado</span><br><button class="btn sec mini" data-act="salir" style="margin-top:8px">Cerrar sesión</button>`
        : 'Modo demostración<br>Los datos se guardan en este navegador.'}</div>
    </nav>
    <div class="zona">
      <header class="barra">
        <button class="btn sec mini menu-movil" data-act="menu" aria-label="Abrir menú">☰</button>
        <h1>${esc(titulo)}</h1>
        <div class="der">
          ${MODO === 'nube' ? `<span class="rol-sel"><span>${esc(usuario().nombre)} · ${esc(usuario().corto)}</span></span>` : `<label class="rol-sel"><span>Ver como</span>
            <select id="selRol" data-act-change="rol" aria-label="Rol actual">
              ${Object.entries(USUARIOS).map(([k, u]) => `<option value="${k}"${k === ROL ? ' selected' : ''}>${esc(k === 'cliente' ? 'Cliente' : u.nombre + ' · ' + u.corto)}</option>`).join('')}
            </select>
          </label>`}
          <button class="campana" data-act="notifs" aria-label="Notificaciones (${sinLeer} sin leer)">🔔${sinLeer ? `<span class="pto">${sinLeer}</span>` : ''}</button>
        </div>
      </header>
      <main class="cont">${html}</main>
    </div>
  </div>
  ${panelNotif ? vistaNotifs() : ''}`;
  document.title = titulo + ' · Rackers';
  if (foco) document.getElementById(foco)?.focus();
  window.scrollTo(0, scroll);
  despues();
}

// Tareas que se completan después de pintar (miniaturas de archivos)
function despues() {
  document.querySelectorAll('[data-min]').forEach(async el => {
    if (!el.dataset.img) return;
    const d = await Archivos.leer(el.dataset.min);
    if (d) { el.style.backgroundImage = `url("${d}")`; el.textContent = ''; }
  });
}

function vistaNotifs() {
  const ns = DB.notifs.filter(n => n.para === ROL).slice(0, 30);
  return `<div class="panel-n" role="dialog" aria-label="Notificaciones">
    <div class="fila entre" style="padding:6px 8px 10px"><b>Notificaciones · ${esc(usuario().nombre)}</b>
      <button class="btn sec mini" data-act="leerTodas">Marcar leídas</button></div>
    ${ns.length ? ns.map(n => `<a class="notif ${n.leida ? '' : 'nueva'}" href="#/cot/${esc(n.cot)}" data-act="abrirNotif" data-id="${n.id}">
      <div class="ic ${n.canales.includes('teams') ? 'teams' : ''}">${n.canales.includes('teams') ? 'T' : '@'}</div>
      <div><b>${esc(n.titulo)}</b><span>${esc(n.texto)}</span><br><small>${n.canales.map(x => x === 'teams' ? 'Teams' : 'Correo').join(' y ')} · ${hace(n.ts)}</small></div></a>`).join('')
      : '<div class="vacio">Sin notificaciones.</div>'}
  </div>`;
}

// Cotizaciones que esperan una acción del rol
function pendientesDe(rol) {
  return DB.cots.filter(c => {
    const s = siguiente(c);
    if (rol === 'asesor') return s.rol === 'asesor' && (!c.asesor || c.asesor === usuario().nombre);
    if (rol === 'diseno') return s.rol === 'diseno';
    if (rol === 'jefe') return s.rol === 'jefe';
    if (rol === 'gerente') return s.rol === 'gerente';
    return false;
  });
}

/* ---------- Eventos globales ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (panelNotif && !e.target.closest('.panel-n') && !e.target.closest('.campana')) { panelNotif = false; render(); }
  if (!el || el.tagName === 'SELECT') return;
  const f = ACC[el.dataset.act];
  if (f) { if (el.tagName === 'BUTTON' || el.dataset.act === 'abrirNotif') { /* sigue */ } f(el, e); }
});

function enlazar(e, pintar) {
  const el = e.target;
  if (el.dataset.actChange && e.type === 'change') { ACC[el.dataset.actChange]?.(el, e); return; }
  if (!el.dataset.k) return;
  const cont = el.closest('[data-cot]');
  const c = cont ? cot(cont.dataset.cot) : null;
  const obj = c || (el.closest('[data-obj]') ? window[el.closest('[data-obj]').dataset.obj] : null);
  if (!obj) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number') v = el.value === '' ? '' : Number(el.value);
  setPath(obj, el.dataset.k, v);
  if (c) guardar();
  if (pintar && el.dataset.rr !== undefined) render();
}
document.addEventListener('input', e => { if (e.target.type !== 'radio' && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') enlazar(e, false); });
document.addEventListener('change', e => {
  if (e.target.type === 'file' && e.target.dataset.subir) { ACC[e.target.dataset.subir]?.(e.target); return; }
  enlazar(e, true);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && panelNotif) { panelNotif = false; render(); } });

ACC.rol = el => { ROL = el.value; localStorage.setItem('rackers-rol', ROL); panelNotif = false; ir(ROL === 'cliente' ? 'solicitar' : 'bandeja'); };
ACC.menu = () => document.getElementById('app').classList.toggle('menu-on');
ACC.notifs = () => { panelNotif = !panelNotif; render(); };
ACC.leerTodas = () => { DB.notifs.forEach(n => { if (n.para === ROL) n.leida = true; }); guardar(); render(); };
ACC.abrirNotif = el => { const n = DB.notifs.find(x => x.id === el.dataset.id); if (n) n.leida = true; panelNotif = false; guardar(); };
ACC.ir = el => ir(el.dataset.ir);

window.addEventListener('hashchange', () => { document.getElementById('app')?.classList.remove('menu-on'); render(); window.scrollTo(0, 0); });
window.addEventListener('storage', e => { if (MODO === 'local' && e.key === CLAVE_DB) { cargar(); render(); } });
window.addEventListener('DOMContentLoaded', () => {
  if (MODO === 'nube') iniciarNube();
  else { cargar(); render(); }
});
