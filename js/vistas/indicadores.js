/* Indicadores de gestión (IND-01 a IND-05). Se calculan solos desde el historial de cada expediente.
   Todos se agrupan por el mes de ingreso de la solicitud. */
const CARGOS = ['Asesor Comercial', 'Ingeniería y diseño', 'Comité de proyectos'];
const CARGO_DE_ROL = { asesor: 'Asesor Comercial', diseno: 'Ingeniería y diseño', jefe: 'Comité de proyectos', gerente: '' };
window.IND = window.IND || {};

const tc = c => (c.s.enviada ? (c.s.enviada - c.s.recibida) / DIA_MS : null);
const valorCot = c => { const v = c.propuesta?.versiones || []; return v.length ? Number(v[v.length - 1].total) || 0 : 0; };
const enPeriodo = (c, mes, anio) => { const d = new Date(c.s.recibida); return d.getFullYear() === anio && (mes === -1 || d.getMonth() === mes); };

function calcularIndicadores(cots) {
  const p = DB.catalogo.parametros;
  const env = cots.filter(c => c.s.enviada);
  const tcs = env.map(tc);
  const media = tcs.length ? tcs.reduce((a, b) => a + b, 0) / tcs.length : null;
  // Promedio de días por etapa
  const etapas = PROCESOS.map(pr => {
    const ds = cots.map(c => tramosEtapas(c)[pr.n - 1].dias).filter(x => x != null);
    return { nombre: pr.nombre, cargo: pr.cargo, dias: ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : null, n: ds.length };
  });
  const dentro = tcs.filter(x => x <= p.meta).length;
  const ce = env.length ? dentro / env.length * 100 : null;
  // IND-03: por cargo · ingresadas = llegaron a alguna etapa del cargo; en proceso = su etapa actual es del cargo
  const cargos = CARGOS.map(cg => {
    const ing = cots.filter(c => tramosEtapas(c).some(t => t.cargo === cg && t.ini));
    const proc = ing.filter(c => etapaActual(c)?.cargo === cg);
    const fin = ing.length - proc.length;
    return { cargo: cg, I: ing.length, P: proc.length, F: fin, TF: ing.length ? fin / ing.length * 100 : null };
  });
  // IND-04 y 05
  const res = env.map(c => ({ c, r: resultadoDe(c).valor, v: valorCot(c) }));
  const E = res.filter(x => x.r === 'Ejecutada'), NE = res.filter(x => x.r === 'No ejecutada'), PE = res.filter(x => x.r === 'Pendiente');
  const VE = E.reduce((s, x) => s + x.v, 0), VNE = NE.reduce((s, x) => s + x.v, 0);
  return {
    total: cots.length, enviadas: env.length, abiertas: cots.length - env.length, media, etapas, dentro, ce, cargos,
    E: E.length, NE: NE.length, PE: PE.length, TE: E.length + NE.length ? E.length / (E.length + NE.length) * 100 : null,
    VE, VNE, VPE: PE.reduce((s, x) => s + x.v, 0), PVE: VE + VNE ? VE / (VE + VNE) * 100 : null,
    riesgo: cots.filter(c => !c.s.enviada && plazo(c).cls === 'al'), vencidas: cots.filter(c => !c.s.enviada && plazo(c).cls === 'er')
  };
}
function semaforo(ce) {
  const m = DB.catalogo.parametros.metaCumplimiento;
  if (ce == null) return { cls: '', txt: 'sin datos' };
  if (ce >= m) return { cls: 'ok', txt: '● Verde · cumple la meta' };
  if (ce >= 60) return { cls: 'al', txt: '▲ Amarillo · 60 a 79 %' };
  return { cls: 'er', txt: '■ Rojo · menos de 60 %' };
}
const pct = v => (v == null ? '—' : num1(v) + ' %');
const dd = v => (v == null ? '—' : num1(v) + ' d');

