/* Procesos 3 a 7: lista del módulo, plano, respaldo del comité, lista final y propuesta. */
const idDe = el => el.closest('[data-cot]').dataset.cot;

function tablaItems(items, conMedida = true) {
  return `<div class="tabla-scroll"><table class="t"><thead><tr><th>Elemento</th>${conMedida ? '<th>Medida</th>' : ''}<th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead><tbody>
    ${items.map(i => `<tr><td>${esc(i.el)}${i.nota ? `<div class="sub">${esc(i.nota)}</div>` : ''}</td>${conMedida ? `<td>${esc(i.medida)}</td>` : ''}<td class="n">${mm(i.cant)}</td><td class="n">${money(i.pu)}</td><td class="n">${money(i.total)}</td></tr>`).join('')}
  </tbody></table></div>`;
}

/* ---------- Proceso 3 · Lista de un módulo ---------- */
VISTAS.tab_lista = c => {
  const m = moduloDe(c);
  if (!m) return bloqueado('La lista del módulo se arma con el módulo estándar elegido en la hoja de requisitos.');
  const lm = listaModulo(c);
  const puede = esMiAsesor(c) && c.s.realizada && !c.s.listaModulo;
  return `
    <div class="card"><h3>Lista de un módulo · ${esc(c.id)} <small>Proceso 3 · en paralelo con el levantamiento · con los precios del catálogo</small></h3>
      <div class="fila entre" style="margin-bottom:10px"><b>${esc(m.codigo)} · ${mm(m.largo)} × ${mm(m.alto)} × ${mm(m.fondo)} · ${lm.niveles} niveles · ${mm(m.capacidad)} kg/nivel</b>
        ${c.s.listaModulo ? `<span class="pill ok">Revisada y terminada ${fecha(c.s.listaModulo)}</span>` : c.s.realizada ? '<span class="pill al">Por revisar</span>' : '<span class="pill">Vista previa: falta HOJA REALIZADA</span>'}</div>
      ${tablaItems(lm.items)}
      <div class="fila entre" style="margin-top:12px"><span>Total de un módulo</span><b class="total-grande">USD ${money(lm.total)}</b></div>
    </div>
    ${accesoriosDe(c).length ? `<div class="card"><h3>Accesorios pedidos en la hoja <small>se suman a la lista final (precio por unidad × cantidad)</small></h3>${tablaItems(accesoriosDe(c), false)}</div>` : ''}
    ${puede ? `<div class="fila"><button class="btn grande" data-act="terminarListaModulo">Revisada · terminar lista del módulo</button><span class="sub">Al terminar, Diseño recibe el expediente para hacer el plano.</span></div>` : ''}
    ${!c.s.realizada ? '<div class="sub">El asesor la revisa cuando pulsa «HOJA REALIZADA».</div>' : ''}`;
};
ACC.terminarListaModulo = el => {
  const c = cot(idDe(el));
  c.s.listaModulo = Date.now();
  registrar(c, `Lista del módulo revisada y terminada · USD ${money(listaModulo(c).total)}`);
  notificar('diseno', `${c.id} lista para plano`, `${cliente(c.cli).razon} · hoja y lista del módulo terminadas. Todo está en el expediente.`, c.id);
  guardar(); render();
  toast('Lista del módulo terminada', 'Diseño recibió el aviso por correo y Teams.');
};

