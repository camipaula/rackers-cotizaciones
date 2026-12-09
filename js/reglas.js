/* Reglas del negocio: etapas, selección de la configuración por nivel, recetas, listas de materiales y plazos.
   Fuente: Rackers_Selector.xlsx («Reglas app») y Base_Datos_.xlsx (holguras y selección).
   Las fórmulas son una ayuda de selección, no una certificación técnica: Ingeniería valida. */

const ESTADOS = ['Solicitud recibida', 'Visita agendada', 'En proceso', 'Levantamiento completo', 'Pendiente de plano', 'En respaldo del comité', 'Proyecto respaldado', 'Propuesta enviada'];

// Seis etapas (la antigua «Lista final» ya no es etapa: se calcula al cerrar la etapa 4)
const PROCESOS = [
  { n: 1, nombre: 'Prospección',     tab: 'resumen',   cargo: 'Asesor Comercial' },
  { n: 2, nombre: 'Levantamiento',   tab: 'hoja',      cargo: 'Asesor Comercial' },
  { n: 3, nombre: 'Lista de nivel',  tab: 'lista',     cargo: 'Asesor Comercial' },
  { n: 4, nombre: 'Diseño y plano',  tab: 'plano',     cargo: 'Ingeniería y diseño' },
  { n: 5, nombre: 'Respaldo',        tab: 'respaldo',  cargo: 'Comité de proyectos' },
  { n: 6, nombre: 'Propuesta',       tab: 'propuesta', cargo: 'Ingeniería y diseño' }
];
const FIN_ETAPA = { 1: 'enProceso', 2: 'realizada', 3: 'listaModulo', 4: 'plano', 5: 'gerente', 6: 'enviada' };

function estado(c) {
  const s = c.s;
  if (s.enviada) return 'Propuesta enviada';
  if (s.gerente) return 'Proyecto respaldado';
  if (s.plano) return 'En respaldo del comité';
  if (s.realizada && s.listaModulo) return 'Pendiente de plano';
  if (s.realizada) return 'Levantamiento completo';
  if (s.enProceso) return 'En proceso';
  if (s.visita) return 'Visita agendada';
  return 'Solicitud recibida';
}

function procesoHecho(c, n) { return !!c.s[FIN_ETAPA[n]]; }
function etapaActual(c) { return PROCESOS.find(p => !procesoHecho(c, p.n)) || null; }

// Quién tiene la pelota y qué tiene que hacer
function siguiente(c) {
  const s = c.s;
  if (s.enviada) return { rol: null, texto: 'Propuesta enviada: seguimiento comercial' };
  if (s.gerente) return { rol: 'diseno', texto: 'Enviar la propuesta al cliente' };
  if (s.plano) return s.jefe ? { rol: 'gerente', texto: 'Aprobar como gerente' } : { rol: 'jefe', texto: 'Establecer tiempos y aprobar como jefe de planta' };
  if (s.realizada && s.listaModulo) return { rol: 'diseno', texto: 'Definir niveles y módulos, y adjuntar el plano' };
  if (s.realizada) return { rol: 'asesor', texto: 'Revisar y terminar la lista de nivel' };
  if (s.enProceso) return { rol: 'asesor', texto: 'Completar el levantamiento' };
  if (s.visita) return { rol: 'asesor', texto: 'Hacer la visita y pulsar «En proceso»' };
  if (!c.asesor) return { rol: 'asesor', texto: 'Tomar la solicitud' };
  return { rol: 'asesor', texto: 'Agendar la visita' };
}

function ambienteEspecial(c) { return c.form.ambiente && c.form.ambiente !== 'Temperatura ambiente'; }

/* ---------- Ayudas ---------- */
const numo = v => (v == null || v === '' || isNaN(Number(String(v).replace(',', '.'))) ? null : Number(String(v).replace(',', '.')));
const famDe = cfg => (cfg && cfg.familia === 'Manual' ? 'RM' : 'RP');
function hol(k, f) { const H = DB.catalogo.holguras; return Number(H[`${k}_${f}`] ?? H[k] ?? 0); }

// Clasificación automática por peso (kg/nivel): ≤150 liviana, ≤500 mediana, ≤2000 pesada
function clasificar(peso) {
  const p = Number(peso) || 0;
  if (!p) return '';
  if (p <= 150) return 'Liviana';
  if (p <= 500) return 'Mediana';
  if (p <= 2000) return 'Pesada';
  return 'Fuera de catálogo';
}

