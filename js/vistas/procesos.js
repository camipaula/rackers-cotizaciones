/* Etapas 3 a 6: lista de nivel, diseño y plano (con la lista final automática), respaldo del comité y propuesta. */
const idDe = el => el.closest('[data-cot]').dataset.cot;
const pv = v => (v == null ? '<span class="pend">pendiente</span>' : money(v));
const cv = v => (v == null ? '<span class="pend">pendiente</span>' : mm(v));

function tablaLineas(items, { precios = true, medida = true } = {}) {
  return `<div class="tabla-scroll"><table class="t"><thead><tr><th>Elemento</th>${medida ? '<th>Medida</th>' : ''}<th class="n">Cant.</th>${precios ? '<th class="n">V. unit.</th><th class="n">V. total</th>' : ''}</tr></thead><tbody>
    ${items.map(i => `<tr><td>${esc(i.el)}${i.nota ? `<div class="sub">${esc(i.nota)}</div>` : ''}</td>${medida ? `<td>${esc(i.medida || '—')}</td>` : ''}<td class="n">${cv(i.cant ?? i.por)}</td>${precios ? `<td class="n">${pv(i.pu)}</td><td class="n">${pv(i.total)}</td>` : ''}</tr>`).join('')}
  </tbody></table></div>`;
}
const avisoPendientes = n => (n ? `<div class="alerta al"><span>!</span><div><b>${n} dato(s) pendientes</b> (precio o cantidad que la empresa aún no ha pasado). «Pendiente» no es cero: complétalos en Catálogos. Los totales suman solo lo conocido.</div></div>` : '');

