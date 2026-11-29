/* Reglas del negocio: estados, módulo estándar, listas de materiales, propuesta y plazos.
   Las reglas de selección del módulo son ilustrativas hasta tener el catálogo real de la empresa. */

const ESTADOS = [
  'Solicitud recibida', 'Visita agendada', 'En proceso', 'Requisitos completos',
  'Lista del módulo terminada', 'Plano en aprobación', 'Plano aprobado', 'Lista final terminada', 'Propuesta enviada'
];

const PROCESOS = [
  { n: 1, nombre: 'Prospección',  tab: 'resumen'  },
  { n: 2, nombre: 'Requisitos',   tab: 'hoja'     },
  { n: 3, nombre: 'Lista módulo', tab: 'lista'    },
  { n: 4, nombre: 'Plano',        tab: 'plano'    },
  { n: 5, nombre: 'Respaldo',     tab: 'respaldo' },
  { n: 6, nombre: 'Lista final',  tab: 'final'    },
  { n: 7, nombre: 'Propuesta',    tab: 'propuesta'}
];

function estado(c) {
  const s = c.s;
  if (s.enviada) return 'Propuesta enviada';
  if (s.listaFinal) return 'Lista final terminada';
  if (s.gerente) return 'Plano aprobado';
  if (s.plano) return 'Plano en aprobación';
  if (s.realizada && s.listaModulo) return 'Lista del módulo terminada';
  if (s.realizada) return 'Requisitos completos';
  if (s.enProceso) return 'En proceso';
  if (s.visita) return 'Visita agendada';
  return 'Solicitud recibida';
}

// Proceso n terminado
function procesoHecho(c, n) {
  const s = c.s;
  return !!({ 1: s.enProceso, 2: s.realizada, 3: s.listaModulo, 4: s.plano, 5: s.gerente, 6: s.listaFinal, 7: s.enviada })[n];
}

// Quién tiene la pelota y qué tiene que hacer
function siguiente(c) {
  const s = c.s;
  if (s.enviada) return { rol: null, texto: 'Propuesta enviada: seguimiento comercial' };
  if (s.gerente) {
    if (!s.listaFinal) return { rol: 'diseno', texto: 'Terminar lista final y preparar propuesta' };
    return { rol: 'diseno', texto: 'Enviar la propuesta al cliente' };
  }
  if (s.plano) return s.jefe ? { rol: 'gerente', texto: 'Aprobar como gerente' } : { rol: 'jefe', texto: 'Establecer tiempos y aprobar como jefe de planta' };
  if (s.realizada && s.listaModulo) return { rol: 'diseno', texto: 'Elaborar y adjuntar el plano' };
  if (s.realizada) return { rol: 'asesor', texto: 'Revisar y terminar la lista del módulo' };
  if (s.enProceso) return { rol: 'asesor', texto: 'Completar la hoja de requisitos' };
  if (s.visita) return { rol: 'asesor', texto: 'Hacer la visita y pulsar «En proceso»' };
  if (!c.asesor) return { rol: 'asesor', texto: 'Tomar la solicitud' };
  return { rol: 'asesor', texto: 'Agendar la visita' };
}

function ambienteEspecial(c) { return c.form.ambiente && c.form.ambiente !== 'Temperatura ambiente'; }

/* ---------- Módulo estándar ---------- */
// Devuelve [{m, ok, motivos[], avisos[]}] para todos los módulos del catálogo.
function evaluarModulos(h) {
  const cat = DB.catalogo;
  const peso = Number(h.peso) || 0;
  const pallet = h.manipulacion === 'Pallet';
  const long = Number(pallet ? h.pcLong || h.psLong : h.cjLong) || 0;
  const prof = Number(pallet ? h.pcProf || h.psProf : h.cjProf) || 0;
  const altCarga = Number(pallet ? h.pcAlt : h.cjAlt) || 0;
  const alturaLibre = Number(String(h.alturaLibre || '').replace(',', '.')) || 0;
  return cat.modulos.map(m => {
    const motivos = [], avisos = [];
    if (peso && m.capacidad < peso) motivos.push(`soporta ${mm(m.capacidad)} kg/nivel`);
    if (pallet && long) { const req = 2 * long + 300; if (m.largo < req) motivos.push(`frente corto para 2 pallets (${mm(req)} mm)`); }
    if (!pallet && long && m.largo < long + 100) motivos.push('frente corto para la caja');
    if (prof) {
      if (pallet && (m.fondo < prof - 200 || m.fondo > prof + 150)) motivos.push(`fondo ${mm(m.fondo)} no calza con ${mm(prof)}`);
      if (!pallet && m.fondo < prof - 100) motivos.push('fondo corto para la caja');
    }
    if (alturaLibre && m.alto > alturaLibre * 1000 - 200) motivos.push(`no entra en ${num1(alturaLibre)} m de altura libre`);
    // Huecos dentro del alto del marco: con nivel al piso, el primer nivel no lleva vigas.
    const niveles = Number(h.niveles) || m.nivelesSugeridos;
    const huecos = Math.max(1, niveles - (h.nivelPiso === 'No' ? 0 : 1));
    const hueco = Math.round(m.alto / huecos);
    if (altCarga && hueco < altCarga + 150) avisos.push(`con ${niveles} niveles el hueco queda en ${mm(hueco)} mm (la carga pide ${mm(altCarga + 150)})`);
    let porNivel = '';
    if (pallet) porNivel = '2 pallets por nivel';
    else if (long) porNivel = `${Math.max(1, Math.floor((m.largo - 100) / long))} cajas por nivel en horizontal`;
    return { m, ok: motivos.length === 0, motivos, avisos, porNivel };
  });
}