// Medidas de la unidad de carga. B = frente (lado del pasillo), C = profundidad, A = alto con carga.
function dimsCarga(h) {
  if (h.manipulacion === 'Pallet') {
    const A = (numo(h.psAlt) || 0) + (numo(h.merAlt) || 0);
    // La mercadería ocupa el mismo largo y fondo que el pallet, salvo excepción autorizada
    const sob = h.merSobresale && h.merAutorizada;
    const B = sob ? Math.max(numo(h.psLong) || 0, numo(h.merLong) || 0) : numo(h.psLong);
    const C = sob ? Math.max(numo(h.psProf) || 0, numo(h.merProf) || 0) : numo(h.psProf);
    return { B: B || null, C: C || null, A: A || null, unidad: 'pallet' };
  }
  if (h.manipulacion === 'Manual') return { B: numo(h.cjLong), C: numo(h.cjProf), A: numo(h.cjAlt), unidad: 'caja' };
  return { B: null, C: null, A: null, unidad: '' };
}

function montacargasDe(h) {
  if (!h.mcCod) return null;
  if (h.mcCod === 'Otro') return { codigo: 'Otro', modelo: h.mcModelo || 'Otro montacargas', tipo: h.mcTipoOp || '', capacidad: numo(h.mcCap), elevacion: numo(h.mcElev), giro: numo(h.mcGiro), pasillo: numo(h.mcPasillo) };
  return DB.catalogo.montacargas.find(m => m.codigo === h.mcCod) || null;
}
const usaMontacargas = h => h.manipulacion === 'Pallet' || !!h.conMontacargas;

/* ---------- Configuración estándar por nivel ---------- */
function configDe(c) { return DB.catalogo.configs.find(x => x.codigo === c.hoja?.config); }

// Evalúa todas las configuraciones. Devuelve [{cfg, ok, pendiente, motivos[], avisos[], n}]
function evaluarConfigs(h) {
  const cat = DB.catalogo, p = cat.parametros;
  const peso = Number(h.peso) || 0;
  const familia = h.manipulacion === 'Pallet' ? 'Paletizado' : 'Manual';
  const d = dimsCarga(h);
  const margen = 1 - (Number(cat.holguras.margen_cap) || 0) / 100;
  const mc = usaMontacargas(h) ? montacargasDe(h) : null;
  const alturaLibre = numo(h.alturaLibre);
  return cat.configs.map(cfg => {
    const f = famDe(cfg), motivos = [], avisos = [];
    let pendiente = false;
    if (cfg.familia !== familia) return { cfg, ok: false, pendiente: !cfg.aprobada, motivos: [`es para carga ${cfg.familia === 'Manual' ? 'manual (cajas)' : 'paletizada'}`], avisos, n: null };
    // Capacidad
    if (p.modo === 'Operativo') {
      if (!cfg.aprobada || !(Number(cfg.capAprobada) > 0)) pendiente = true;
      else if (peso && Number(cfg.capAprobada) * margen < peso) motivos.push(`capacidad insuficiente: ${mm(cfg.capAprobada)} kg/nivel aprobados`);
    } else if (peso && Number(cfg.capacidad) * margen < peso) motivos.push(`capacidad insuficiente: ${mm(cfg.capacidad)} kg/nivel`);
    // Longitud: Lreq = n×B + (n−1)×holgura + 2×holgura de extremo
    let n = null;
    if (d.B) {
      const ci = hol('ci', f), ce = hol('ce', f);
      n = Math.floor((cfg.largo - 2 * ce + ci) / (d.B + ci));
      if (n < 1) motivos.push(`longitud insuficiente: la viga de ${mm(cfg.largo)} mm no recibe una unidad de ${mm(d.B)} mm con holguras`);
    }
    // Fondo: manual fondo ≥ C + holgura · pallet fondo ≥ P − voladizo
    if (d.C) {
      if (f === 'RM') { const req = d.C + hol('cf', f); if (cfg.fondo < req) motivos.push(`dimensiones incompatibles: la ${d.unidad} pide fondo de ${mm(req)} mm`); }
      else {
        const req = d.C - hol('vol', f);
        if (cfg.fondo < req) motivos.push(`dimensiones incompatibles: el pallet de ${mm(d.C)} mm pide fondo de ${mm(req)} mm`);
        else if (d.C < cfg.fondo) avisos.push(`el pallet (${mm(d.C)} mm) es más corto que el fondo (${mm(cfg.fondo)} mm): revisar apoyo o durmientes`);
      }
    }
    // Avisos que no bloquean (los resuelve Ingeniería)
    if (alturaLibre && cfg.alto > alturaLibre * 1000 - hol('techo', f)) avisos.push(`el marco de referencia (${mm(cfg.alto)} mm) supera la altura libre; Ingeniería ajusta la altura`);
    if (mc && mc.capacidad && peso && n) { const porUnidad = peso / n; if (mc.capacidad < porUnidad) avisos.push(`el montacargas levanta ${mm(mc.capacidad)} kg y cada unidad pesa ~${mm(Math.round(porUnidad))} kg`); }
    if (p.modo === 'Operativo' && pendiente) motivos.push('pendiente de validación técnica de Ingeniería');
    return { cfg, ok: motivos.length === 0, pendiente: pendiente || !cfg.aprobada, motivos, avisos, n };
  });
}

