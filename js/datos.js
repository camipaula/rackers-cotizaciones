/* Base de datos local (localStorage) + archivos (IndexedDB).
   En producción esto sería Dataverse / una base central; aquí vive en el navegador para el prototipo. */
const CLAVE_DB = 'rackers-cotizaciones-v1';

const USUARIOS = {
  cliente: { nombre: 'Cliente', cargo: 'Formulario web', corto: 'Cliente' },
  asesor:  { nombre: 'Belén Duque', cargo: 'Asesor comercial', corto: 'Asesor' },
  diseno:  { nombre: 'Kleber Huaraca', cargo: 'Ingeniería y diseño', corto: 'Diseño' },
  jefe:    { nombre: 'Jorge Paredes', cargo: 'Jefe de planta', corto: 'Jefe de planta' },
  gerente: { nombre: 'Gabriela Guerrero', cargo: 'Gerente', corto: 'Gerencia' }
};

let DB = null;
let ROL = localStorage.getItem('rackers-rol') || 'asesor';

function guardar() {
  if (MODO === 'nube') return guardarNube();
  try { localStorage.setItem(CLAVE_DB, JSON.stringify(DB)); }
  catch (e) { toast('No se pudo guardar', 'El almacenamiento del navegador está lleno.', 'er'); }
}
function cargar() {
  try { DB = JSON.parse(localStorage.getItem(CLAVE_DB)); } catch (e) { DB = null; }
  if (!DB || !DB.cots) { DB = semilla(); guardar(); return; }
  const m = migrarCatalogo(DB.catalogo);
  if (m.cambio) { DB.catalogo = m.cat; }
  DB.cots = DB.cots.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i);
  if (m.cambio) guardar();
}
// Si el catálogo guardado es de una versión anterior, se reemplaza por el nuevo (se conservan los textos de la propuesta)
function migrarCatalogo(cat) {
  if (cat && cat.version === window.CATALOGO_VERSION) return { cat, cambio: false };
  const nuevo = JSON.parse(JSON.stringify(window.CATALOGO_INICIAL));
  if (cat?.parametros) ['textoPago', 'textoGarantia'].forEach(k => { if (cat.parametros[k]) nuevo.parametros[k] = cat.parametros[k]; });
  if (cat?.colores) nuevo.colores = cat.colores;
  return { cat: nuevo, cambio: true };
}
// conDemo: true = carga cotizaciones de ejemplo; false = deja todo vacío (para empezar a trabajar de verdad)
async function restablecer(conDemo = true) {
  if (MODO === 'local') {
    localStorage.removeItem(CLAVE_DB); Archivos.limpiar(); cargar();
    if (!conDemo) { DB.cots = []; DB.clientes = []; DB.notifs = []; guardar(); }
    return;
  }
  for (const t of ['notificaciones', 'cotizaciones', 'clientes']) {
    const { error } = await SB.from(t).delete().neq('id', '');
    if (error) throw error;
  }
  const catalogo = DB.catalogo;
  if (conDemo) { semilla(); DB.catalogo = catalogo; } else DB = { version: 1, seq: { cli: 0, cot: 0 }, clientes: [], cots: [], notifs: [], catalogo };
  SNAP.cots = {}; SNAP.clientes = {}; SNAP.notifs = {};
  await sincronizar();
}

function usuario() {
  if (MODO === 'nube' && PERFIL) return { nombre: PERFIL.nombre, cargo: USUARIOS[PERFIL.rol].cargo, corto: USUARIOS[PERFIL.rol].corto };
  return USUARIOS[ROL];
}
function cot(id) { return DB.cots.find(c => c.id === id); }
function cliente(id) { return DB.clientes.find(c => c.id === id); }
function codigo(pref, n) { return `${pref}-${String(n).padStart(4, '0')}`; }

function registrar(c, texto, quien = usuario().nombre) {
  c.hist.push({ ts: Date.now(), quien, texto });
}
function notificar(para, titulo, texto, cotId, canales = ['correo', 'teams']) {
  [].concat(para).forEach(rol => DB.notifs.unshift({ id: Math.random().toString(36).slice(2), ts: Date.now(), para: rol, canales, titulo, texto, cot: cotId, leida: false }));
  DB.notifs = DB.notifs.slice(0, 300);
}