VISTAS.indicadores = () => {
  const p = DB.catalogo.parametros, hoy = new Date();
  const st = window.IND;
  if (st.anio == null) { st.anio = hoy.getFullYear(); st.mes = hoy.getMonth(); }
  if (st.cargo == null) st.cargo = ROL === 'gerente' ? '' : CARGO_DE_ROL[ROL] || '';
  const cots = DB.cots.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i);
  const delPeriodo = cots.filter(c => enPeriodo(c, st.mes, st.anio));
  const k = calcularIndicadores(delPeriodo);
  const sem = semaforo(k.ce);
  const anios = [...new Set([hoy.getFullYear(), ...cots.map(c => new Date(c.s.recibida).getFullYear())])].sort();
  // Serie mensual del año elegido
  const meses = MESES_C.map((m, i) => ({ m, k: calcularIndicadores(cots.filter(c => enPeriodo(c, i, st.anio))) }));
  const maxTC = Math.max(p.meta * 1.4, ...meses.map(x => x.k.media || 0));
  const maxN = Math.max(1, ...meses.map(x => x.k.E + x.k.NE));
  const maxV = Math.max(1, ...meses.map(x => x.k.VE + x.k.VNE));
  const maxEt = Math.max(0.1, ...k.etapas.map(e => e.dias || 0));
  const cargosVer = st.cargo ? k.cargos.filter(x => x.cargo === st.cargo) : k.cargos;
  const periodo = st.mes === -1 ? `todo ${st.anio}` : `${MESES_L[st.mes].toLowerCase()} ${st.anio}`;

  const colMes = (x, i, alto, partes, tip) => `<div class="col" title="${esc(tip)}">${partes.map(([v, cls]) => `<i class="${cls}" style="height:${Math.max(v > 0 ? 2 : 0, v / alto * 100)}%"></i>`).join('')}<span ${i === st.mes ? 'class="sel"' : ''}>${x.m}</span></div>`;
  return { titulo: 'Indicadores', html: `
    <div class="filtros">
      <label class="campo"><span>Mes de ingreso</span><select id="ind-mes" data-act-change="indFiltro" data-f="mes">${opciones([{ v: -1, l: 'Todo el año' }, ...MESES_L.map((m, i) => ({ v: i, l: m }))], st.mes, 'Mes')}</select></label>
      <label class="campo"><span>Año</span><select id="ind-anio" data-act-change="indFiltro" data-f="anio">${opciones(anios.map(a => ({ v: a, l: String(a) })), st.anio, 'Año')}</select></label>
      <label class="campo"><span>Cargo</span><select id="ind-cargo" data-act-change="indFiltro" data-f="cargo">${opciones([{ v: '', l: 'Todos los cargos' }, ...CARGOS.map(c => ({ v: c, l: c }))], st.cargo, 'Todos los cargos')}</select></label>
      <button class="btn sec" data-act="exportarIndicadores" style="align-self:end">Exportar a Excel</button>
    </div>
    <div class="sub">${k.total} solicitudes ingresadas en ${esc(periodo)} · ${k.enviadas} con propuesta enviada · ${k.abiertas} abiertas</div>

    <div class="kpis">
      <div class="kpi"><span>IND-01 · Tiempo de ciclo</span><b>${dd(k.media)}</b><small>meta ≤ ${p.meta} d · línea base ${num1(p.lineaBase)} d</small></div>
      <div class="kpi ${sem.cls}"><span>IND-02 · Dentro de ${p.meta} días</span><b>${pct(k.ce)}</b><small>${sem.txt} · ${k.dentro} de ${k.enviadas} · línea base ${num1(p.lineaBaseCumplimiento)} %</small></div>
      <div class="kpi"><span>IND-04 · Ejecutadas</span><b>${pct(k.TE)}</b><small>${k.E} ejecutadas · ${k.NE} no ejecutadas · ${k.PE} pendientes</small></div>
      <div class="kpi"><span>IND-05 · Valor ejecutado</span><b>${pct(k.PVE)}</b><small>USD ${money(k.VE)} de ${money(k.VE + k.VNE)}</small></div>
    </div>

    <div class="card"><h3>IND-03 · Carga de gestión por cargo <small>ingresadas = en proceso + finalizadas · ${ROL === 'gerente' ? 'Gerencia ve todos los cargos' : 'tu cargo por defecto'}</small></h3>
      <div class="cargos">${cargosVer.map(x => `<div class="cargo"><b>${esc(x.cargo)}</b>
        <div class="tres"><div><span>Ingresadas</span><b>${x.I}</b></div><div><span>En proceso</span><b>${x.P}</b></div><div><span>Finalizadas</span><b>${x.F}</b></div></div>
        <div class="sub">Tasa de finalización: ${pct(x.TF)}</div></div>`).join('')}</div></div>

    <div class="dos">
      <div class="card"><h3>IND-01 · Días promedio por etapa <small>${esc(periodo)}</small></h3>
        <div class="barras">${k.etapas.map(e => `<div class="b" title="${esc(e.nombre)}: ${dd(e.dias)} (${e.n} solicitudes)"><span>${e.nombre}</span><span><i style="width:${e.dias == null ? 0 : Math.max(3, e.dias / maxEt * 100)}%"></i></span><span>${dd(e.dias)}</span></div>`).join('')}</div>
        <div class="sub" style="margin-top:8px">La etapa más larga es donde se acumula la demora.</div></div>
      <div class="card"><h3>Solicitudes abiertas en alerta <small>en riesgo al día ${p.recordarDia} · vencida desde el día ${p.escalarDia}</small></h3>
        ${[...k.vencidas, ...k.riesgo].length ? `<div class="tabla-scroll"><table class="t"><tbody>${[...k.vencidas, ...k.riesgo].map(c => `<tr class="clic" data-act="ir" data-ir="cot/${esc(c.id)}"><td><b>${esc(c.id)}</b><div class="sub">${esc((cliente(c.cli) || {}).razon)} · ${esc(responsable(c))}</div></td><td>${pillDias(c)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="vacio">Ninguna solicitud en riesgo ni vencida.</div>'}</div>
    </div>

    <div class="dos">
      <div class="card"><h3>IND-01 y 02 · Por mes de ${st.anio} <small>tiempo de ciclo promedio contra la meta de ${p.meta} días</small></h3>
        <div class="mensual">${meses.map((x, i) => colMes(x, i, maxTC, [[x.k.media || 0, x.k.media > p.meta ? 'malo' : 'serie']], `${MESES_L[i]}: ${dd(x.k.media)} · ${pct(x.k.ce)} dentro de ${p.meta} días`)).join('')}<div class="meta-linea" style="bottom:calc(20px + (100% - 20px) * ${(p.meta / maxTC).toFixed(3)})"><span>meta ${p.meta} d</span></div></div>
        <div class="leyenda"><span><i class="serie"></i>Dentro de la meta</span><span><i class="malo"></i>Sobre la meta</span></div></div>
      <div class="card"><h3>IND-04 · Ejecutadas y no ejecutadas por mes <small>por mes de ingreso · las pendientes no cuentan</small></h3>
        <div class="mensual">${meses.map((x, i) => colMes(x, i, maxN, [[x.k.NE, 'gris'], [x.k.E, 'serie']], `${MESES_L[i]}: ${x.k.E} ejecutadas · ${x.k.NE} no ejecutadas · tasa ${pct(x.k.TE)}`)).join('')}</div>
        <div class="leyenda"><span><i class="serie"></i>Ejecutadas</span><span><i class="gris"></i>No ejecutadas</span></div></div>
    </div>
    <div class="card"><h3>IND-05 · Valor cotizado por mes (USD) <small>ejecutado contra no ejecutado</small></h3>
      <div class="mensual">${meses.map((x, i) => colMes(x, i, maxV, [[x.k.VNE, 'gris'], [x.k.VE, 'serie']], `${MESES_L[i]}: ejecutado USD ${money(x.k.VE)} · no ejecutado USD ${money(x.k.VNE)}`)).join('')}</div>
      <div class="leyenda"><span><i class="serie"></i>Valor ejecutado</span><span><i class="gris"></i>Valor no ejecutado</span></div>
      <div class="tabla-scroll" style="margin-top:12px"><table class="t"><thead><tr><th>Mes</th><th class="n">Ingresadas</th><th class="n">Enviadas</th><th class="n">Ciclo prom.</th><th class="n">≤ ${p.meta} d</th><th class="n">Ejec.</th><th class="n">No ejec.</th><th class="n">USD ejecutado</th><th class="n">USD no ejecutado</th></tr></thead>
        <tbody>${meses.map((x, i) => `<tr><td>${MESES_L[i]}</td><td class="n">${x.k.total}</td><td class="n">${x.k.enviadas}</td><td class="n">${dd(x.k.media)}</td><td class="n">${pct(x.k.ce)}</td><td class="n">${x.k.E}</td><td class="n">${x.k.NE}</td><td class="n">${money(x.k.VE)}</td><td class="n">${money(x.k.VNE)}</td></tr>`).join('')}</tbody></table></div>
    </div>` };
};
ACC.indFiltro = el => { const f = el.dataset.f; window.IND[f] = f === 'cargo' ? el.value : Number(el.value); render(); };

/* ---------- Exportar a Excel (.xlsx real, sin librerías) ---------- */
ACC.exportarIndicadores = () => {
  const st = window.IND, p = DB.catalogo.parametros;
  const cots = DB.cots.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i).filter(c => enPeriodo(c, st.mes, st.anio));
  const k = calcularIndicadores(cots);
  const periodo = st.mes === -1 ? `Año ${st.anio}` : `${MESES_L[st.mes]} ${st.anio}`;
  const r2 = v => (v == null ? '' : Math.round(v * 100) / 100);
  const resumen = [
    ['Indicadores de gestión · Rackers', ''], ['Periodo (mes de ingreso)', periodo], ['Solicitudes ingresadas', k.total], ['Propuestas enviadas', k.enviadas], [],
    ['Código', 'Indicador', 'Valor', 'Meta'],
    ['IND-01', 'Tiempo de ciclo promedio (días)', r2(k.media), `≤ ${p.meta}`],
    ['IND-02', `Cumplimiento del estándar de ${p.meta} días (%)`, r2(k.ce), `≥ ${p.metaCumplimiento}`],
    ['IND-04', 'Solicitudes ejecutadas (%)', r2(k.TE), 'subir frente al primer mes'],
    ['IND-05', 'Valor cotizado ejecutado (%)', r2(k.PVE), 'subir frente al primer mes'],
    [], ['IND-01 · Días promedio por etapa'], ['Etapa', 'Cargo', 'Días promedio', 'Solicitudes'],
    ...k.etapas.map(e => [e.nombre, e.cargo, r2(e.dias), e.n]),
    [], ['IND-03 · Carga por cargo'], ['Cargo', 'Ingresadas', 'En proceso', 'Finalizadas', 'Tasa de finalización %'],
    ...k.cargos.map(x => [x.cargo, x.I, x.P, x.F, r2(x.TF)]),
    [], ['IND-04 y IND-05'], ['Resultado', 'Cantidad', 'Valor USD'],
    ['Ejecutadas', k.E, r2(k.VE)], ['No ejecutadas', k.NE, r2(k.VNE)], ['Pendientes', k.PE, r2(k.VPE)]
  ];
  const f = ts => (ts ? new Date(ts).toLocaleString('es-EC') : '');
  const detalle = [['Código', 'Cliente', 'Asesor', 'Estado', 'Cargo actual', 'Ingreso', 'Envío', 'Tiempo de ciclo (d)', `Dentro de ${p.meta} d`, ...PROCESOS.map(e => `E${e.n} ${e.nombre} (d)`), 'Resultado', 'Fecha del resultado', 'Valor USD'],
    ...cots.map(c => { const t = tramosEtapas(c), r = resultadoDe(c); return [c.id, (cliente(c.cli) || {}).razon || '', c.asesor || '', estado(c), etapaActual(c)?.cargo || 'Finalizada', f(c.s.recibida), f(c.s.enviada), r2(tc(c)), c.s.enviada ? (tc(c) <= p.meta ? 'Sí' : 'No') : '', ...t.map(x => r2(x.dias)), r ? r.valor : '', r?.ts ? f(r.ts) : '', c.s.enviada ? r2(valorCot(c)) : '']; })];
  const etapas = [['Código', 'Etapa', 'Cargo responsable', 'Inicio', 'Fin', 'Días'], ...cots.flatMap(c => tramosEtapas(c).filter(t => t.ini).map(t => [c.id, `${t.n} · ${t.nombre}`, t.cargo, f(t.ini), f(t.fin), r2(t.dias)]))];
  const blob = xlsx([['Resumen', resumen], ['Solicitudes', detalle], ['Etapas', etapas]]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `indicadores-rackers-${st.anio}${st.mes === -1 ? '' : '-' + String(st.mes + 1).padStart(2, '0')}.xlsx`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Excel descargado', periodo);
};

function xlsx(hojas) {
  const xe = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const hoja = filas => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${
    filas.map((f, r) => `<row r="${r + 1}">${(f || []).map((v, ci) => v === '' || v == null ? '' : typeof v === 'number'
      ? `<c r="${col(ci)}${r + 1}"><v>${v}</v></c>` : `<c r="${col(ci)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const archivos = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map(([n], i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`],
    ...hojas.map(([, filas], i) => [`xl/worksheets/sheet${i + 1}.xml`, hoja(filas)])
  ];
  return new Blob([zipSinCompresion(archivos)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function zipSinCompresion(archivos) {
  const enc = new TextEncoder(), T = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const partes = [], central = []; let off = 0;
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const [nombre, texto] of archivos) {
    const n = enc.encode(nombre), d = enc.encode(texto), c = crc(d);
    const loc = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0)]);
    partes.push(loc, n, d);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), n);
    off += loc.length + n.length + d.length;
  }
  const tamC = central.reduce((s, x) => s + x.length, 0);
  const fin = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(archivos.length), ...u16(archivos.length), ...u32(tamC), ...u32(off), ...u16(0)]);
  return new Blob([...partes, ...central, fin]);
}