// Alturas: marco ≥ base + cargas×(A + holgura) + tope ; viga más alta + elevación extra ≤ elevación del montacargas
function alturasNiveles(h, cfg, E) {
  const f = famDe(cfg), d = dimsCarga(h);
  if (!d.A || !E) return null;
  const paso = d.A + hol('cv', f);
  const piso = h.nivelPiso !== 'No';
  const base = piso ? 0 : hol('base', f);
  const cargas = piso ? E + 1 : E;
  const altoReq = base + cargas * paso + hol('tope', f);
  const vigaAlta = piso ? E * paso : base + (E - 1) * paso;
  return { paso, altoReq, vigaAlta };
}
// Máximo orientativo de niveles elevados por techo y montacargas
function nivelesMaximos(h, cfg) {
  const f = famDe(cfg), alturaLibre = numo(h.alturaLibre);
  const mc = usaMontacargas(h) ? montacargasDe(h) : null;
  if (!dimsCarga(h).A) return null;
  let max = 0, limite = '';
  for (let E = 1; E <= 20; E++) {
    const a = alturasNiveles(h, cfg, E);
    if (alturaLibre && a.altoReq > alturaLibre * 1000 - hol('techo', f)) { limite = 'altura libre'; break; }
    if (mc && mc.elevacion && a.vigaAlta + hol('elev_extra', f) > mc.elevacion) { limite = 'elevación del montacargas'; break; }
    max = E;
  }
  return { max, limite };
}

function marcoDe(cfg, alto) {
  return DB.catalogo.marcos.find(m => m.perfil === cfg.perfil && Number(m.fondo) === Number(cfg.fondo) && Number(m.alto) === Number(alto));
}
function apoyosPosibles(cfg) {
  return DB.catalogo.apoyos.filter(a => a.grupo === cfg.viga && Number(a.largo) === Number(cfg.largo) && Number(a.fondo) === Number(cfg.fondo));
}
// Superficie de apoyo elegida (o la de la configuración por defecto)
function apoyoDe(c) {
  const cfg = configDe(c); if (!cfg) return null;
  const elegido = c.hoja.apoyo;
  if (elegido === 'Sin superficie') return null;
  const tipo = elegido || cfg.apoyo;
  return apoyosPosibles(cfg).find(a => a.tipo === tipo) || null;
}

