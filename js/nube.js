/* Modo NUBE: sincroniza la base local (DB) con Supabase.
   La app sigue trabajando sobre DB en memoria; aquí se detecta qué cambió y se sube. */
const CFG = window.RACKERS_CONFIG || {};
// ?demo en la dirección abre el modo demostración (datos solo en ese navegador), útil para probar sin tocar la nube
const MODO = CFG.supabaseUrl && CFG.supabaseAnonKey && !/[?&]demo\b/.test(location.search) ? 'nube' : 'local';
let SB = null;          // cliente de Supabase
let SESION = null;      // sesión iniciada
let PERFIL = null;      // { id, nombre, correo, rol }
let PERFILES = [];      // todos los usuarios
let CARGANDO = MODO === 'nube';
const SNAP = { cots: {}, clientes: {}, notifs: {}, catalogo: '' };
let tSync = null, sincronizando = false, pendienteRender = false;

if (MODO === 'nube') {
  SB = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
}

async function iniciarNube() {
  const { data } = await SB.auth.getSession();
  SESION = data.session;
  SB.auth.onAuthStateChange((ev, ses) => {
    if (ev === 'SIGNED_IN' && !SESION) { SESION = ses; arrancarSesion(); }
    if (ev === 'SIGNED_OUT') { SESION = null; PERFIL = null; DB = null; render(); }
    if (ev === 'PASSWORD_RECOVERY') { SESION = ses; window.RECUPERAR = true; render(); }
  });
  if (SESION) await arrancarSesion(); else { CARGANDO = false; render(); }
}

async function arrancarSesion() {
  CARGANDO = true; render();
  try {
    const { data: perfiles, error } = await SB.from('perfiles').select('*').order('creado');
    if (error) throw error;
    PERFILES = perfiles;
    PERFIL = perfiles.find(p => p.id === SESION.user.id);
    if (!PERFIL) throw new Error('Tu usuario no tiene perfil. Ejecuta esquema.sql en Supabase.');
    ROL = PERFIL.rol;
    nombresPorRol();
    await cargarNube();
    suscribir();
  } catch (e) {
    console.error(e);
    toast('No se pudo cargar la información', e.message || String(e), 'er');
  }
  CARGANDO = false; render();
}

// Nombres para mostrar responsables por rol (en asesor se usa el asesor de cada cotización)
function nombresPorRol() {
  ['asesor', 'diseno', 'jefe', 'gerente'].forEach(r => {
    const ps = PERFILES.filter(p => p.rol === r);
    if (ps.length) USUARIOS[r] = { ...USUARIOS[r], nombre: ps.map(p => p.nombre).join(' / ') };
  });
}

async function cargarNube() {
  const [cl, co, no, ca] = await Promise.all([
    SB.from('clientes').select('datos'),
    SB.from('cotizaciones').select('datos'),
    SB.from('notificaciones').select('datos').order('ts', { ascending: false }).limit(300),
    SB.from('catalogo').select('datos').eq('id', 1).maybeSingle()
  ]);
  for (const r of [cl, co, no, ca]) if (r.error) throw r.error;
  // Catálogo nuevo o de una versión anterior: se sube el de la versión actual
  const m = migrarCatalogo(ca.data?.datos);
  const catalogo = m.cat;
  if (m.cambio) await SB.from('catalogo').upsert({ id: 1, datos: catalogo });
  const sinRepetir = lista => lista.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i);
  DB = { version: 2, seq: { cli: 0, cot: 0 }, clientes: cl.data.map(r => r.datos), cots: sinRepetir(co.data.map(r => r.datos)), notifs: no.data.map(r => r.datos), catalogo };
  DB.cots.sort((a, b) => a.id.localeCompare(b.id));
  tomarFoto();
}

function tomarFoto() {
  SNAP.cots = {}; SNAP.clientes = {}; SNAP.notifs = {};
  DB.cots.forEach(c => { SNAP.cots[c.id] = JSON.stringify(c); });
  DB.clientes.forEach(c => { SNAP.clientes[c.id] = JSON.stringify(c); });
  DB.notifs.forEach(n => { SNAP.notifs[n.id] = JSON.stringify(n); });
  SNAP.catalogo = JSON.stringify(DB.catalogo);
}

// Programa la subida de lo que cambió
function guardarNube() { clearTimeout(tSync); tSync = setTimeout(sincronizar, 350); }