/* ---------- Etapa 3 · Lista de nivel ---------- */
VISTAS.tab_lista = c => {
  const cfg = configDe(c);
  if (!cfg) return bloqueado('La lista de nivel se arma con la configuración estándar elegida en el levantamiento.');
  const ln = listaNivel(c), dsp = despieceMarco(c);
  const puede = esMiAsesor(c) && c.s.realizada && !c.s.listaModulo;
  const desp = DB.catalogo.despiece.filter(x => x.config === cfg.codigo);
  return `
    <div class="card"><h3>Lista de nivel · ${esc(c.id)} <small>Etapa 3 · receta estándar de la configuración ${esc(cfg.codigo)} · precios del catálogo</small></h3>
      <div class="fila entre" style="margin-bottom:10px"><b>${esc(cfg.codigo)} · viga ${esc(cfg.viga)} ${mm(cfg.largo)} mm · fondo ${mm(cfg.fondo)} mm · ${mm(cfg.capacidad)} kg/nivel · perfil ${esc(cfg.perfil)}</b>
        ${c.s.listaModulo ? `<span class="pill ok">Terminada ${fecha(c.s.listaModulo)}</span>` : c.s.realizada ? '<span class="pill al">Por revisar</span>' : '<span class="pill">Vista previa: falta HOJA REALIZADA</span>'}</div>
      ${avisoPendientes(ln.pendientes)}
      <h4 class="sub-tit">Por nivel elevado <small>vigas, seguros y superficie de apoyo</small></h4>
      ${tablaLineas(ln.nivel)}
      <div class="fila entre" style="margin:8px 0 14px"><span>Precio por nivel</span><b class="total-grande">USD ${money(ln.precioNivel)}</b></div>
      <h4 class="sub-tit">Por marco <small>no se duplica: los módulos seguidos comparten marco</small></h4>
      ${tablaLineas(ln.marco)}
      <div class="fila entre" style="margin:8px 0 14px"><span>Precio por marco</span><b>USD ${money(ln.precioMarco)}</b></div>
      <h4 class="sub-tit">Por módulo</h4>
      ${tablaLineas(ln.modulo)}
      <div class="sub" style="margin-top:10px">Ingeniería define cuántos niveles, módulos y filas lleva el proyecto; con eso la lista final se calcula sola.</div>
    </div>
    ${dsp ? `<div class="card"><h3>Despiece del marco ${esc(dsp.marco.perfil)} ${mm(dsp.marco.alto)} × ${mm(dsp.marco.fondo)} <small>fabricación · referencia, no se suma a la compra</small></h3>
      <div class="chips">${dsp.filas.map(f => `<span class="chip">${esc(f.el)}: <b>${cv(f.cant)}</b></span>`).join('')}</div>
      <div class="sub" style="margin-top:6px">${esc(dsp.marco.fuente || '')}</div></div>` : ''}
    ${desp.length ? `<div class="card"><h3>Despiece de la viga ${esc(desp[0].ref)} <small>fabricación · por nivel</small></h3>
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Componente</th><th class="n">Por nivel</th><th>Corte mm</th><th>Material</th></tr></thead><tbody>
      ${desp.map(x => `<tr><td>${esc(x.componente)}</td><td class="n">${x.porNivel}</td><td>${esc(x.corte)}</td><td>${esc(x.material)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    ${puede ? `<div class="fila"><button class="btn grande" data-act="terminarListaModulo">Revisada · terminar lista de nivel</button><span class="sub">Ingeniería y diseño recibe el expediente como «Pendiente de plano». Después ya no puedes cambiar la información técnica.</span></div>` : ''}
    ${!c.s.realizada ? '<div class="sub">El asesor la revisa cuando pulsa «HOJA REALIZADA».</div>' : ''}`;
};
ACC.terminarListaModulo = el => {
  const c = cot(idDe(el));
  c.s.listaModulo = Date.now();
  if (!c.ing) c.ing = { filas: 1 };
  registrar(c, `Lista de nivel revisada y terminada · USD ${money(listaNivel(c).precioNivel)} por nivel`);
  notificar('diseno', `${c.id} · pendiente de plano`, `${cliente(c.cli).razon} · configuración ${c.hoja.config}. El levantamiento y la lista de nivel están en el expediente.`, c.id);
  guardar(); render();
  toast('Lista de nivel terminada', 'Ingeniería y diseño recibió el expediente como «Pendiente de plano».');
};

/* ---------- Etapa 4 · Diseño y plano (Ingeniería) ---------- */
VISTAS.tab_plano = c => {
  if (!(c.s.realizada && c.s.listaModulo)) return bloqueado('Ingeniería recibe el expediente cuando el asesor termina el levantamiento y la lista de nivel.');
  const h = c.hoja, cfg = configDe(c), mc = usaMontacargas(h) ? montacargasDe(h) : null;
  if (!cfg) return bloqueado('Falta la configuración estándar del levantamiento.');
  c.ing = c.ing || { filas: 1 };
  const g = c.ing, q = cantidadesProyecto(c), puede = ROL === 'diseno' && !c.s.plano;
  const d = dimsCarga(h), nmax = nivelesMaximos(h, cfg);
  const alt = alturasNiveles(h, cfg, q.E), f = famDe(cfg);
  const alturaLibre = numo(h.alturaLibre);
  const alturasReceta = DB.catalogo.marcos.filter(m => m.perfil === cfg.perfil && Number(m.fondo) === Number(cfg.fondo)).map(m => m.alto);
  const altoMarco = Number(g.alturaMarco) || 0;
  const avisos = [];
  if (alt && altoMarco && altoMarco < alt.altoReq) avisos.push(`El marco de ${mm(altoMarco)} mm es más bajo que lo que piden ${q.E} niveles (${mm(alt.altoReq)} mm).`);
  if (alturaLibre && altoMarco && altoMarco > alturaLibre * 1000 - hol('techo', f)) avisos.push(`El marco supera la altura libre menos la holgura de techo (${mm(alturaLibre * 1000 - hol('techo', f))} mm).`);
  if (alt && mc?.elevacion && alt.vigaAlta + hol('elev_extra', f) > mc.elevacion) avisos.push(`La viga más alta (${mm(alt.vigaAlta)} mm) más la holgura queda sobre la elevación del montacargas (${mm(mc.elevacion)} mm).`);
  if (altoMarco && !alturasReceta.includes(altoMarco)) avisos.push(`No hay receta de marco ${cfg.perfil} de ${mm(altoMarco)} × ${mm(cfg.fondo)} mm: el marco queda pendiente.`);
  const lf = listaFinal(c);
  const accProy = accesoriosElegidos(c).filter(a => a.regla === 'proyecto');
  const item = (txt, det) => `<div class="det-fila"><b>${txt}</b><span>${det}</span></div>`;
  const listo = c.plano?.archivo && q.modulos > 0 && q.E > 0 && q.filas > 0 && altoMarco > 0;
  const fila = i => `<tr><td>${esc(i.el)}${i.ajustado ? ' <span class="ajustado">ajustado</span>' : ''}</td><td class="sub">${esc(i.formula)}</td>
    <td class="n">${puede && i.cant != null ? `<input class="cant" type="number" min="0" id="lf-${i.key}" data-k="ajustes.${i.key}" data-rr value="${i.cant}" aria-label="Cantidad de ${esc(i.el)}">` : cv(i.cant)}</td></tr>`;
  const contador = (k, label, min) => `<div class="campo"><span>${label} <em>*</em></span>
    <div class="fila" style="flex-wrap:nowrap"><button class="btn sec" data-act="ingMenos" data-c="${k}" data-min="${min}" aria-label="Restar">−</button>
      <input id="ing-${k}" type="number" min="${min}" data-k="ing.${k}" data-rr value="${esc(g[k] ?? '')}" style="width:64px;min-width:0;text-align:center;border:1px solid var(--border);border-radius:8px;padding:8px">
      <button class="btn sec" data-act="ingMas" data-c="${k}" aria-label="Sumar">+</button></div></div>`;
  return `
    <div class="dos">
      <div class="card"><h3>Lo que levantó el asesor <small>sin pedir datos por mensaje</small></h3>
        <div class="det-lista">
          ${item('Carga', `${esc(h.manipulacion === 'Pallet' ? h.palletTipo : h.cajaTipo)} · ${mm(d.B)} × ${mm(d.C)} × ${mm(d.A)} mm con carga`)}
          ${item('Peso por nivel', `${mm(h.peso)} kg · ${esc(clasificar(h.peso))}`)}
          ${item('Configuración', `${esc(cfg.codigo)} · viga ${esc(cfg.viga)} ${mm(cfg.largo)} · fondo ${mm(cfg.fondo)} · perfil ${esc(cfg.perfil)}`)}
          ${item('Nivel al piso', esc(h.nivelPiso) + (h.nivelesCliente ? ` · el cliente pide ${esc(h.nivelesCliente)} niveles` : ''))}
          ${item('Espacio', `altura libre ${esc(h.alturaLibre)} m · ${esc(h.piso)}${h.columnas === 'Sí' ? ' · columnas' : ''}${h.cerchas === 'Sí' ? ' · cerchas' : ''}${h.placas === 'Sí' ? ' · placas de nivelación' : ''}`)}
          ${mc ? item('Montacargas', `${esc(mc.modelo)} · eleva ${mm(mc.elevacion)} mm · pasillo ${mm(mc.pasillo)} mm`) : ''}
          ${item('Accesorios', accesoriosElegidos(c).map(a => esc(a.nombre)).join(', ') || 'ninguno')}
          ${item('Colores', `perfil ${esc(h.colorPerfil)} · viga ${esc(h.colorViga)}`)}
          ${ambienteEspecial(c) ? item(`Ambiente ${esc(c.form.ambiente.toLowerCase())}`, 'va el paso extra del fosfato') : ''}
          ${item('Hoja completa', `<a href="#/cot/${esc(c.id)}/hoja">ver levantamiento</a> · <a href="#/cot/${esc(c.id)}/lista">ver lista de nivel</a>`)}
        </div>
        ${[...(c.layout || []), ...(c.anexos || [])].length ? `<div class="adjuntos" style="margin-top:12px">${[...(c.layout || []), ...(c.anexos || [])].map(a => miniArchivo(a)).join('')}</div>` : ''}
      </div>
      <fieldset ${puede ? '' : 'disabled'} class="card"><h3>Configuración definitiva <small>Ingeniería y diseño</small></h3>
        <div style="display:grid;gap:12px">
          <div class="grid2">${contador('niveles', 'Niveles elevados por módulo', 1)}
            <label class="campo"><span>Altura del marco (mm) <em>*</em></span><input id="ing-alturaMarco" type="number" min="0" list="alturas-${esc(c.id)}" data-k="ing.alturaMarco" data-rr value="${esc(g.alturaMarco ?? '')}" placeholder="ej. ${mm(cfg.alto)}">
              <datalist id="alturas-${esc(c.id)}">${alturasReceta.map(a => `<option value="${a}">`).join('')}</datalist></label></div>
          <div class="grid2">${contador('modulos', 'Cantidad de módulos', 1)}${contador('filas', 'Filas independientes', 1)}</div>
          <div class="det"><span>Niveles posibles</span><b>${nmax ? `hasta ${nmax.max}${nmax.limite ? ' · limita la ' + nmax.limite : ''}` : '—'}</b>
            <span>Altura mínima del marco</span><b>${alt ? mm(alt.altoReq) + ' mm' : '—'}</b>
            <span>Marcos totales</span><b>${q.marcos} <span class="sub">(módulos + filas)</span></b>
            <span>Niveles totales</span><b>${q.nivTot} <span class="sub">(módulos × niveles)</span></b>
            <span>Carga por módulo</span><b>${q.E ? mm(Number(h.peso) * q.E) + ' kg' : '—'}</b></div>
          ${avisos.map(a => `<div class="alerta al"><span>!</span><div>${esc(a)}</div></div>`).join('')}
          ${accProy.length ? `<div class="grid2">${accProy.map(a => `<label class="campo"><span>${esc(a.nombre)} · cantidad</span><input id="ing-acc-${a.id}" type="number" min="0" data-k="ing.acc.${a.id}" data-rr value="${esc((g.acc || {})[a.id] ?? '')}"></label>`).join('')}</div>` : ''}
          <div class="adjuntos">${c.plano?.archivo ? miniArchivo(c.plano.archivo, puede ? 'quitarPlano' : '') : ''}
            ${puede && !c.plano?.archivo ? `<label class="subir">＋ Plano en PDF<input type="file" accept=".pdf,image/*" data-subir="subirPlano"></label>` : ''}</div>
        </div>
      </fieldset>
    </div>
    <div class="card"><h3>Materiales del proyecto <small>se calculan solos · Ingeniería confirma las cantidades definitivas</small></h3>
      ${q.modulos && q.E ? `<div class="tabla-scroll"><table class="t"><thead><tr><th>Elemento</th><th>Cálculo</th><th class="n">Cantidad</th></tr></thead>
        <tbody>${lf.items.map(fila).join('')}${lf.acc.map(fila).join('')}</tbody></table></div>`
        : '<div class="vacio">Escribe niveles y módulos para calcular los materiales.</div>'}
      <div style="margin-top:12px">${c.s.plano
        ? `<div class="alerta ok"><span>✓</span><div>Cantidades confirmadas y plano adjuntado el ${fechaHora(c.s.plano)}. La lista final quedó lista y el comité recibió el expediente.</div></div>`
        : `<div class="fila"><button class="btn grande" data-act="adjuntarPlano" ${puede && listo ? '' : 'disabled'}>Confirmar cantidades y enviar al comité</button>
           <span class="sub">${listo ? 'La lista final se guarda en el expediente.' : 'Falta: niveles, altura del marco, módulos, filas y el plano.'}</span></div>`}</div>
    </div>`;
};
ACC.subirPlano = async el => {
  const c = cot(idDe(el)), f = el.files[0]; if (!f) return;
  c.plano = c.plano || {};
  c.plano.archivo = await Archivos.guardar(f);
  registrar(c, `Plano cargado: ${f.name}`);
  guardar(); render();
};
ACC.quitarPlano = el => { const c = cot(idDe(el)); c.plano.archivo = null; guardar(); render(); };
ACC.ingMas = el => { const c = cot(idDe(el)); c.ing = c.ing || {}; c.ing[el.dataset.c] = (Number(c.ing[el.dataset.c]) || 0) + 1; guardar(); render(); };
ACC.ingMenos = el => { const c = cot(idDe(el)); c.ing = c.ing || {}; c.ing[el.dataset.c] = Math.max(Number(el.dataset.min) || 0, (Number(c.ing[el.dataset.c]) || 0) - 1); guardar(); render(); };
ACC.adjuntarPlano = el => {
  const c = cot(idDe(el)), q = cantidadesProyecto(c);
  c.s.plano = Date.now(); c.s.listaFinal = c.s.plano;
  c.plano = { ...(c.plano || {}), modulos: q.modulos };
  registrar(c, `Configuración definitiva: ${q.modulos} módulos ${c.hoja.config} de ${q.E} niveles · ${q.filas} fila(s) · ${q.marcos} marcos · marco de ${mm(c.ing.alturaMarco)} mm. Lista final calculada y enviada al comité`);
  notificar('jefe', `${c.id} · establecer tiempos y respaldar`, `${cliente(c.cli).razon} · ${q.modulos} módulos ${c.hoja.config} de ${q.E} niveles · plano adjunto`, c.id, ['teams', 'correo']);
  guardar(); render();
  toast('Enviado al comité', 'La lista final quedó en el expediente y el jefe de planta recibió la solicitud.');
};

/* ---------- Etapa 5 · Tiempos y respaldo del comité ---------- */
VISTAS.tab_respaldo = c => {
  if (!c.s.plano) return bloqueado('El respaldo empieza cuando Ingeniería confirma las cantidades y adjunta el plano.');
  const r = c.respaldo || (c.respaldo = {});
  const q = cantidadesProyecto(c), lf = listaFinal(c);
  const puedeJefe = ROL === 'jefe' && !c.s.jefe;
  const puedeGer = ROL === 'gerente' && c.s.jefe && !c.s.gerente;
  const edit = puedeJefe || puedeGer;
  const sug = instalacionSugerida(c);
  const completo = r.entrega && r.instalacion && r.instalacionPrecio !== '' && r.instalacionPrecio != null;
  const est = (ts, quien) => ts ? `<span class="pill ok">Aprobó ${esc(quien)} · ${fechaHora(ts)}</span>` : '<span class="pill al">pendiente</span>';
  return `
    <div class="alerta in"><span>i</span><div>El comité recibe el diseño y las cantidades ya definidos por Ingeniería: <b>registra los tiempos, el precio de instalación y respalda</b>. Si ves una inconsistencia en las cantidades, pide la revisión a Ingeniería.</div></div>
    <div class="dos">
      <div class="card"><h3>Proyecto ${esc(c.id)}</h3>
        <div class="adjuntos">${c.plano?.archivo ? miniArchivo(c.plano.archivo) : ''}</div>
        <div class="det" style="margin-top:12px"><span>Configuración</span><b>${esc(c.hoja.config)} · ${q.modulos} módulos de ${q.E} niveles</b>
          <span>Filas · marcos</span><b>${q.filas} fila(s) · ${q.marcos} marcos de ${mm(c.ing?.alturaMarco)} mm</b>
          <span>Materiales</span><b>USD ${money(lf.total)}${lf.pendientes ? ` <span class="pend">${lf.pendientes} pendiente(s)</span>` : ''}</b>
          <span>Ingeniería</span><span>${fechaHora(c.s.plano)}</span></div>
        <div style="margin-top:10px"><a href="#/cot/${esc(c.id)}/final">Ver la lista final de materiales</a></div>
      </div>
      <fieldset ${edit ? '' : 'disabled'} class="card"><h3>Tiempos e instalación</h3>
        <div style="display:grid;gap:12px">
          ${['entrega', 'instalacion'].map(k => `<div class="campo"><span>Tiempo de ${k === 'entrega' ? 'entrega' : 'instalación'} (días) <em>*</em></span>
            <div class="seg">${OPCIONES.dias.map(d => `<label><input type="radio" name="r-${k}" value="${d}" data-k="respaldo.${k}" data-rr ${Number(r[k]) === d ? 'checked' : ''}>${d}</label>`).join('')}</div></div>`).join('')}
          <label class="campo"><span>Precio del servicio de instalación (USD) <em>*</em></span><input id="r-inst" type="number" min="0" step="0.01" data-k="respaldo.instalacionPrecio" data-rr value="${esc(r.instalacionPrecio ?? '')}" placeholder="sugerido ${money(sug)}">
            <span class="sub" style="text-transform:none;letter-spacing:0;font-weight:500">Sugerido: ${q.modulos} módulos × USD ${money(sug / (q.modulos || 1))}</span></label>
          <div class="det"><span>Jefe de planta</span>${est(c.s.jefe, r.jefe)}<span>Gerente</span>${est(c.s.gerente, r.gerente)}</div>
          ${puedeJefe ? `<button class="btn teams grande" data-act="aprobarJefe" ${completo ? '' : 'disabled'}>Aprobar como jefe de planta</button>` : ''}
          ${puedeGer ? `<button class="btn teams grande" data-act="aprobarGerente" ${completo ? '' : 'disabled'}>Aprobar como gerente</button>` : ''}
          ${edit ? `<details><summary class="sub" style="cursor:pointer">Hay una inconsistencia en las cantidades</summary>
            <label class="campo" style="margin-top:8px"><span>Qué hay que revisar</span><textarea id="r-motivo" data-k="respaldo.motivoRevision">${esc(r.motivoRevision || "")}</textarea></label>
            <button class="btn sec" data-act="pedirRevision" style="margin-top:8px">Pedir revisión a Ingeniería</button></details>` : ''}
          ${!edit && !c.s.gerente ? `<span class="sub">Espera la aprobación de ${c.s.jefe ? 'gerencia' : 'el jefe de planta'}.</span>` : ''}
          ${c.s.gerente ? `<div class="alerta ok"><span>✓</span><div><b>Proyecto respaldado.</b> Entrega ${r.entrega} días · instalación ${r.instalacion} días · USD ${money(r.instalacionPrecio)}. Se abrió la propuesta.</div></div>` : ''}
        </div>
      </fieldset>
    </div>`;
};
ACC.aprobarJefe = el => {
  const c = cot(idDe(el));
  c.s.jefe = Date.now(); c.respaldo.jefe = usuario().nombre;
  registrar(c, `Aprobó como jefe de planta · entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d · USD ${money(c.respaldo.instalacionPrecio)}`);
  notificar('gerente', `${c.id} · aprobar como gerente`, `${cliente(c.cli).razon} · entrega ${c.respaldo.entrega} d e instalación ${c.respaldo.instalacion} d`, c.id, ['teams', 'correo']);
  guardar(); render(); toast('Aprobado como jefe de planta', 'Gerencia recibió la solicitud.');
};
ACC.aprobarGerente = el => {
  const c = cot(idDe(el));
  c.s.gerente = Date.now(); c.respaldo.gerente = usuario().nombre;
  if (!c.propuesta.servicios) c.propuesta.servicios = serviciosSugeridos(c);
  registrar(c, `Aprobó como gerente: proyecto respaldado · entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d`);
  notificar('diseno', `${c.id} respaldado`, `${cliente(c.cli).razon} · ya se puede enviar la propuesta`, c.id);
  notificar('asesor', `${c.id} respaldado por el comité`, `Entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d`, c.id, ['correo']);
  guardar(); render(); toast('Proyecto respaldado', 'Se abrió la propuesta.');
};
ACC.pedirRevision = el => {
  const c = cot(idDe(el)), motivo = String(c.respaldo.motivoRevision || "").trim();
  if (!motivo) return toast('Escribe qué hay que revisar', '', 'al');
  c.s.plano = null; c.s.listaFinal = null; c.s.jefe = null; c.respaldo.jefe = null;
  registrar(c, `Pidió revisión a Ingeniería: ${motivo}`);
  notificar('diseno', `${c.id} · revisión pedida por el comité`, motivo, c.id, ['teams', 'correo']);
  c.respaldo.motivoRevision = "";
  guardar(); ir(`cot/${c.id}/resumen`);
  toast('Revisión pedida', 'El expediente volvió a Ingeniería y diseño.');
};

/* ---------- Lista final (ya no es etapa: se calcula al cerrar la etapa 4) ---------- */
VISTAS.tab_final = c => {
  if (!c.s.plano) return bloqueado('La lista final se calcula sola cuando Ingeniería confirma niveles, módulos y filas.');
  const lf = listaFinal(c);
  const fila = i => `<tr><td>${esc(i.el)}${i.ajustado ? ' <span class="ajustado">ajustado</span>' : ''}${i.medida ? `<div class="sub">${esc(i.medida)}</div>` : ''}</td><td class="sub">${esc(i.formula)}</td>
    <td class="n">${cv(i.cant)}</td><td class="n">${pv(i.pu)}</td><td class="n">${pv(i.total)}</td></tr>`;
  return `
    <div class="card"><h3>Lista final de materiales · ${esc(c.id)} <small>calculada al cerrar Diseño · solo consulta</small></h3>
      <div class="sub" style="margin-bottom:10px">${lf.modulos} módulos ${esc(c.hoja.config)} de ${lf.E} niveles · ${lf.filas} fila(s) · ${lf.marcos} marcos · ${lf.nivTot} niveles totales</div>
      ${avisoPendientes(lf.pendientes)}
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Elemento</th><th>Cálculo</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead>
        <tbody>${lf.items.map(fila).join('')}${lf.acc.map(fila).join('')}</tbody></table></div>
      <div class="fila entre" style="margin-top:12px"><span>Total materiales${lf.pendientes ? ' (sin los pendientes)' : ''}</span><b class="total-grande">USD ${money(lf.total)}</b></div>
    </div>`;
};

/* ---------- Etapa 6 · Propuesta técnica comercial ---------- */
VISTAS.tab_propuesta = c => {
  if (!c.s.gerente) return bloqueado('La propuesta se abre cuando el comité respalda el proyecto.');
  const cl = cliente(c.cli), lf = listaFinal(c), t = totalesPropuesta(c), p = DB.catalogo.parametros;
  const vers = c.propuesta.versiones || [];
  const editando = !c.s.enviada || c.propuesta.editando;
  const puede = ROL === 'diseno' && editando;
  const vSig = vers.length + 1;
  const bloqueoPend = t.pendientes && p.modo === 'Operativo';
  const res = resultadoDe(c);
  const puedeRes = c.s.enviada && (ROL === 'asesor' || ROL === 'gerente' || ROL === 'diseno');
  return `
    <div class="card"><h3>Propuesta técnica comercial · ${esc(c.id)}-V${editando ? vSig : vers.length} <small>${editando ? 'borrador' : 'enviada'} · todo se carga solo del expediente</small></h3>
      <div class="sub" style="margin-bottom:12px">${esc(cl.razon)} · RUC/CI ${esc(cl.ruc)} · ${esc(cl.contacto)} · ${lf.modulos} módulos ${esc(c.hoja.config)} de ${lf.E} niveles</div>
      ${avisoPendientes(t.pendientes)}
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead><tbody>
        ${[...lf.items, ...lf.acc].map(i => `<tr><td>${esc(i.el)}${i.medida && i.medida !== '—' ? ' · ' + esc(i.medida) : ''}</td><td class="n">${cv(i.cant)}</td><td class="n">${pv(i.pu)}</td><td class="n">${pv(i.total)}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
    <div class="dos">
      <fieldset ${puede ? '' : 'disabled'} class="card"><h3>Servicios <small>la instalación la fijó el comité</small></h3>
        <div style="display:grid;gap:8px">
          <div class="fila entre"><span>Instalación · del comité</span><b>USD ${money(c.respaldo.instalacionPrecio)}</b></div>
        ${(c.propuesta.servicios || []).map((s, i) => `<div class="fila" style="flex-wrap:nowrap">
          <input id="sv-n${i}" data-k="propuesta.servicios.${i}.nombre" value="${esc(s.nombre)}" aria-label="Servicio" style="flex:1;border:1px solid var(--border);border-radius:8px;padding:7px 9px;min-width:0">
          <input id="sv-v${i}" type="number" min="0" step="0.01" data-k="propuesta.servicios.${i}.valor" data-rr value="${esc(s.valor)}" aria-label="Valor" style="width:110px;text-align:right;border:1px solid var(--border);border-radius:8px;padding:7px 9px">
          ${puede ? `<button class="btn sec mini" data-act="quitarServicio" data-i="${i}" aria-label="Quitar servicio">×</button>` : ''}</div>`).join('')}
        ${puede ? '<button class="btn sec mini" data-act="agregarServicio" style="justify-self:start">＋ Agregar servicio adicional</button>' : ''}
        </div>
        <div class="det" style="margin-top:14px"><span>Entrega</span><b>${c.respaldo.entrega} días · del comité</b><span>Instalación</span><b>${c.respaldo.instalacion} días · del comité</b>
          <span>Pago</span><span>${esc(p.textoPago)}</span><span>Garantía</span><span>${esc(p.textoGarantia)}</span></div>
      </fieldset>
      <div class="card" style="display:grid;gap:10px;align-content:start">
        <div class="det"><span>Productos</span><b>${money(t.productos)}</b><span>Servicios</span><b>${money(t.servicios)}</b>
          <span>IVA ${t.ivaPct} %</span><b>${money(t.iva)}</b><span>Total USD</span><b class="total-grande">${money(t.total)}</b></div>
        ${editando ? `
          ${bloqueoPend ? '<div class="alerta er"><span>🔒</span><div>Hay precios o cantidades pendientes: en modo operativo no se puede emitir la propuesta.</div></div>' : ''}
          ${ROL === 'diseno' ? `<button class="btn grande" data-act="enviarPropuesta" ${bloqueoPend ? 'disabled' : ''}>Enviar al cliente · V${vSig}</button>` : '<span class="sub">Ingeniería y diseño envía la propuesta. Tú puedes consultar los PDF enviados.</span>'}
          <button class="btn sec" data-act="verPDF">Vista previa del PDF</button>`
        : `<div class="alerta ok"><span>✓</span><div>V${vers.length} enviada el ${fechaHora(vers[vers.length - 1].ts)} a ${esc(cl.correo)}, con copia al asesor.</div></div>
           ${ROL === 'diseno' ? `<button class="btn sec" data-act="nuevaVersion">Crear V${vSig} con el mismo código</button>` : ''}`}
        ${vers.length ? `<div><b style="font-size:12.5px">Versiones enviadas</b>${vers.slice().reverse().map(v => `<div class="fila entre" style="padding:6px 0;border-bottom:1px solid var(--border)">
          <span>${esc(c.id)}-V${v.v}.pdf · ${fecha(v.ts)}</span><span class="fila"><b>USD ${money(v.total)}</b><button class="btn sec mini" data-act="verPDF" data-v="${v.v}">PDF</button></span></div>`).join('')}</div>` : ''}
      </div>
    </div>
    ${c.s.enviada ? `<div class="card"><h3>Resultado de la propuesta <small>alimenta los indicadores IND-04 e IND-05</small></h3>
      <div class="fila"><span class="pill ${res.valor === 'Ejecutada' ? 'ok' : res.valor === 'No ejecutada' ? 'er' : 'al'}">${esc(res.valor)}${res.auto ? ` · automático a los ${DB.catalogo.parametros.diasNoEjecutada} días sin respuesta` : ''}${res.ts ? ' · ' + fecha(res.ts) : ''}</span>
        ${puedeRes ? `<button class="btn ok mini" data-act="resultado" data-v="Ejecutada">Aprobada · pasa a fabricación</button>
          <button class="btn sec mini" data-act="resultado" data-v="No ejecutada">No ejecutada</button>
          ${c.resultado?.valor ? '<button class="btn sec mini" data-act="resultado" data-v="">Volver a pendiente</button>' : ''}` : ''}</div></div>` : ''}`;
};
ACC.agregarServicio = el => { const c = cot(idDe(el)); (c.propuesta.servicios = c.propuesta.servicios || []).push({ nombre: 'Servicio', valor: 0 }); guardar(); render(); };
ACC.quitarServicio = el => { const c = cot(idDe(el)); c.propuesta.servicios.splice(Number(el.dataset.i), 1); guardar(); render(); };
ACC.nuevaVersion = el => { const c = cot(idDe(el)); c.propuesta.editando = true; registrar(c, `Se abrió la V${c.propuesta.versiones.length + 1} de la propuesta`); guardar(); render(); };
ACC.enviarPropuesta = el => {
  const c = cot(idDe(el)), t = totalesPropuesta(c);
  if (t.pendientes && DB.catalogo.parametros.modo === 'Operativo') return toast('Hay datos pendientes', 'Completa precios y cantidades en Catálogos.', 'er');
  const snap = fotoPropuesta(c);
  c.propuesta.versiones.push(snap);
  c.propuesta.editando = false;
  const primera = !c.s.enviada;
  if (primera) c.s.enviada = snap.ts;
  const elab = (snap.ts - (c.s.enProceso || c.s.recibida)) / DIA_MS, totalD = (snap.ts - c.s.recibida) / DIA_MS, cumple = totalD <= DB.catalogo.parametros.meta;
  registrar(c, `Propuesta ${c.id}-V${snap.v} enviada al cliente · USD ${money(snap.total)}`);
  notificar(['asesor', 'gerente'], `${c.id}-V${snap.v} enviada · ${cliente(c.cli).razon}`,
    `${fechaHora(snap.ts)} · elaboración ${num1(elab)} d · total desde la recepción ${num1(totalD)} d · ${cumple ? 'cumple' : 'NO cumple'} el estándar de ${DB.catalogo.parametros.meta} días · USD ${money(snap.total)}`, c.id, ['correo']);
  guardar(); render();
  toast(`Propuesta V${snap.v} enviada`, `Total USD ${money(snap.total)} · copia al asesor`);
};
ACC.resultado = el => {
  const c = cot(idDe(el)), v = el.dataset.v;
  c.resultado = v ? { valor: v, ts: Date.now(), quien: usuario().nombre } : null;
  registrar(c, v ? `Resultado de la propuesta: ${v}` : 'Resultado de la propuesta vuelto a «Pendiente»');
  guardar(); render();
};
ACC.verPDF = el => {
  const c = cot(idDe(el));
  const snap = el.dataset.v ? c.propuesta.versiones.find(v => v.v === Number(el.dataset.v)) : fotoPropuesta(c, true);
  imprimirPropuesta(c, snap);
};

function fotoPropuesta(c, borrador = false) {
  const lf = listaFinal(c), t = totalesPropuesta(c);
  return {
    v: (c.propuesta.versiones || []).length + 1, ts: Date.now(), borrador,
    items: [...lf.items, ...lf.acc].map(i => ({ el: i.el + (i.medida && i.medida !== '—' ? ' · ' + i.medida : ''), cant: i.cant, pu: i.pu, total: i.total })),
    servicios: [{ nombre: 'Instalación', valor: Number(c.respaldo.instalacionPrecio) || 0 }, ...(c.propuesta.servicios || []).map(s => ({ ...s }))],
    productos: t.productos, serv: t.servicios, iva: t.iva, ivaPct: t.ivaPct, total: t.total, pendientes: t.pendientes,
    entrega: c.respaldo.entrega, instalacion: c.respaldo.instalacion, config: c.hoja.config, modulos: lf.modulos, niveles: lf.E, filas: lf.filas
  };
}

function imprimirPropuesta(c, s) {
  if (!s) return toast('Versión no disponible', '', 'er');
  const w = window.open('', '_blank');
  if (!w) return toast('Ventana bloqueada', 'Permite ventanas emergentes para ver el PDF.', 'er');
  w.document.write(htmlPropuesta(c, s));
  w.document.close();
}

function htmlPropuesta(c, s) {
  const cl = cliente(c.cli), p = DB.catalogo.parametros;
  const val = v => (v == null ? 'pendiente' : money(v));
  return (`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.id)}-V${s.v}</title><style>
    body{font-family:'Segoe UI',Arial,sans-serif;color:#1B1D21;margin:0;padding:36px 44px;font-size:12.5px}
    .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #9B1C24;padding-bottom:14px}
    .marca{font-weight:800;letter-spacing:.16em;font-size:20px;color:#9B1C24}.marca small{display:block;letter-spacing:0;font-weight:500;color:#5E626A;font-size:11px}
    h1{font-size:18px;margin:22px 0 4px}.sub{color:#5E626A}
    table{width:100%;border-collapse:collapse;margin-top:14px}th{text-align:left;font-size:11px;color:#5E626A;border-bottom:1px solid #ccc;padding:6px}
    td{padding:6px;border-bottom:1px solid #eee}.n{text-align:right;white-space:nowrap}
    .tot td{border:0;padding:3px 6px}.tot .g td{font-size:15px;font-weight:800;border-top:2px solid #1B1D21;padding-top:8px}
    .cond{margin-top:22px;display:grid;gap:6px}.marca-agua{color:#B3262E;font-weight:700}
    @media print{body{padding:0}.no{display:none}} @page{margin:18mm}
  </style></head><body>
  <div class="top"><div class="marca">RACKERS<small>Rackers Cía. Ltda. · Racks estándar</small></div>
    <div style="text-align:right"><b>${esc(c.id)}-V${s.v}</b><br><span class="sub">${fecha(s.ts)} ${new Date(s.ts).getFullYear()}</span>${s.borrador ? '<br><span class="marca-agua">BORRADOR</span>' : ''}${s.pendientes ? '<br><span class="marca-agua">CON VALORES PENDIENTES</span>' : ''}</div></div>
  <h1>Propuesta técnica comercial</h1>
  <div class="sub">Cliente: <b style="color:#1B1D21">${esc(cl.razon)}</b> · RUC/CI ${esc(cl.ruc)} · Atención: ${esc(cl.contacto)}, ${esc(cl.cargo)} · ${esc(cl.ciudad)}</div>
  <p>Sistema de racks estándar ${esc(s.config || s.modulo || '')}: ${s.modulos} módulos${s.niveles ? ` de ${s.niveles} niveles` : ''}${s.filas ? ` en ${s.filas} fila(s)` : ''}, según el plano de distribución adjunto.</p>
  <table><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead><tbody>
    ${(s.items || []).map(i => `<tr><td>${esc(i.el)}</td><td class="n">${i.cant == null ? 'pendiente' : mm(i.cant)}</td><td class="n">${val(i.pu)}</td><td class="n">${val(i.total)}</td></tr>`).join('')}
    ${(s.servicios || []).map(x => `<tr><td>${esc(x.nombre)}</td><td class="n">1</td><td class="n">${money(x.valor)}</td><td class="n">${money(x.valor)}</td></tr>`).join('')}
  </tbody></table>
  <table class="tot" style="width:300px;margin-left:auto"><tr><td>Productos</td><td class="n">${money(s.productos)}</td></tr><tr><td>Servicios</td><td class="n">${money(s.serv)}</td></tr>
    <tr><td>IVA ${s.ivaPct} %</td><td class="n">${money(s.iva)}</td></tr><tr class="g"><td>Total USD</td><td class="n">${money(s.total)}</td></tr></table>
  <div class="cond"><div><b>Tiempo de entrega:</b> ${s.entrega} días · <b>Instalación:</b> ${s.instalacion} días</div><div>${esc(p.textoPago)}</div><div>${esc(p.textoGarantia)}</div></div>
  <p class="no" style="margin-top:30px"><button onclick="print()">Imprimir / Guardar como PDF</button></p>
  </body></html>`);
}