/* ---------- Recetas: por nivel elevado, por marco y por módulo ---------- */
function lineasReceta(c) {
  const cfg = configDe(c); if (!cfg) return [];
  const h = c.hoja, f = famDe(cfg), cat = DB.catalogo;
  const alto = Number(c.ing?.alturaMarco) || cfg.alto;
  const mr = marcoDe(cfg, alto);
  const viga = cat.vigas.find(v => v.viga === cfg.viga && Number(v.largo) === Number(cfg.largo));
  const fijo = t => cat.fijos.find(x => x.cod === `RKS-${t}-${f}`) || { descripcion: t, precio: null };
  const ap = apoyoDe(c);
  const colP = h.colorPerfil ? ` · perfil ${h.colorPerfil.toLowerCase()}` : '';
  const colV = h.colorViga ? ` · ${h.colorViga.toLowerCase()}` : '';
  return [
    { id: 'VIG', base: 'nivel', el: `Viga ${cfg.viga} completa${colV}`, medida: `${mm(cfg.largo)} mm`, por: numo(cfg.vigasNivel), pu: numo(viga?.precio), nota: `${cfg.extremosNivel || 4} extremos de conexión por nivel incluidos` },
    { id: 'SEG', base: 'nivel', el: fijo('SEG').descripcion, medida: '—', por: numo(cfg.segurosNivel), pu: numo(fijo('SEG').precio), nota: cfg.segurosNivel == null ? 'cantidad pendiente (receta M55)' : '' },
    ...(ap ? [{ id: 'APO', base: 'nivel', el: ap.tipo, medida: ap.dimension, por: numo(ap.unidades), pu: numo(ap.precio), nota: 'superficie de apoyo' }] : []),
    { id: 'MAR', base: 'marco', el: `Marco ${cfg.perfil} completo${colP}`, medida: `${mm(alto)} × ${mm(cfg.fondo)} mm`, por: 1, pu: mr ? numo(mr.precio) : null, nota: mr ? '' : 'no hay receta para esa altura' },
    { id: 'PLB', base: 'marco', el: fijo('PLB').descripcion, medida: '—', por: 2, pu: numo(fijo('PLB').precio) },
    { id: 'ANC', base: 'marco', el: fijo('ANC').descripcion, medida: '—', por: 4, pu: numo(fijo('ANC').precio) },
    ...(h.placas === 'Sí' ? [{ id: 'NIV', base: 'marco', el: fijo('NIV').descripcion, medida: '—', por: 2, pu: numo(fijo('NIV').precio), nota: 'el piso las requiere' }] : []),
    { id: 'KIT', base: 'modulo', el: fijo('KIT').descripcion, medida: '—', por: 1, pu: numo(fijo('KIT').precio) }
  ].map(l => ({ ...l, total: l.por == null || l.pu == null ? null : l.por * l.pu }));
}
const sumaConocida = ls => ls.reduce((s, l) => s + (l.total || 0), 0);
const hayPendiente = ls => ls.some(l => l.total == null);

// Etapa 3 · lista de UN nivel elevado + lo que va por marco y por módulo
function listaNivel(c) {
  const ls = lineasReceta(c);
  const g = b => ls.filter(l => l.base === b);
  const nivel = g('nivel'), marco = g('marco'), modulo = g('modulo');
  return { nivel, marco, modulo, precioNivel: sumaConocida(nivel), precioMarco: sumaConocida(marco), precioModulo: sumaConocida(modulo), pendientes: ls.filter(l => l.total == null).length };
}

// Despiece del marco (fabricación, informativo)
function despieceMarco(c) {
  const cfg = configDe(c); if (!cfg) return null;
  const mr = marcoDe(cfg, Number(c.ing?.alturaMarco) || cfg.alto); if (!mr) return null;
  const N = { perfilIzq: 'Perfil izquierdo', perfilDer: 'Perfil derecho', riostraH: 'Riostra horizontal', riostraD: 'Riostra diagonal', baseRiostra: 'Base riostra', soporteRiostra: 'Soporte riostra', placaBase: 'Placa base', pernos: 'Perno de armado', tuercas: 'Tuerca de seguridad', anclajes: 'Anclaje' };
  return { marco: mr, filas: Object.entries(N).map(([k, el]) => ({ el, cant: numo(mr[k]) })) };
}

/* ---------- Etapa 4 · cantidades del proyecto ---------- */
function cantidadesProyecto(c) {
  const g = c.ing || {};
  const modulos = Number(g.modulos) || 0, filas = Number(g.filas) || 0, E = Number(g.niveles) || 0;
  return { modulos, filas, E, marcos: modulos ? modulos + filas : 0, nivTot: modulos * E };
}

function accesoriosElegidos(c) {
  const h = c.hoja;
  if (h.requiereAcc !== 'Sí') return [];
  return DB.catalogo.accesorios.filter(a => (h.accs || {})[a.id]);
}
function precioAccesorio(a, cfg) {
  const area = cfg ? (cfg.largo * cfg.fondo) / 1e6 : 0;
  return (Number(a.fijo) || 0) + (Number(a.m2) || 0) * area;
}