async function sincronizar() {
  if (!DB || !SESION) return;
  if (sincronizando) { guardarNube(); return; }
  sincronizando = true;
  const cambios = { clientes: [], cotizaciones: [], notificaciones: [] }, previo = {};
  DB.clientes.forEach(c => { const j = JSON.stringify(c); if (SNAP.clientes[c.id] !== j) { previo['cl' + c.id] = SNAP.clientes[c.id]; SNAP.clientes[c.id] = j; cambios.clientes.push({ id: c.id, ruc: c.ruc, datos: c }); } });
  DB.cots.forEach(c => { const j = JSON.stringify(c); if (SNAP.cots[c.id] !== j) { previo['co' + c.id] = SNAP.cots[c.id]; SNAP.cots[c.id] = j; cambios.cotizaciones.push({ id: c.id, cli: c.cli, datos: c, actualizado: new Date().toISOString() }); } });
  DB.notifs.forEach(n => { const j = JSON.stringify(n); if (SNAP.notifs[n.id] !== j) { previo['no' + n.id] = SNAP.notifs[n.id]; SNAP.notifs[n.id] = j; cambios.notificaciones.push({ id: n.id, para: n.para, ts: n.ts, datos: n }); } });
  const catJ = JSON.stringify(DB.catalogo), catCambio = catJ !== SNAP.catalogo, catPrevio = SNAP.catalogo;
  SNAP.catalogo = catJ;
  try {
    // Primero clientes (las cotizaciones los referencian)
    for (const t of ['clientes', 'cotizaciones', 'notificaciones']) {
      if (cambios[t].length) { const { error } = await SB.from(t).upsert(cambios[t]); if (error) throw error; }
    }
    if (catCambio) { const { error } = await SB.from('catalogo').upsert({ id: 1, datos: DB.catalogo }); if (error) throw error; }
    marcarGuardado(true);
  } catch (e) {
    // Se revierte la foto para reintentar en el próximo guardado
    Object.entries(previo).forEach(([k, v]) => { const t = { cl: 'clientes', co: 'cots', no: 'notifs' }[k.slice(0, 2)]; SNAP[t][k.slice(2)] = v; });
    if (catCambio) SNAP.catalogo = catPrevio;
    marcarGuardado(false);
    toast('No se pudo guardar en la nube', (e.message || String(e)) + ' · Se reintentará.', 'er');
    setTimeout(guardarNube, 5000);
  }
  sincronizando = false;
}

function hayPendientes() {
  if (!DB) return false;
  return DB.cots.some(c => SNAP.cots[c.id] !== JSON.stringify(c)) || JSON.stringify(DB.catalogo) !== SNAP.catalogo;
}
function marcarGuardado(ok) {
  const el = document.getElementById('estadoNube');
  if (el) { el.textContent = ok ? '● Guardado' : '● Sin conexión'; el.className = 'estado-nube ' + (ok ? 'ok' : 'er'); }
}

// Cambios hechos por otras personas llegan en tiempo real
let CANAL = null;
function suscribir() {
  if (CANAL) return;   // una sola suscripción aunque se cierre y abra sesión
  CANAL = SB.channel('rackers')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'cotizaciones' }, p => {
      const d = p.new?.datos; if (!d || !DB) return;
      const i = DB.cots.findIndex(c => c.id === d.id);
      if (i >= 0 && SNAP.cots[d.id] !== JSON.stringify(DB.cots[i])) return;   // tengo cambios sin subir: gana lo mío
      if (i >= 0) DB.cots[i] = d; else DB.cots.push(d);
      SNAP.cots[d.id] = JSON.stringify(d);
      repintar();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'clientes' }, p => {
      const d = p.new?.datos; if (!d || !DB) return;
      const i = DB.clientes.findIndex(c => c.id === d.id);
      if (i >= 0) DB.clientes[i] = d; else DB.clientes.push(d);
      SNAP.clientes[d.id] = JSON.stringify(d);
      repintar();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notificaciones' }, p => {
      const d = p.new?.datos; if (!d || !DB) return;
      const i = DB.notifs.findIndex(n => n.id === d.id);
      const nueva = i < 0;
      if (i >= 0) DB.notifs[i] = d; else DB.notifs.unshift(d);
      SNAP.notifs[d.id] = JSON.stringify(d);
      if (nueva && d.para === ROL) toast(d.titulo, d.texto, 'al');
      repintar();
    })
    .subscribe();
}

// No repintar mientras la persona está escribiendo
function repintar() {
  const a = document.activeElement;
  if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { pendienteRender = true; return; }
  render();
}
document.addEventListener('focusout', () => { if (pendienteRender) { pendienteRender = false; setTimeout(() => { if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) render(); else pendienteRender = true; }, 50); } });
window.addEventListener('beforeunload', e => { if (MODO === 'nube' && hayPendientes()) { sincronizar(); e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && MODO === 'nube') sincronizar(); });