function moduloDe(c) { return DB.catalogo.modulos.find(m => m.codigo === c.hoja.modulo); }
function componente(id) { return DB.catalogo.componentes.find(x => x.id === id) || { id, nombre: id + ' (no está en el catálogo)', medida: '—', precio: 0 }; }

// Lista de materiales de UN módulo (Proceso 3)
function listaModulo(c) {
  const h = c.hoja, m = moduloDe(c);
  if (!m) return { items: [], total: 0 };
  const niveles = Number(h.niveles) || m.nivelesSugeridos;
  const pares = Math.max(1, niveles - (h.nivelPiso === 'Sí' ? 1 : 0));
  const marco = componente(m.marco), viga = componente(m.vigaComp), seg = componente('SEG'), plb = componente('PLB');
  const riostras = Math.ceil(m.alto / 600);
  const items = [
    { el: `${marco.nombre} · ${(h.colorPerfil || 'color por definir').toLowerCase()}`, medida: marco.medida, nota: `${riostras} riostras incluidas`, cant: 1, pu: marco.precio },
    { el: `${viga.nombre} · ${(h.colorViga || 'color por definir').toLowerCase()}`, medida: viga.medida, nota: h.nivelPiso === 'Sí' ? 'primer nivel al piso' : '', cant: pares, pu: viga.precio },
    { el: seg.nombre, medida: seg.medida, cant: pares * 4, pu: seg.precio },
    { el: plb.nombre, medida: plb.medida, cant: 2, pu: plb.precio }
  ].map(i => ({ ...i, total: i.cant * i.pu }));
  return { items, total: items.reduce((a, i) => a + i.total, 0), niveles, pares };
}

function accesoriosDe(c) {
  const h = c.hoja;
  if (h.requiereAcc !== 'Sí') return [];
  return DB.catalogo.accesorios
    .map(a => ({ id: a.id, el: a.nombre, cant: Number((h.acc || {})[a.id]) || 0, pu: a.precio }))
    .filter(a => a.cant > 0)
    .map(a => ({ ...a, total: a.cant * a.pu }));
}

// Lista final (Proceso 6): módulo × cantidad + accesorios, con ajustes de Ingeniería
function listaFinal(c) {
  const n = Number(c.plano?.modulos) || 0;
  const lm = listaModulo(c);
  const aj = c.ajustes || {};
  const items = lm.items.map((i, k) => {
    const calc = i.cant * n, cant = aj['m' + k] != null && aj['m' + k] !== '' ? Number(aj['m' + k]) : calc;
    return { key: 'm' + k, el: i.el, medida: i.medida, formula: `${i.cant} × ${n} = ${calc}`, cant, pu: i.pu, total: cant * i.pu, ajustado: cant !== calc };
  });
  const acc = accesoriosDe(c).map(a => {
    const cant = aj['a' + a.id] != null && aj['a' + a.id] !== '' ? Number(aj['a' + a.id]) : a.cant;
    return { key: 'a' + a.id, el: a.el + ' · accesorio', medida: '', formula: String(a.cant), cant, pu: a.pu, total: cant * a.pu, ajustado: cant !== a.cant, acc: true };
  });
  const subMod = items.reduce((s, i) => s + i.total, 0), subAcc = acc.reduce((s, i) => s + i.total, 0);
  return { items, acc, n, subMod, subAcc, total: subMod + subAcc };
}

