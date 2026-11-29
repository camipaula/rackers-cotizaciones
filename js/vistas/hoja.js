/* Proceso 2 · Hoja de requisitos digital (30 campos que llena el asesor, por orden de importancia). */
const H = {
  sel(k, lista, label, suf = '', req = true) {
    return `<label class="campo"><span>${label}${req ? ' <em>*</em>' : ''}</span><select id="h-${k}" data-k="hoja.${k}" data-rr>${opciones(lista.map(v => ({ v, l: suf ? mm(v) + ' ' + suf : v })), this.c.hoja[k])}</select></label>`;
  },
  txt(k, label, ph = '', req = true, tipo = 'text') {
    return `<label class="campo"><span>${label}${req ? ' <em>*</em>' : ''}</span><input id="h-${k}" type="${tipo}" data-k="hoja.${k}" data-rr value="${esc(this.c.hoja[k] ?? '')}" placeholder="${esc(ph)}" ${tipo === 'number' ? 'min="0" step="any"' : ''}></label>`;
  },
  siNo(k, label) {
    const v = this.c.hoja[k];
    return `<div class="campo"><span>${label} <em>*</em></span><div class="seg">${['Sí', 'No'].map(o => `<label><input type="radio" name="h-${k}" value="${o}" data-k="hoja.${k}" data-rr ${v === o ? 'checked' : ''}>${o}</label>`).join('')}</div></div>`;
  },
  seg(k, lista, label) {
    const v = this.c.hoja[k];
    return `<div class="campo"><span>${label} <em>*</em></span><div class="seg">${lista.map(o => `<label><input type="radio" name="h-${k}" value="${esc(o)}" data-k="hoja.${k}" data-rr ${v === o ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div></div>`;
  },
  auto(label, valor) { return `<div class="campo"><span>${label}</span><div class="auto">${valor}</div></div>`; }
};

VISTAS.tab_hoja = c => {
  if (!c.s.enProceso) return bloqueado(`La hoja se abre cuando el asesor pulsa «En proceso» en el Resumen, al iniciar la visita.${esMiAsesor(c) ? ` <a href="#/cot/${esc(c.id)}/resumen">Ir al Resumen</a>` : ''}`);
  H.c = c;
  const h = c.hoja, cat = DB.catalogo, md = cat.medidas;
  const editable = esMiAsesor(c) && !c.s.realizada;
  const pallet = h.manipulacion === 'Pallet', manual = h.manipulacion === 'Manual';
  const conMc = pallet || h.conMontacargas;
  const mc = cat.montacargas.find(x => x.tipo === h.mcTipo);
  const evals = h.manipulacion ? evaluarModulos(h) : [];
  const lm = listaModulo(c);
  const faltan = faltantesHoja(c);

  const estadoHoja = c.s.realizada
    ? `<div class="alerta ok"><span>✓</span><div><b>HOJA REALIZADA</b> el ${fechaHora(c.s.realizada)}. Requisitos completos: la hoja queda cerrada y Diseño recibió el aviso.</div></div>`
    : `<div class="alerta in"><span>i</span><div>Levantamiento iniciado el <b>${fechaHora(c.s.enProceso)}</b>. Llena por orden de importancia: primero la carga, que define el módulo. ${editable ? '' : '<b>Solo lectura</b> para tu rol.'}</div></div>`;

  return `${estadoHoja}
  ${ambienteEspecial(c) ? `<div class="alerta al"><span>⚠</span><div><b>Ambiente ${esc(c.form.ambiente.toLowerCase())}:</b> paso extra de preparación del metal (fosfato). Ya está marcado para la propuesta.</div></div>` : ''}
  <fieldset ${editable ? '' : 'disabled'} class="card" style="display:grid;gap:0">
    <div class="apartado">
      <h4><span class="num">1</span>La carga · define el módulo <span class="pill pr prio">Prioridad 1</span></h4>
      ${H.seg('manipulacion', ['Pallet', 'Manual'], 'Manipulación de la carga')}
      ${pallet ? `
        <div class="sub"><b>Pallet sin carga</b> · se elige cada medida, no el nombre del pallet</div>
        <div class="grid3">${H.sel('psAlt', md.palletAltura, 'Altura (A)', 'mm')}${H.sel('psLong', md.palletLongitud, 'Longitud (B)', 'mm')}${H.sel('psProf', md.palletProfundidad, 'Profundidad (C)', 'mm')}</div>
        <div class="sub"><b>Pallet con carga</b> · elige la medida que cubre la carga más alta</div>
        <div class="grid3">${H.sel('pcAlt', md.cargaAltura, 'Altura (A)', 'mm')}${H.sel('pcLong', md.palletLongitud, 'Longitud (B)', 'mm')}${H.sel('pcProf', md.palletProfundidad, 'Profundidad (C)', 'mm')}</div>` : ''}
      ${manual ? `
        <div class="sub"><b>Caja o unidad más alta</b> · lo que entra en el hueco</div>
        <div class="grid3">${H.sel('cjAlt', md.cajaAltura, 'Altura', 'mm')}${H.sel('cjLong', md.cajaLongitud, 'Longitud', 'mm')}${H.sel('cjProf', md.cajaProfundidad, 'Profundidad', 'mm')}</div>` : ''}
      ${h.manipulacion ? `<div class="grid3">
        ${H.txt('peso', 'Peso que debe soportar el rack (kg por nivel)', 'ej. 2000', true, 'number')}
        ${H.sel('clasificacion', OPCIONES.clasificacion, 'Clasificación de carga')}
        ${H.auto('Nota', 'La clasificación es solo informativa')}</div>` : ''}
    </div>

    ${h.manipulacion ? `
    <div class="apartado">
      <h4><span class="num">2</span>Módulo estándar <span class="pill prio">Prioridad 2</span></h4>
      <div class="sub">Módulos que soportan ese peso y esas medidas. ${h.peso ? '' : 'Escribe el peso por nivel para filtrar.'}</div>
      <div class="modulos">${evals.sort((a, b) => b.ok - a.ok).map(({ m, ok, motivos, avisos, porNivel }) => `
        <button type="button" class="mod ${h.modulo === m.codigo ? 'sel' : ''} ${ok ? '' : 'no'}" ${ok ? `data-act="elegirModulo" data-m="${esc(m.codigo)}"` : 'disabled'} aria-pressed="${h.modulo === m.codigo}">
          <b>${esc(m.codigo)}${h.modulo === m.codigo ? ' ✓' : ''}</b>
          <small>${mm(m.largo)} × ${mm(m.alto)} × ${mm(m.fondo)} mm · ${mm(m.capacidad)} kg/nivel</small>
          <small>${esc(m.perfil)} · ${esc(m.viga)}${porNivel ? ' · ' + esc(porNivel) : ''}</small>
          ${!ok ? `<small style="color:var(--error)">No sirve: ${esc(motivos.join('; '))}</small>` : ''}
          ${ok && avisos.length ? `<small style="color:var(--alerta)">⚠ ${esc(avisos.join('; '))}</small>` : ''}
        </button>`).join('')}</div>
      ${!evals.some(e => e.ok) ? '<div class="alerta er"><span>!</span><div>Ningún módulo estándar cumple. Revisa las medidas o el peso, o consulta con Ingeniería un diseño especial.</div></div>' : ''}
      <div class="grid3">${H.txt('niveles', 'Número de niveles', '', true, 'number')}${H.siNo('nivelPiso', 'Nivel al piso')}
        ${H.auto('Peso total por módulo', h.peso && h.niveles ? mm(Number(h.peso) * Number(h.niveles)) + ' kg (calculado)' : '—')}</div>
    </div>

    <div class="apartado">
      <h4><span class="num">3</span>Espacio físico <span class="pill prio">Prioridad 2</span></h4>
      <div class="grid4">${H.siNo('columnas', 'Columnas')}${H.siNo('cerchas', 'Cerchas')}${H.siNo('bordos', 'Bordos')}${H.siNo('rampas', 'Rampas o plataformas')}</div>
      <div class="grid3">${H.txt('alturaLibre', 'Altura libre (m)', 'ej. 6,5')}${H.sel('piso', OPCIONES.piso, 'Tipo de piso')}${H.siNo('placas', '¿Requiere placas de nivelación?')}</div>
    </div>

    <div class="apartado">
      <h4><span class="num">4</span>Montacargas <span class="pill prio">Prioridad 2</span></h4>
      ${manual ? `<label class="check"><input type="checkbox" data-k="hoja.conMontacargas" data-rr ${h.conMontacargas ? 'checked' : ''}> Pasan montacargas cerca del rack (opcional con manipulación manual)</label>` : ''}
      ${conMc ? `<div class="grid3">${H.sel('mcTipo', [...cat.montacargas.map(x => x.tipo), 'Otro'], 'Tipo de montacargas')}${H.txt('mcAltura', 'Altura máxima de la torre (m)', 'ej. 4,5')}</div>
        ${mc ? `<div class="grid3">${H.auto('Radio de giro', num1(mc.giro) + ' m')}${H.auto('Pasillo mínimo', num1(mc.pasillo) + ' m')}${H.auto('Operación', esc(mc.operacion))}${H.auto('Dimensiones A · B · C', `${num1(mc.a)} · ${num1(mc.b)} · ${num1(mc.c)} m`)}</div>
          <div class="sub">Se completó solo al elegir el tipo.</div>` : ''}
        ${h.mcTipo === 'Otro' ? `<div class="grid3">${H.txt('mcGiro', 'Radio de giro (m)')}${H.txt('mcPasillo', 'Pasillo mínimo (m)')}${H.txt('mcOperacion', 'Operación', '', false)}${H.txt('mcDim', 'Dimensiones A · B · C (m)', '', false)}</div>` : ''}`
      : '<div class="sub">No aplica (N/A): manipulación manual sin montacargas.</div>'}
    </div>

    <div class="apartado">
      <h4><span class="num">5</span>Layout <span class="pill prio">Prioridad 2</span></h4>
      <div class="sub">Dibújalo a mano en la visita, tómale una foto y súbela aquí.</div>
      <div class="adjuntos">${(c.layout || []).map(a => miniArchivo(a, editable ? 'quitarLayout' : '')).join('')}
        ${editable ? `<label class="subir">＋ Foto del layout<input type="file" accept="image/*" capture="environment" data-subir="subirLayout"></label>` : ''}</div>
      <label class="campo"><span>Notas</span><textarea id="h-notas" data-k="hoja.notas">${esc(h.notas || '')}</textarea></label>
    </div>

    <div class="apartado">
      <h4><span class="num">6</span>Anexos</h4>
      <div class="sub">Fotos, videos, planos y croquis. Quedan en el expediente, no por WhatsApp.</div>
      <div class="adjuntos">${(c.anexos || []).map(a => miniArchivo(a, editable ? 'quitarAnexo' : '')).join('')}
        ${editable ? `<label class="subir">＋ Agregar anexo<input type="file" multiple data-subir="subirAnexo"></label>` : ''}</div>
    </div>

    <div class="apartado">
      <h4><span class="num">7</span>Accesorios <span class="pill prio">Prioridad 3</span></h4>
      ${H.siNo('requiereAcc', '¿Se requieren accesorios?')}
      ${h.requiereAcc === 'Sí' ? `<div class="tabla-scroll"><table class="t"><thead><tr><th>Accesorio</th><th class="n">Precio unidad</th><th class="n">Cantidad</th></tr></thead><tbody>
        ${cat.accesorios.map(a => `<tr><td>${esc(a.nombre)}${a.id === 'PNV' && h.placas === 'Sí' ? ' <span class="pill al">sugerido: requiere placas</span>' : ''}</td><td class="n">${money(a.precio)}</td>
          <td class="n"><input class="cant" id="h-acc-${a.id}" type="number" min="0" data-k="hoja.acc.${a.id}" data-rr value="${esc((h.acc || {})[a.id] ?? '')}" aria-label="Cantidad de ${esc(a.nombre)}"></td></tr>`).join('')}
        </tbody></table></div>` : ''}
    </div>

    <div class="apartado">
      <h4><span class="num">8</span>Colores <span class="pill prio">Prioridad 3</span></h4>
      <div class="grid3">${H.sel('colorPerfil', cat.colores.perfil, 'Color del perfil')}${H.sel('colorViga', cat.colores.viga, 'Color de la viga')}
        ${H.auto('Medidas de perfil y viga', esc(moduloDe(c) ? `${moduloDe(c).perfil} · ${moduloDe(c).viga} (del módulo)` : 'vienen del módulo'))}</div>
    </div>` : ''}
  </fieldset>

  ${h.modulo ? `<div class="card"><h3>Vista previa · lista de un módulo <small>se arma al pulsar «HOJA REALIZADA»</small></h3>
    <div class="fila entre"><span>${esc(h.modulo)} · ${lm.niveles} niveles · ${lm.pares} pares de vigas</span><b class="total-grande">USD ${money(lm.total)}</b></div></div>` : ''}

  ${h.manipulacion ? `<fieldset ${editable ? '' : 'disabled'} class="cierre">
    <div class="card"><h3>Conformidad del cliente</h3>
      <p class="sub" style="margin:0">El cliente revisa la información y pulsa «Conforme». Queda como evidencia; no dispara nada. La política de datos ya la aceptó en el formulario.</p>
      ${c.s.conforme ? `<div class="alerta ok"><span>✓</span><div>Conforme · ${fechaHora(c.s.conforme)}</div></div>` : `<button class="btn sec grande" data-act="conforme">Conforme</button>`}
    </div>
    <div class="card"><h3>Aprobación del asesor</h3>
      <p class="sub" style="margin:0">Aprueba la información, arma la lista del módulo y avisa a Diseño.</p>
      ${c.s.realizada ? `<div class="alerta ok"><span>✓</span><div>Hoja realizada · ${fechaHora(c.s.realizada)}</div></div>` : `
        ${faltan.length ? `<div class="alerta al"><span>!</span><div><b>Faltan ${faltan.length} dato(s):</b><ul>${faltan.slice(0, 8).map(f => `<li>${esc(f)}</li>`).join('')}${faltan.length > 8 ? `<li>y ${faltan.length - 8} más…</li>` : ''}</ul></div></div>` : ''}
        <button class="btn grande" data-act="hojaRealizada" ${faltan.length ? 'disabled' : ''}>HOJA REALIZADA</button>`}
    </div>
  </fieldset>` : ''}`;
};

ACC.elegirModulo = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot), m = DB.catalogo.modulos.find(x => x.codigo === el.dataset.m);
  c.hoja.modulo = m.codigo;
  if (!c.hoja.niveles) c.hoja.niveles = m.nivelesSugeridos;
  guardar(); render();
};
async function subirA(el, campo) {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  const files = [...el.files];
  for (const f of files) {
    if (f.size > 25 * 1024 * 1024) { toast('Archivo muy grande', `${f.name} pasa de 25 MB.`, 'er'); continue; }
    try { c[campo].push(await Archivos.guardar(f)); } catch (e) { toast('No se pudo guardar el archivo', f.name, 'er'); }
  }
  registrar(c, `${campo === 'layout' ? 'Foto del layout cargada' : 'Anexos cargados'}: ${files.map(f => f.name).join(', ')}`);
  guardar(); render();
}
ACC.subirLayout = el => subirA(el, 'layout');
ACC.subirAnexo = el => subirA(el, 'anexos');
ACC.quitarLayout = el => { const c = cot(el.closest('[data-cot]').dataset.cot); c.layout = c.layout.filter(a => (a.id || a.nombre) !== el.dataset.id); guardar(); render(); };
ACC.quitarAnexo = el => { const c = cot(el.closest('[data-cot]').dataset.cot); c.anexos = c.anexos.filter(a => (a.id || a.nombre) !== el.dataset.id); guardar(); render(); };
ACC.conforme = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  c.s.conforme = Date.now(); registrar(c, 'El cliente pulsó «Conforme» con la información de la hoja', cliente(c.cli).contacto + ' (cliente)');
  guardar(); render();
};
ACC.hojaRealizada = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  if (faltantesHoja(c).length) return toast('La hoja está incompleta', 'Completa los datos marcados.', 'er');
  c.s.realizada = Date.now();
  registrar(c, `HOJA REALIZADA: requisitos completos · se armó la lista del módulo ${c.hoja.modulo}`);
  notificar('diseno', `${c.id} · requisitos completos`, `${cliente(c.cli).razon} · módulo ${c.hoja.modulo}. El plano empieza cuando el asesor termine la lista del módulo.`, c.id);
  guardar(); ir(`cot/${c.id}/lista`);
  toast('Requisitos completos', 'Se armó la lista del módulo y Diseño recibió el aviso.');
};