/* ---------- Proceso 4 · Plano de distribución ---------- */
VISTAS.tab_plano = c => {
  if (!(c.s.realizada && c.s.listaModulo)) return bloqueado('El plano empieza cuando la hoja y la lista del módulo están terminadas.');
  const h = c.hoja, mc = DB.catalogo.montacargas.find(x => x.tipo === h.mcTipo);
  const puede = ROL === 'diseno' && !c.s.plano;
  const n = Number(c.plano?.modulos) || 0;
  const item = (ok, txt, det) => `<div class="fila" style="gap:8px"><span class="pill ${ok ? 'ok' : 'al'}">${ok ? '✓' : '!'}</span><b>${txt}</b><span class="sub">${det}</span></div>`;
  return `
    <div class="dos">
      <div class="card"><h3>Todo en un solo lugar <small>sin pedir datos por mensaje</small></h3>
        <div style="display:grid;gap:9px">
          ${item(true, 'Hoja de requisitos completa', `<a href="#/cot/${esc(c.id)}/hoja">ver hoja</a>`)}
          ${item((c.layout || []).length, 'Foto del layout', (c.layout || []).length + ' archivo(s)')}
          ${item(true, 'Anexos', (c.anexos || []).length + ' archivo(s)')}
          ${item(true, 'Lista de un módulo', 'USD ' + money(listaModulo(c).total))}
          ${item(true, 'Módulo', `${esc(h.modulo)} · ${h.niveles} niveles · nivel al piso: ${esc(h.nivelPiso)}`)}
          ${item(true, 'Sitio', `altura libre ${esc(h.alturaLibre)} m · ${esc(h.piso)}${h.columnas === 'Sí' ? ' · con columnas' : ''}`)}
          ${mc ? item(true, 'Montacargas', `${esc(mc.tipo)} · pasillo ${num1(mc.pasillo)} m · torre ${esc(h.mcAltura)} m`) : ''}
          ${ambienteEspecial(c) ? item(false, `Ambiente ${esc(c.form.ambiente.toLowerCase())}`, 'va el paso extra del fosfato') : ''}
        </div>
        ${(c.layout || []).length ? `<div class="adjuntos" style="margin-top:12px">${c.layout.map(a => miniArchivo(a)).join('')}</div>` : ''}
      </div>
      <fieldset ${puede ? '' : 'disabled'} class="card"><h3>Plano de distribución <small>Autodesk Inventor, igual que hoy</small></h3>
        <div style="display:grid;gap:12px">
          <div class="adjuntos">${c.plano?.archivo ? miniArchivo(c.plano.archivo, puede ? 'quitarPlano' : '') : ''}
            ${puede && !c.plano?.archivo ? `<label class="subir">＋ Plano en PDF<input type="file" accept=".pdf,image/*" data-subir="subirPlano"></label>` : ''}</div>
          <div class="campo"><span>Cantidad de módulos <em>*</em></span>
            <div class="fila"><button class="btn sec" data-act="modulosMenos" aria-label="Quitar un módulo">−</button>
              <input id="p-mod" type="number" min="0" data-k="plano.modulos" data-rr value="${n}" style="width:90px;text-align:center;border:1px solid var(--border);border-radius:8px;padding:8px">
              <button class="btn sec" data-act="modulosMas" aria-label="Agregar un módulo">+</button></div>
            <span class="sub" style="text-transform:none;font-weight:500;letter-spacing:0">La lista final multiplica la del módulo por esta cantidad.</span></div>
          ${c.s.plano ? `<div class="alerta ok"><span>✓</span><div>Plano adjuntado el ${fechaHora(c.s.plano)}; la solicitud de tiempos y respaldo se envió al comité.</div></div>`
            : `<button class="btn grande" data-act="adjuntarPlano" ${c.plano?.archivo && n > 0 ? '' : 'disabled'}>Adjuntar plano y enviar al comité</button>
               <span class="sub">Al adjuntar, el comité recibe la solicitud solo.</span>`}
        </div>
      </fieldset>
    </div>`;
};
ACC.subirPlano = async el => {
  const c = cot(idDe(el)), f = el.files[0]; if (!f) return;
  c.plano = c.plano || { modulos: 0 };
  c.plano.archivo = await Archivos.guardar(f);
  guardar(); render();
};
ACC.quitarPlano = el => { const c = cot(idDe(el)); c.plano.archivo = null; guardar(); render(); };
ACC.modulosMas = el => { const c = cot(idDe(el)); c.plano = c.plano || {}; c.plano.modulos = (Number(c.plano.modulos) || 0) + 1; guardar(); render(); };
ACC.modulosMenos = el => { const c = cot(idDe(el)); c.plano = c.plano || {}; c.plano.modulos = Math.max(0, (Number(c.plano.modulos) || 0) - 1); guardar(); render(); };
ACC.adjuntarPlano = el => {
  const c = cot(idDe(el));
  c.s.plano = Date.now();
  registrar(c, `Plano adjuntado (${c.plano.modulos} módulos ${c.hoja.modulo}); solicitud enviada al comité`);
  notificar('jefe', `${c.id} · establecer tiempos y respaldar`, `${cliente(c.cli).razon} · plano adjunto · ${c.plano.modulos} módulos ${c.hoja.modulo}`, c.id, ['teams', 'correo']);
  guardar(); render();
  toast('Plano enviado al comité', 'El jefe de planta recibió la solicitud en Teams.');
};