// Servicios sugeridos para la propuesta (el fosfato entra solo si el ambiente es especial)
function serviciosSugeridos(c) {
  const n = Number(c.plano?.modulos) || 0;
  return DB.catalogo.servicios
    .filter(s => s.id !== 'FOS' || ambienteEspecial(c))
    .map(s => ({ nombre: s.nombre + (s.id === 'FOS' ? ` · ambiente ${String(c.form.ambiente).toLowerCase()}` : ''), valor: s.porModulo ? s.precio * n : s.precio }));
}

function totalesPropuesta(c) {
  const lf = listaFinal(c);
  const serv = (c.propuesta?.servicios || []).reduce((s, x) => s + (Number(x.valor) || 0), 0);
  const iva = DB.catalogo.parametros.iva;
  const base = lf.total + serv;
  return { productos: lf.total, servicios: serv, iva: base * iva / 100, ivaPct: iva, total: base * (1 + iva / 100) };
}

/* ---------- Validación de la hoja ---------- */
function faltantesHoja(c) {
  const h = c.hoja, f = [];
  const req = (cond, txt) => { if (!cond) f.push(txt); };
  req(h.manipulacion, '1 · Manipulación de la carga');
  if (h.manipulacion === 'Pallet') {
    req(h.psAlt && h.psLong && h.psProf, '1 · Medidas del pallet sin carga');
    req(h.pcAlt && h.pcLong && h.pcProf, '1 · Medidas del pallet con carga');
  } else if (h.manipulacion === 'Manual') {
    req(h.cjAlt && h.cjLong && h.cjProf, '1 · Medidas de la caja más alta');
  }
  req(Number(h.peso) > 0, '1 · Peso que debe soportar el rack');
  req(h.clasificacion, '1 · Clasificación de carga');
  req(h.modulo, '2 · Módulo estándar');
  req(Number(h.niveles) > 0, '2 · Número de niveles');
  req(h.nivelPiso, '2 · Nivel al piso');
  ['columnas', 'cerchas', 'bordos', 'rampas'].forEach(k => req(h[k], '3 · ' + { columnas: 'Columnas', cerchas: 'Cerchas', bordos: 'Bordos', rampas: 'Rampas o plataformas' }[k]));
  req(h.alturaLibre, '3 · Altura libre');
  req(h.piso, '3 · Tipo de piso');
  req(h.placas, '3 · ¿Requiere placas de nivelación?');
  if (h.manipulacion === 'Pallet' || h.conMontacargas) {
    req(h.mcTipo, '4 · Tipo de montacargas');
    req(h.mcAltura, '4 · Altura máxima de la torre');
    if (h.mcTipo === 'Otro') req(h.mcGiro && h.mcPasillo, '4 · Radio de giro y pasillo (montacargas «Otro»)');
  }
  req((c.layout || []).length > 0, '5 · Foto del layout');
  req(h.requiereAcc, '7 · ¿Se requieren accesorios?');
  if (h.requiereAcc === 'Sí') req(accesoriosDe(c).length > 0, '7 · Cantidad de al menos un accesorio');
  req(h.colorPerfil, '8 · Color del perfil');
  req(h.colorViga, '8 · Color de la viga');
  req(c.s.conforme, 'Cierre · Botón «Conforme» del cliente');
  return f;
}

/* ---------- Plazos ---------- */
function diasAbierta(c) { return ((c.s.enviada || Date.now()) - c.s.recibida) / DIA_MS; }
function plazo(c) {
  if (c.s.enviada) return { txt: 'Enviada', cls: 'in' };
  const d = diasAbierta(c), p = DB.catalogo.parametros;
  if (d >= p.escalarDia) return { txt: 'Fuera', cls: 'er', escalar: true, recordar: true };
  if (d >= p.recordarDia) return { txt: 'En riesgo', cls: 'al', recordar: true };
  return { txt: 'En plazo', cls: 'ok' };
}

// Días por proceso (para el tablero)
function tiemposProceso(c) {
  const s = c.s, d = (a, b) => (a && b ? Math.max(0, (b - a) / DIA_MS) : null);
  return {
    'Prospección': d(s.recibida, s.enProceso),
    'Requisitos': d(s.enProceso, s.realizada),
    'Plano': d(Math.max(s.realizada || 0, s.listaModulo || 0) || null, s.plano),
    'Respaldo': d(s.plano, s.gerente),
    'Lista y propuesta': d(s.gerente, s.enviada)
  };
}

// Nombre de quien tiene que actuar ahora (en las etapas del asesor, el asesor asignado)
function responsable(c) {
  const sg = siguiente(c);
  if (!sg.rol) return '—';
  if (sg.rol === 'asesor' && c.asesor) return c.asesor;
  if (sg.rol === 'asesor') return 'Asesores (sin asignar)';
  return USUARIOS[sg.rol].nombre;
}