/* Cliente CLI: se crea una sola vez y se reutiliza si el RUC ya existe */
// Devuelve { id, cli, correo, ambiente }. En la nube lo hace la función segura crear_solicitud (el cliente no ve otros datos).
async function crearSolicitud(f) {
  if (MODO === 'nube') {
    const { data, error } = await SB.rpc('crear_solicitud', { f: { ...f, politica: !!f.politica } });
    if (error) throw error;
    return data;
  }
  const c = crearSolicitudLocal(f);
  return { id: c.id, cli: c.cli, correo: cliente(c.cli).correo, ambiente: c.form.ambiente };
}
function crearSolicitudLocal(f) {
  let cli = DB.clientes.find(x => x.ruc === f.ruc.trim());
  // Doble envío: si el mismo cliente mandó otra solicitud hace menos de 10 minutos y nadie la tomó, se devuelve esa
  const repetida = cli && DB.cots.find(c => c.cli === cli.id && !c.asesor && Date.now() - c.s.recibida < 600000);
  if (repetida) return repetida;
  const datos = { razon: f.razon, ruc: f.ruc.trim(), contacto: f.contacto, cargo: f.cargo, telefono: f.telefono, ciudad: f.ciudad, correo: f.correo, direccion: f.direccion };
  if (cli) Object.assign(cli, datos);
  else { DB.seq.cli += 1; cli = { id: codigo('CLI', DB.seq.cli), creado: Date.now(), ...datos }; DB.clientes.push(cli); }
  DB.seq.cot += 1;
  const c = nuevaCot(codigo('COT', DB.seq.cot), cli.id, {
    alcance: f.alcance, alcanceDetalle: f.alcanceDetalle, edificacion: f.edificacion, edificacionDetalle: f.edificacionDetalle,
    ambiente: f.ambiente, ambienteDetalle: f.ambienteDetalle, politica: Date.now()
  });
  c.s.recibida = Date.now();
  DB.cots.push(c);
  registrar(c, `Solicitud recibida desde el formulario · cliente ${cli.id}`, f.contacto + ' (cliente)');
  const alerta = ambienteEspecial(c) ? ' · Ambiente especial: paso extra de preparación del metal (fosfato).' : '';
  notificar('asesor', `Nueva solicitud ${c.id}`, `${cli.razon} · ${f.alcance} · ${f.edificacion}${alerta}`, c.id);
  guardar();
  return c;
}

function nuevaCot(id, cliId, form) {
  return { id, cli: cliId, asesor: null, form, s: {}, visita: null, hoja: {}, layout: [], anexos: [], plano: null, ing: null, respaldo: {}, ajustes: {}, propuesta: { servicios: null, versiones: [] }, resultado: null, hist: [] };
}

/* ---------- Archivos ---------- */
// En la nube: Supabase Storage (bucket privado «archivos»). leer() devuelve un enlace temporal.
const ArchivosNube = {
  _urls: {},
  async guardar(file) {
    const limpio = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
    const id = `${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}-${limpio}`;
    const { error } = await SB.storage.from('archivos').upload(id, file, { contentType: file.type || undefined });
    if (error) throw error;
    return { id, nombre: file.name, tipo: file.type, tam: file.size, ts: Date.now() };
  },
  async leer(id) {
    const c = this._urls[id];
    if (c && c.vence > Date.now()) return c.url;
    const { data, error } = await SB.storage.from('archivos').createSignedUrl(id, 3600);
    if (error) return null;
    this._urls[id] = { url: data.signedUrl, vence: Date.now() + 3500 * 1000 };
    return data.signedUrl;
  },
  async limpiar() { /* los archivos de la nube se conservan */ }
};

// En modo demo: IndexedDB del navegador
const ArchivosLocal = {
  _db: null,
  abrir() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('rackers-archivos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id' });
      r.onsuccess = () => { this._db = r.result; res(this._db); };
      r.onerror = () => rej(r.error);
    });
  },
  async guardar(file) {
    const db = await this.abrir();
    const id = 'F' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const datos = await leerArchivo(file);
    await new Promise((res, rej) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put({ id, datos }); t.oncomplete = res; t.onerror = () => rej(t.error); });
    return { id, nombre: file.name, tipo: file.type, tam: file.size, ts: Date.now() };
  },
  async leer(id) {
    const db = await this.abrir();
    return new Promise(res => { const q = db.transaction('f').objectStore('f').get(id); q.onsuccess = () => res(q.result?.datos || null); q.onerror = () => res(null); });
  },
  async limpiar() { try { const db = await this.abrir(); db.transaction('f', 'readwrite').objectStore('f').clear(); } catch (e) { /* sin archivos */ } }
};
const Archivos = MODO === 'nube' ? ArchivosNube : ArchivosLocal;

/* ---------- Agenda ---------- */
function diasHabiles(n, desde = new Date()) {
  const out = []; const d = new Date(desde); d.setHours(0, 0, 0, 0);
  while (out.length < n) { if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d)); d.setDate(d.getDate() + 1); }
  return out;
}
// Visitas del asesor que chocan (menos de 2 horas de diferencia el mismo día)
function cruces(asesor, ts, excepto) {
  return DB.cots.filter(c => c.id !== excepto && c.asesor === asesor && c.visita && Math.abs(c.visita.ts - ts) < 2 * 3600000);
}