// Lista final: receta × (niveles totales | marcos | módulos) + accesorios. Ingeniería puede ajustar.
function listaFinal(c) {
  const q = cantidadesProyecto(c), cfg = configDe(c), aj = c.ajustes || {};
  const mult = { nivel: q.nivTot, marco: q.marcos, modulo: q.modulos };
  const regla = { nivel: `× ${q.nivTot} niveles`, marco: `× ${q.marcos} marcos`, modulo: `× ${q.modulos} módulos` };
  const conAjuste = (key, calc) => (aj[key] != null && aj[key] !== '' ? Number(aj[key]) : calc);
  const items = lineasReceta(c).map(l => {
    const calc = l.por == null ? null : l.por * mult[l.base];
    const cant = conAjuste('m' + l.id, calc);
    return { key: 'm' + l.id, el: l.el, medida: l.medida, base: l.base, formula: l.por == null ? 'pendiente' : `${l.por} ${regla[l.base]} = ${calc}`, cant, pu: l.pu, total: cant == null || l.pu == null ? null : cant * l.pu, ajustado: cant !== calc };
  });
  const acc = accesoriosElegidos(c).map(a => {
    const calc = a.regla === 'nivel' ? a.porUnidad * q.nivTot : a.regla === 'marco' ? a.porUnidad * q.marcos : (Number((c.ing?.acc || {})[a.id]) || 0);
    const cant = conAjuste('a' + a.id, calc), pu = precioAccesorio(a, cfg);
    return { key: 'a' + a.id, id: a.id, el: a.nombre + ' · accesorio', medida: a.regla === 'nivel' && cfg ? `${mm(cfg.largo)} × ${mm(cfg.fondo)} mm` : '', regla: a.regla,
      formula: a.regla === 'proyecto' ? 'definido por Ingeniería' : `${a.porUnidad} ${regla[a.regla]} = ${calc}`, cant, pu, total: cant * pu, ajustado: cant !== calc, acc: true };
  });
  const todos = [...items, ...acc];
  return { items, acc, ...q, total: sumaConocida(todos), pendientes: todos.filter(i => i.total == null).length };
}

// Servicios sugeridos para la propuesta (fosfato solo si el ambiente es especial). La instalación la fija el comité.
function serviciosSugeridos(c) {
  const q = cantidadesProyecto(c), cat = DB.catalogo;
  const sv = id => cat.servicios.find(s => s.id === id);
  const out = [];
  if (ambienteEspecial(c) && sv('SRV-FOS')) out.push({ nombre: `${sv('SRV-FOS').nombre} · ambiente ${String(c.form.ambiente).toLowerCase()} · ${q.modulos} módulos`, valor: sv('SRV-FOS').precio * q.modulos });
  if (sv('SRV-TRA')) out.push({ nombre: `${sv('SRV-TRA').nombre} · 1 viaje`, valor: sv('SRV-TRA').precio });
  return out;
}
function instalacionSugerida(c) {
  const s = DB.catalogo.servicios.find(x => x.id === 'SRV-INS');
  return s ? s.precio * cantidadesProyecto(c).modulos : 0;
}

function totalesPropuesta(c) {
  const lf = listaFinal(c);
  const inst = Number(c.respaldo?.instalacionPrecio) || 0;
  const serv = (c.propuesta?.servicios || []).reduce((s, x) => s + (Number(x.valor) || 0), 0) + inst;
  const iva = DB.catalogo.parametros.iva;
  const base = lf.total + serv;
  return { productos: lf.total, servicios: serv, instalacion: inst, iva: base * iva / 100, ivaPct: iva, total: base * (1 + iva / 100), pendientes: lf.pendientes };
}