/* ---------- Pantallas de acceso ---------- */
function vistaLogin() {
  const recuperar = window.RECUPERAR;
  return `<div class="publico"><div class="caja" style="max-width:420px">
    <div class="encab"><div class="marca"><i><b></b><b></b><b></b><b></b></i>RACKERS</div>
      <h1>${recuperar ? 'Nueva contraseña' : 'Sistema Automatizado de Ventas - Racks Estándar'}</h1><p>${recuperar ? 'Escribe tu nueva contraseña.' : 'Ingresa con tu usuario de Rackers.'}</p></div>
    <form class="card" style="display:grid;gap:12px" id="formLogin">
      ${recuperar ? '' : `<label class="campo"><span>Correo</span><input id="lg-correo" type="email" autocomplete="username" required></label>`}
      <label class="campo"><span>${recuperar ? 'Nueva contraseña' : 'Contraseña'}</span><input id="lg-clave" type="password" autocomplete="${recuperar ? 'new-password' : 'current-password'}" minlength="6" required></label>
      <div id="lg-err"></div>
      <button class="btn grande" type="submit">${recuperar ? 'Guardar contraseña' : 'Entrar'}</button>
      ${recuperar ? '' : '<button class="btn sec" type="button" data-act="olvide">Olvidé mi contraseña</button>'}
    </form>
    <p class="sub" style="text-align:center">¿Eres cliente? <a href="#/solicitar">Solicita tu cotización aquí</a></p>
  </div></div>`;
}

document.addEventListener('submit', async e => {
  if (e.target.id !== 'formLogin') return;
  e.preventDefault();
  const err = document.getElementById('lg-err'), clave = document.getElementById('lg-clave').value;
  const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
  if (window.RECUPERAR) {
    const { error } = await SB.auth.updateUser({ password: clave });
    btn.disabled = false;
    if (error) { err.innerHTML = `<div class="alerta er">${esc(error.message)}</div>`; return; }
    window.RECUPERAR = false; toast('Contraseña actualizada'); arrancarSesion(); return;
  }
  const correo = document.getElementById('lg-correo').value.trim();
  const { error } = await SB.auth.signInWithPassword({ email: correo, password: clave });
  btn.disabled = false;
  if (error) err.innerHTML = `<div class="alerta er" role="alert">Correo o contraseña incorrectos.</div>`;
});

Object.assign(ACC, {
  async olvide() {
    const correo = document.getElementById('lg-correo').value.trim();
    if (!correo) return toast('Escribe tu correo primero', '', 'al');
    const { error } = await SB.auth.resetPasswordForEmail(correo, { redirectTo: location.origin + location.pathname });
    toast(error ? 'No se pudo enviar' : 'Revisa tu correo', error ? error.message : 'Te enviamos un enlace para cambiar la contraseña.', error ? 'er' : 'ok');
  },
  async salir() { await sincronizar(); await SB.auth.signOut(); location.hash = ''; },
  async rolUsuario(el) {
    const { error } = await SB.from('perfiles').update({ rol: el.value }).eq('id', el.dataset.id);
    if (error) return toast('No se pudo cambiar el rol', error.message, 'er');
    PERFILES.find(p => p.id === el.dataset.id).rol = el.value; nombresPorRol(); toast('Rol actualizado'); render();
  },
  async nombreUsuario(el) {
    const { error } = await SB.from('perfiles').update({ nombre: el.value.trim() }).eq('id', el.dataset.id);
    if (error) return toast('No se pudo cambiar el nombre', error.message, 'er');
    PERFILES.find(p => p.id === el.dataset.id).nombre = el.value.trim();
    if (el.dataset.id === PERFIL.id) PERFIL.nombre = el.value.trim();
    nombresPorRol(); toast('Nombre actualizado'); render();
  }
});
VISTAS.usuarios = vistaUsuarios;

/* ---------- Usuarios (solo gerente) ---------- */
function vistaUsuarios() {
  const ROLES = [{ v: 'asesor', l: 'Asesor comercial' }, { v: 'diseno', l: 'Ingeniería y diseño' }, { v: 'jefe', l: 'Jefe de planta' }, { v: 'gerente', l: 'Gerente' }];
  const ger = ROL === 'gerente';
  return { titulo: 'Usuarios', html: `
    <div class="alerta in"><span>i</span><div><b>Para agregar una persona:</b> en Supabase entra a <b>Authentication → Users → Add user → Create new user</b>, escribe su correo y una contraseña y marca «Auto Confirm User». Aparecerá aquí como asesor; luego cámbiale el rol.</div></div>
    <div class="card"><h3>Equipo <small>${PERFILES.length} usuario(s)</small></h3>
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead><tbody>
      ${PERFILES.map(p => `<tr><td><input value="${esc(p.nombre)}" data-act-change="nombreUsuario" data-id="${p.id}" ${ger || p.id === PERFIL.id ? '' : 'disabled'} aria-label="Nombre" style="border:1px solid var(--border);border-radius:6px;padding:5px 8px;width:100%"></td>
        <td>${esc(p.correo || '')}</td>
        <td><select data-act-change="rolUsuario" data-id="${p.id}" ${ger ? '' : 'disabled'} aria-label="Rol" style="border:1px solid var(--border);border-radius:6px;padding:5px">${opciones(ROLES, p.rol, '—')}</select></td></tr>`).join('')}
      </tbody></table></div></div>` };
}