/* ---------- Datos de demostración ---------- */
function semilla() {
  const cat = JSON.parse(JSON.stringify(window.CATALOGO_INICIAL));
  const db = { version: 2, seq: { cli: 0, cot: 32 }, clientes: [], cots: [], notifs: [], catalogo: cat };
  DB = db;
  const ahora = Date.now(), atras = d => ahora - d * DIA_MS;
  const cli = (razon, ruc, contacto, ciudad) => { db.seq.cli += 1; const c = { id: codigo('CLI', db.seq.cli), creado: atras(60), razon, ruc, contacto, cargo: 'Jefe de bodega', telefono: '+593 09' + ruc.slice(2, 10), ciudad, correo: contacto.split(' ')[0].toLowerCase() + '@ejemplo.com', direccion: 'Av. principal y calle 2', }; db.clientes.push(c); return c; };
  // Levantamiento típico: pallet GMA con 1,2 m de mercadería, 2000 kg por nivel → RS-2000-B
  const hojaPallet = (extra = {}) => ({
    manipulacion: 'Pallet', palletTipo: 'Pallet estándar GMA 1200×1000', psLong: 1000, psProf: 1200, psAlt: 150, merAlt: 1200,
    peso: 2000, clasificacion: 'Pesada', config: 'RS-2000-B', nivelPiso: 'Sí', nivelesCliente: 3,
    columnas: 'Sí', cerchas: 'No', bordos: 'No', rampas: 'No', alturaLibre: '6,5', piso: 'Hormigón pulido', placas: 'No',
    mcCod: 'MC-02', requiereAcc: 'Sí', accs: { 'ACC-PRO': true }, colorPerfil: 'Azul', colorViga: 'Naranja', notas: '', ...extra
  });
  const hojaManual = () => ({
    manipulacion: 'Manual', cajaTipo: 'Caja 600×400×300', cjLong: 600, cjProf: 400, cjAlt: 300,
    peso: 400, clasificacion: 'Mediana', config: 'RM-500-A', apoyo: 'Tablero de madera', nivelPiso: 'No', nivelesCliente: 4,
    columnas: 'No', cerchas: 'No', bordos: 'No', rampas: 'No', alturaLibre: '3,5', piso: 'Hormigón pulido', placas: 'Sí',
    requiereAcc: 'No', accs: {}, colorPerfil: 'Gris', colorViga: 'Azul', notas: ''
  });
  const ORDEN = ['recibida', 'asignada', 'visita', 'enProceso', 'conforme', 'realizada', 'listaModulo', 'plano', 'jefe', 'gerente', 'enviada'];
  const TXT = {
    recibida: ['Solicitud recibida desde el formulario', 'cliente'], asignada: ['Tomó la solicitud', 'asesor'], visita: ['Visita agendada', 'asesor'],
    enProceso: ['Levantamiento iniciado («En proceso»)', 'asesor'], conforme: ['El cliente pulsó «Conforme»', 'cliente'], realizada: ['HOJA REALIZADA: levantamiento completo', 'asesor'],
    listaModulo: ['Lista de nivel revisada y terminada', 'asesor'], plano: ['Configuración definitiva y plano; lista final calculada', 'diseno'], jefe: ['Aprobó como jefe de planta', 'jefe'],
    gerente: ['Aprobó como gerente: proyecto respaldado', 'gerente'], enviada: ['Propuesta V1 enviada al cliente', 'diseno']
  };
  const mk = (c, form, edades, extra = {}) => {
    db.seq.cot += 1;
    const k = nuevaCot(codigo('COT', db.seq.cot), c.id, { alcance: 'Nuevo', edificacion: 'Bodega', ambiente: 'Temperatura ambiente', politica: atras(edades[0]), ...form });
    edades.forEach((e, i) => {
      const paso = ORDEN[i]; k.s[paso] = atras(e);
      k.hist.push({ ts: atras(e), quien: TXT[paso][1] === 'cliente' ? c.contacto + ' (cliente)' : USUARIOS[TXT[paso][1]].nombre, texto: TXT[paso][0] });
    });
    if (k.s.asignada) k.asesor = (MODO === 'nube' && PERFILES.length) ? (PERFILES.find(p => p.rol === 'asesor') || PERFIL).nombre : USUARIOS.asesor.nombre;
    if (k.s.visita) { const d = new Date(k.s.visita + 0.6 * DIA_MS); d.setHours(11, 30, 0, 0); k.visita = { ts: d.getTime() }; }
    if (k.s.enProceso) k.hoja = extra.manual ? hojaManual() : hojaPallet(extra.hoja);
    if (k.s.conforme) k.layout = [{ id: null, nombre: 'layout-dibujo.jpg', tipo: 'image/jpeg', demo: true }];
    if (k.s.listaModulo) k.ing = { filas: 1 };
    if (k.s.plano) {
      k.plano = { archivo: { id: null, nombre: `Plano ${k.id}.pdf`, demo: true }, modulos: extra.modulos || 8 };
      k.ing = extra.manual ? { niveles: 4, alturaMarco: 2400, modulos: extra.modulos || 6, filas: 2 } : { niveles: 2, alturaMarco: 5000, modulos: extra.modulos || 8, filas: 1, acc: { 'ACC-PRO': 2 } };
      k.s.listaFinal = k.s.plano;
    }
    if (k.s.jefe) k.respaldo = { entrega: extra.entrega || 15, instalacion: extra.instalacion || 5, instalacionPrecio: instalacionSugerida(k), jefe: USUARIOS.jefe.nombre };
    if (k.s.gerente) { k.respaldo.gerente = USUARIOS.gerente.nombre; k.propuesta.servicios = serviciosSugeridos(k); }
    if (k.s.enviada) k.propuesta.versiones = [{ ...fotoPropuesta(k), v: 1, ts: k.s.enviada }];
    if (extra.resultado) k.resultado = { valor: extra.resultado, ts: k.s.enviada + 4 * DIA_MS, quien: USUARIOS.asesor.nombre };
    db.cots.push(k);
    return k;
  };

  const andina = cli('Comercial Andina S.A.', '1790012345001', 'Rosa Mena', 'Quito');
  const litoral = cli('Distribuidora Litoral Cía. Ltda.', '0991234567001', 'Pedro Castro', 'Guayaquil');
  const puerto = cli('Ferretería El Puerto', '0702345678001', 'Lucía Vera', 'Machala');
  const cepec = cli('CEPEC', '0990011223001', 'Andrés León', 'Durán');
  const pycca = cli('PYCCA', '0990000111001', 'María Salas', 'Guayaquil');
  const mavesa = cli('MAVESA', '0990022334001', 'Jorge Ruiz', 'Guayaquil');
  const latam = cli('LATAM Airlines', '1790033445001', 'Sofía Ortiz', 'Quito');
  const inmed = cli('INMEDESTEC', '1790044556001', 'Diego Paz', 'Quito');
  const guayas = cli('Plásticos del Guayas', '0990055667001', 'Carla Núñez', 'Durán');

  mk(andina, {}, [36, 35.9, 35.6, 35, 34.2, 34.2, 34, 32.6, 31.9, 31.7, 30.9], { modulos: 6, resultado: 'Ejecutada' });
  mk(litoral, { ambiente: 'Húmedo' }, [24, 23.8, 23.5, 23, 22.4, 22.4, 22.3, 21.2, 20.6, 20.5, 17.8], { modulos: 10, entrega: 20, instalacion: 10, resultado: 'No ejecutada' });
  mk(puerto, { edificacion: 'Galpón' }, [14, 13.9, 13.6, 13.1, 12.5, 12.5, 12.4, 11.4, 10.8, 10.7, 10.1], { modulos: 6, manual: true, entrega: 10 });
  mk(cepec, { edificacion: 'Galpón' }, [5.4, 5.3, 5.0, 4.6, 3.9, 3.9, 3.7, 2.2, 1.4, 1.2], { modulos: 12 });
  mk(pycca, {}, [4.0, 3.9, 3.7, 3.4, 2.8, 2.8, 2.7, 1.1, 0.4], { modulos: 6, entrega: 10, instalacion: 5 });
  mk(mavesa, { ambiente: 'Frío' }, [4.3, 4.2, 4.0, 3.6, 2.9, 2.9, 2.8, 0.6], { modulos: 9 });
  mk(latam, { alcance: 'Ampliación' }, [3.0, 2.9, 2.7, 2.2, 1.0, 1.0, 0.7], { manual: true });
  const k40 = mk(inmed, {}, [2.1, 2.0, 1.9, 0.4]);
  k40.hoja = { manipulacion: 'Pallet', palletTipo: 'Pallet estándar GMA 1200×1000', psLong: 1000, psProf: 1200, psAlt: 150, peso: 1000 };
  const k41 = mk(guayas, { ambiente: 'Húmedo', alcance: 'Rediseño' }, [0.8, 0.7, 0.6]);
  const manana = diasHabiles(2)[1]; manana.setHours(15, 0, 0, 0); k41.visita = { ts: manana.getTime() };

  notificar('diseno', 'COT-0039 · pendiente de plano', 'LATAM Airlines · levantamiento y lista de nivel terminados', 'COT-0039');
  notificar('jefe', 'COT-0038 · establecer tiempos', 'MAVESA · 9 módulos RS-2000-B · plano adjunto', 'COT-0038');
  notificar('gerente', 'COT-0037 · aprobar como gerente', 'PYCCA · el jefe de planta ya fijó los tiempos', 'COT-0037');
  db.notifs.forEach(n => { n.ts = ahora - 3600000; });
  return db;
}