/* ---------- Validación del levantamiento ---------- */
function faltantesHoja(c) {
  const h = c.hoja, f = [];
  const req = (cond, txt) => { if (!cond) f.push(txt); };
  req(h.manipulacion, '1 · Tipo de carga (pallet o manual)');
  if (h.manipulacion === 'Pallet') {
    req(h.palletTipo, '1 · Tipo de pallet');
    req(numo(h.psLong) && numo(h.psProf) && numo(h.psAlt), '1 · Medidas del pallet vacío');
    req(numo(h.merAlt), '1 · Altura de la mercadería');
    if (h.merSobresale) {
      req(numo(h.merLong) && numo(h.merProf), '1 · Medidas de la mercadería que sobresale');
      if ((numo(h.merLong) || 0) > (numo(h.psLong) || 0) || (numo(h.merProf) || 0) > (numo(h.psProf) || 0)) req(h.merAutorizada, '1 · La mercadería excede el pallet: falta la excepción autorizada');
    }
  } else if (h.manipulacion === 'Manual') {
    req(h.cajaTipo, '1 · Tipo de caja');
    req(numo(h.cjLong) && numo(h.cjProf) && numo(h.cjAlt), '1 · Medidas de la caja');
  }
  req(Number(h.peso) > 0, '1 · Peso máximo por nivel');
  ['columnas', 'cerchas', 'bordos', 'rampas'].forEach(k => req(h[k], '2 · ' + { columnas: 'Columnas', cerchas: 'Cerchas', bordos: 'Bordos', rampas: 'Rampas o plataformas' }[k]));
  req(numo(h.alturaLibre), '2 · Altura libre');
  req(h.piso, '2 · Tipo de piso');
  req(h.placas, '2 · ¿Requiere placas de nivelación?');
  if (h.manipulacion && usaMontacargas(h)) {
    req(h.mcCod, '3 · Montacargas');
    if (h.mcCod === 'Otro') req(numo(h.mcElev) && numo(h.mcPasillo), '3 · Elevación y pasillo del montacargas');
  }
  const cfgEval = h.config && h.manipulacion ? evaluarConfigs(h).find(e => e.cfg.codigo === h.config) : null;
  req(h.config, '4 · Configuración estándar por nivel');
  if (cfgEval && !cfgEval.ok) f.push(`4 · La configuración ${h.config} ya no es compatible: elige otra`);
  req(h.nivelPiso, '4 · Nivel al piso');
  req((c.layout || []).length > 0, '5 · Foto del layout');
  req(h.requiereAcc, '7 · ¿Se requieren accesorios?');
  if (h.requiereAcc === 'Sí') req(accesoriosElegidos(c).length > 0, '7 · Elige al menos un accesorio');
  req(h.colorPerfil, '8 · Color del perfil');
  req(h.colorViga, '8 · Color de la viga');
  req(c.s.conforme, 'Cierre · Botón «Conforme» del cliente');
  return f;
}

/* ---------- Plazos ---------- */
function diasAbierta(c) { return ((c.s.enviada || Date.now()) - c.s.recibida) / DIA_MS; }
function plazo(c) {
  const d = diasAbierta(c), p = DB.catalogo.parametros;
  if (c.s.enviada) return d <= p.meta ? { txt: 'Enviada a tiempo', cls: 'ok' } : { txt: 'Enviada fuera de plazo', cls: 'er' };
  if (d >= p.escalarDia) return { txt: 'Vencida', cls: 'er', escalar: true, recordar: true };
  if (d >= p.recordarDia) return { txt: 'En riesgo', cls: 'al', recordar: true };
  return { txt: 'En plazo', cls: 'ok' };
}

// Inicio y fin de cada etapa (para indicadores)
function tramosEtapas(c) {
  const s = c.s;
  let ini = s.recibida;
  return PROCESOS.map(p => {
    const fin = s[FIN_ETAPA[p.n]] || null;
    const t = { n: p.n, nombre: p.nombre, cargo: p.cargo, ini: ini || null, fin, dias: ini && fin ? Math.max(0, (fin - ini) / DIA_MS) : null };
    if (fin) ini = fin; else ini = null;
    return t;
  });
}
function tiemposProceso(c) {
  const o = {};
  tramosEtapas(c).forEach(t => { o[t.nombre] = t.dias; });
  return o;
}

// Resultado de la propuesta: Ejecutada, No ejecutada o Pendiente (sin respuesta pasa a No ejecutada a los N días)
function resultadoDe(c) {
  if (!c.s.enviada) return null;
  if (c.resultado?.valor) return { valor: c.resultado.valor, ts: c.resultado.ts, auto: false };
  const lim = Number(DB.catalogo.parametros.diasNoEjecutada) || 30;
  if ((Date.now() - c.s.enviada) / DIA_MS > lim) return { valor: 'No ejecutada', ts: c.s.enviada + lim * DIA_MS, auto: true };
  return { valor: 'Pendiente', ts: null, auto: false };
}

// Nombre de quien tiene que actuar ahora (en las etapas del asesor, el asesor asignado)
function responsable(c) {
  const sg = siguiente(c);
  if (!sg.rol) return '—';
  if (sg.rol === 'asesor' && c.asesor) return c.asesor;
  if (sg.rol === 'asesor') return 'Asesores (sin asignar)';
  return USUARIOS[sg.rol].nombre;
}