/* ---------- Proceso 5 · Establecer tiempos y respaldar ---------- */
VISTAS.tab_respaldo = c => {
  if (!c.s.plano) return bloqueado('El respaldo empieza cuando Diseño adjunta el plano.');
  const r = c.respaldo || {};
  const puedeJefe = ROL === 'jefe' && !c.s.jefe;
  const puedeGer = ROL === 'gerente' && c.s.jefe && !c.s.gerente;
  const edit = puedeJefe || puedeGer;
  const est = (ts, quien) => ts ? `<span class="pill ok">Aprobó ${esc(quien)} · ${fechaHora(ts)}</span>` : '<span class="pill al">pendiente</span>';
  return `
    <div class="alerta in"><span>i</span><div>El comité ya no devuelve planos: fija los tiempos y respalda el proyecto. Primero el jefe de planta, después el gerente.</div></div>
    <div class="dos">
      <div class="card"><h3>Plano ${esc(c.id)}</h3>
        <div class="adjuntos">${c.plano?.archivo ? miniArchivo(c.plano.archivo) : ''}</div>
        <div class="det" style="margin-top:12px"><span>Diseño</span><b>${esc(USUARIOS.diseno.nombre)}</b><span>Módulos</span><b>${c.plano.modulos} × ${esc(c.hoja.modulo)} · ${c.hoja.niveles} niveles</b>
        <span>Materiales (estimado)</span><b>USD ${money(listaModulo(c).total * c.plano.modulos)}</b><span>Enviado</span><span>${fechaHora(c.s.plano)}</span></div>
      </div>
      <fieldset ${edit ? '' : 'disabled'} class="card"><h3>Establecer tiempos</h3>
        <div style="display:grid;gap:12px">
          ${['entrega', 'instalacion'].map(k => `<div class="campo"><span>Tiempo de ${k === 'entrega' ? 'entrega' : 'instalación'} (días) <em>*</em></span>
            <div class="seg">${OPCIONES.dias.map(d => `<label><input type="radio" name="r-${k}" value="${d}" data-k="respaldo.${k}" data-rr ${Number(r[k]) === d ? 'checked' : ''}>${d}</label>`).join('')}</div></div>`).join('')}
          <div class="det"><span>Jefe de planta</span>${est(c.s.jefe, r.jefe)}<span>Gerente</span>${est(c.s.gerente, r.gerente)}</div>
          ${puedeJefe ? `<button class="btn teams grande" data-act="aprobarJefe" ${r.entrega && r.instalacion ? '' : 'disabled'}>Aprobar como jefe de planta</button>` : ''}
          ${puedeGer ? `<button class="btn teams grande" data-act="aprobarGerente" ${r.entrega && r.instalacion ? '' : 'disabled'}>Aprobar como gerente</button>` : ''}
          ${!edit && !c.s.gerente ? `<span class="sub">Espera la aprobación de ${c.s.jefe ? 'gerencia' : 'el jefe de planta'}.</span>` : ''}
          ${c.s.gerente ? `<div class="alerta ok"><span>✓</span><div><b>Proyecto respaldado.</b> Entrega ${r.entrega} días · instalación ${r.instalacion} días. Se abrieron a la vez la lista final y la propuesta.</div></div>` : ''}
        </div>
      </fieldset>
    </div>`;
};
ACC.aprobarJefe = el => {
  const c = cot(idDe(el));
  c.s.jefe = Date.now(); c.respaldo.jefe = usuario().nombre;
  registrar(c, `Aprobó como jefe de planta · entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d`);
  notificar('gerente', `${c.id} · aprobar como gerente`, `${cliente(c.cli).razon} · el jefe de planta fijó entrega ${c.respaldo.entrega} d e instalación ${c.respaldo.instalacion} d`, c.id, ['teams', 'correo']);
  guardar(); render(); toast('Aprobado como jefe de planta', 'Gerencia recibió la solicitud.');
};
ACC.aprobarGerente = el => {
  const c = cot(idDe(el));
  c.s.gerente = Date.now(); c.respaldo.gerente = usuario().nombre;
  if (!c.propuesta.servicios) c.propuesta.servicios = serviciosSugeridos(c);
  registrar(c, `Aprobó como gerente: proyecto respaldado · entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d`);
  notificar('diseno', `${c.id} respaldado`, `${cliente(c.cli).razon} · se abrieron la lista final y la propuesta`, c.id);
  notificar('asesor', `${c.id} respaldado por el comité`, `Entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d`, c.id, ['correo']);
  guardar(); render(); toast('Proyecto respaldado', 'Se abrieron a la vez la lista final y la propuesta.');
};

/* ---------- Proceso 6 · Lista de materiales final ---------- */
VISTAS.tab_final = c => {
  if (!c.s.gerente) return bloqueado('La lista final se abre cuando el comité respalda el proyecto.');
  const lf = listaFinal(c);
  const puede = ROL === 'diseno' && !c.s.listaFinal;
  const fila = i => `<tr><td>${esc(i.el)}${i.ajustado ? ' <span class="ajustado">ajustado</span>' : ''}</td><td class="sub">${esc(i.formula)}</td>
    <td class="n">${puede ? `<input class="cant" type="number" min="0" id="lf-${i.key}" data-k="ajustes.${i.key}" data-rr value="${i.cant}" aria-label="Cantidad de ${esc(i.el)}">` : mm(i.cant)}</td>
    <td class="n">${money(i.pu)}</td><td class="n">${money(i.total)}</td></tr>`;
  return `
    <div class="card"><h3>Lista de materiales final · ${esc(c.id)} <small>Proceso 6 · en paralelo con la propuesta</small></h3>
      <div class="sub" style="margin-bottom:10px">Lista del módulo × ${lf.n} + accesorios. Ingeniería revisa y ajusta cantidades si hace falta.</div>
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Elemento</th><th>Cálculo</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead>
        <tbody>${lf.items.map(fila).join('')}${lf.acc.map(fila).join('')}</tbody></table></div>
    </div>
    <div class="dos">
      <div class="card"><h3>Resumen <small>equivale a la hoja 4 del Excel</small></h3>
        <div class="det"><span>Lista del módulo × ${lf.n}</span><b>USD ${money(lf.subMod)}</b><span>Accesorios</span><b>USD ${money(lf.subAcc)}</b>
        <span>Total materiales</span><b class="total-grande">USD ${money(lf.total)}</b></div></div>
      <div class="card" style="display:grid;gap:10px;align-content:start">
        ${c.s.listaFinal ? `<div class="alerta ok"><span>✓</span><div>Lista final terminada el ${fechaHora(c.s.listaFinal)}. Ya se puede enviar la propuesta.</div></div>`
          : puede ? `<button class="btn grande" data-act="terminarListaFinal">Terminar lista final</button><span class="sub">Activa el botón «Enviar al cliente» de la propuesta.</span>`
          : '<span class="sub">Ingeniería y diseño revisa y termina la lista final.</span>'}
      </div>
    </div>`;
};
ACC.terminarListaFinal = el => {
  const c = cot(idDe(el));
  c.s.listaFinal = Date.now();
  registrar(c, `Lista final terminada · USD ${money(listaFinal(c).total)}`);
  guardar(); render(); toast('Lista final terminada', 'Se activó «Enviar al cliente» en la propuesta.');
};

/* ---------- Proceso 7 · Propuesta técnica comercial ---------- */
VISTAS.tab_propuesta = c => {
  if (!c.s.gerente) return bloqueado('La propuesta se abre cuando el comité respalda el proyecto.');
  const cl = cliente(c.cli), lf = listaFinal(c), t = totalesPropuesta(c), p = DB.catalogo.parametros;
  const vers = c.propuesta.versiones || [];
  const editando = !c.s.enviada || c.propuesta.editando;
  const puede = ROL === 'diseno' && editando;
  const vSig = vers.length + 1;
  return `
    <div class="card"><h3>Propuesta técnica comercial · ${esc(c.id)}-V${editando ? vSig : vers.length} <small>${editando ? 'borrador' : 'enviada'} · V2, V3… con el mismo código</small></h3>
      <div class="sub" style="margin-bottom:12px">${esc(cl.razon)} · RUC ${esc(cl.ruc)} · ${esc(cl.contacto)} · cargado del formulario</div>
      <div class="tabla-scroll"><table class="t"><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead><tbody>
        ${[...lf.items, ...lf.acc].map(i => `<tr><td>${esc(i.el)}${i.medida && i.medida !== '—' ? ' · ' + esc(i.medida) : ''}</td><td class="n">${mm(i.cant)}</td><td class="n">${money(i.pu)}</td><td class="n">${money(i.total)}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
    <div class="dos">
      <fieldset ${puede ? '' : 'disabled'} class="card"><h3>Servicios adicionales <small>lo único que se agrega a mano</small></h3>
        <div style="display:grid;gap:8px">
        ${(c.propuesta.servicios || []).map((s, i) => `<div class="fila" style="flex-wrap:nowrap">
          <input id="sv-n${i}" data-k="propuesta.servicios.${i}.nombre" value="${esc(s.nombre)}" aria-label="Servicio" style="flex:1;border:1px solid var(--border);border-radius:8px;padding:7px 9px;min-width:0">
          <input id="sv-v${i}" type="number" min="0" step="0.01" data-k="propuesta.servicios.${i}.valor" data-rr value="${esc(s.valor)}" aria-label="Valor" style="width:110px;text-align:right;border:1px solid var(--border);border-radius:8px;padding:7px 9px">
          ${puede ? `<button class="btn sec mini" data-act="quitarServicio" data-i="${i}" aria-label="Quitar servicio">×</button>` : ''}</div>`).join('') || '<span class="sub">Sin servicios adicionales.</span>'}
        ${puede ? '<button class="btn sec mini" data-act="agregarServicio" style="justify-self:start">＋ Agregar servicio</button>' : ''}
        </div>
        <div class="det" style="margin-top:14px"><span>Entrega</span><b>${c.respaldo.entrega} días · del comité</b><span>Instalación</span><b>${c.respaldo.instalacion} días · del comité</b>
          <span>Pago</span><span>${esc(p.textoPago)}</span><span>Garantía</span><span>${esc(p.textoGarantia)}</span></div>
      </fieldset>
      <div class="card" style="display:grid;gap:10px;align-content:start">
        <div class="det"><span>Productos</span><b>${money(t.productos)}</b><span>Servicios adicionales</span><b>${money(t.servicios)}</b>
          <span>IVA ${t.ivaPct} %</span><b>${money(t.iva)}</b><span>Total USD</span><b class="total-grande">${money(t.total)}</b></div>
        ${editando ? `
          ${!c.s.listaFinal ? '<div class="alerta al"><span>🔒</span><div>Se activa cuando la lista final esté terminada.</div></div>' : ''}
          <button class="btn grande" data-act="enviarPropuesta" ${ROL === 'diseno' && c.s.listaFinal ? '' : 'disabled'}>Enviar al cliente · V${vSig}</button>
          <button class="btn sec" data-act="verPDF">Vista previa del PDF</button>`
        : `<div class="alerta ok"><span>✓</span><div>V${vers.length} enviada el ${fechaHora(vers[vers.length - 1].ts)} a ${esc(cl.correo)}, con copia al asesor.</div></div>
           ${ROL === 'diseno' ? `<button class="btn sec" data-act="nuevaVersion">Crear V${vSig} con el mismo código</button>` : ''}`}
        ${vers.length ? `<div><b style="font-size:12.5px">Versiones</b>${vers.slice().reverse().map(v => `<div class="fila entre" style="padding:6px 0;border-bottom:1px solid var(--border)">
          <span>${esc(c.id)}-V${v.v}.pdf · ${fecha(v.ts)}</span><span class="fila"><b>USD ${money(v.total)}</b><button class="btn sec mini" data-act="verPDF" data-v="${v.v}">PDF</button></span></div>`).join('')}</div>` : ''}
      </div>
    </div>`;
};
ACC.agregarServicio = el => { const c = cot(idDe(el)); (c.propuesta.servicios = c.propuesta.servicios || []).push({ nombre: 'Servicio', valor: 0 }); guardar(); render(); };
ACC.quitarServicio = el => { const c = cot(idDe(el)); c.propuesta.servicios.splice(Number(el.dataset.i), 1); guardar(); render(); };
ACC.nuevaVersion = el => { const c = cot(idDe(el)); c.propuesta.editando = true; registrar(c, `Se abrió la V${c.propuesta.versiones.length + 1} de la propuesta`); guardar(); render(); };
ACC.enviarPropuesta = el => {
  const c = cot(idDe(el));
  if (!c.s.listaFinal) return toast('Falta la lista final', 'Termina la lista final para enviar.', 'er');
  const snap = fotoPropuesta(c);
  c.propuesta.versiones.push(snap);
  c.propuesta.editando = false;
  if (!c.s.enviada) c.s.enviada = snap.ts;
  registrar(c, `Propuesta ${c.id}-V${snap.v} enviada al cliente · USD ${money(snap.total)}`);
  notificar('asesor', `${c.id}-V${snap.v} enviada`, `${cliente(c.cli).razon} · USD ${money(snap.total)} · copia para ti. Programa el seguimiento.`, c.id, ['correo']);
  guardar(); render();
  toast(`Propuesta V${snap.v} enviada`, `Total USD ${money(snap.total)} · copia al asesor`);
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
    servicios: (c.propuesta.servicios || []).map(s => ({ ...s })), productos: t.productos, serv: t.servicios, iva: t.iva, ivaPct: t.ivaPct, total: t.total,
    entrega: c.respaldo.entrega, instalacion: c.respaldo.instalacion, modulo: c.hoja.modulo, modulos: c.plano.modulos
  };
}

function imprimirPropuesta(c, s) {
  const w = window.open('', '_blank');
  if (!w) return toast('Ventana bloqueada', 'Permite ventanas emergentes para ver el PDF.', 'er');
  w.document.write(htmlPropuesta(c, s));
  w.document.close();
}

function htmlPropuesta(c, s) {
  const cl = cliente(c.cli), p = DB.catalogo.parametros;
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
    <div style="text-align:right"><b>${esc(c.id)}-V${s.v}</b><br><span class="sub">${fecha(s.ts)} ${new Date(s.ts).getFullYear()}</span>${s.borrador ? '<br><span class="marca-agua">BORRADOR</span>' : ''}</div></div>
  <h1>Propuesta técnica comercial</h1>
  <div class="sub">Cliente: <b style="color:#1B1D21">${esc(cl.razon)}</b> · RUC ${esc(cl.ruc)} · Atención: ${esc(cl.contacto)}, ${esc(cl.cargo)} · ${esc(cl.ciudad)}</div>
  <p>Sistema de racks estándar: ${s.modulos} módulos ${esc(s.modulo)} según el plano de distribución adjunto.</p>
  <table><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">V. unit.</th><th class="n">V. total</th></tr></thead><tbody>
    ${s.items.map(i => `<tr><td>${esc(i.el)}</td><td class="n">${mm(i.cant)}</td><td class="n">${money(i.pu)}</td><td class="n">${money(i.total)}</td></tr>`).join('')}
    ${s.servicios.map(x => `<tr><td>${esc(x.nombre)}</td><td class="n">1</td><td class="n">${money(x.valor)}</td><td class="n">${money(x.valor)}</td></tr>`).join('')}
  </tbody></table>
  <table class="tot" style="width:300px;margin-left:auto"><tr><td>Productos</td><td class="n">${money(s.productos)}</td></tr><tr><td>Servicios adicionales</td><td class="n">${money(s.serv)}</td></tr>
    <tr><td>IVA ${s.ivaPct} %</td><td class="n">${money(s.iva)}</td></tr><tr class="g"><td>Total USD</td><td class="n">${money(s.total)}</td></tr></table>
  <div class="cond"><div><b>Tiempo de entrega:</b> ${s.entrega} días · <b>Instalación:</b> ${s.instalacion} días</div><div>${esc(p.textoPago)}</div><div>${esc(p.textoGarantia)}</div></div>
  <p class="no" style="margin-top:30px"><button onclick="print()">Imprimir / Guardar como PDF</button></p>
  </body></html>`);
}
