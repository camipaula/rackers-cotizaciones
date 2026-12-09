/* Etapa 2 · Levantamiento de requerimientos (lo llena el asesor en la visita, por orden de importancia).
   Aquí no se muestran precios: solo requisitos y la configuración estándar por nivel. */
const H = {
  sel(k, lista, label, suf = '', req = true, act = '') {
    return `<label class="campo"><span>${label}${req ? ' <em>*</em>' : ''}</span><select id="h-${k}" ${act ? `data-act-change="${act}"` : `data-k="hoja.${k}" data-rr`}>${opciones(lista.map(v => (typeof v === 'object' ? v : { v, l: suf ? mm(v) + ' ' + suf : v })), this.c.hoja[k])}</select></label>`;
  },
  txt(k, label, ph = '', req = true, tipo = 'text') {
    return `<label class="campo"><span>${label}${req ? ' <em>*</em>' : ''}</span><input id="h-${k}" type="${tipo}" data-k="hoja.${k}" data-rr value="${esc(this.c.hoja[k] ?? '')}" placeholder="${esc(ph)}" ${tipo === 'number' ? 'min="0" step="any" inputmode="decimal"' : ''}></label>`;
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
  if (!c.s.enProceso) return bloqueado(`El levantamiento se abre cuando el asesor pulsa «En proceso» en el Resumen, al iniciar la visita.${esMiAsesor(c) ? ` <a href="#/cot/${esc(c.id)}/resumen">Ir al Resumen</a>` : ''}`);
  H.c = c;
  const h = c.hoja, cat = DB.catalogo, par = cat.parametros;
  const editable = esMiAsesor(c) && !c.s.realizada;
  const pallet = h.manipulacion === 'Pallet', manual = h.manipulacion === 'Manual';
  const familia = pallet ? 'Paletizado' : 'Manual';
  const conMc = usaMontacargas(h);
  const mc = montacargasDe(h);
  const evals = h.manipulacion ? evaluarConfigs(h) : [];
  const sel = evals.find(e => e.cfg.codigo === h.config);
  // Si cambió el peso o la carga y la configuración elegida ya no sirve, se limpia la selección
  if (editable && h.config && sel && !sel.ok) { h.config = ''; guardar(); }
  const cfg = configDe(c);
  const d = dimsCarga(h);
  const faltan = faltantesHoja(c);
  const clase = clasificar(h.peso);
  const pesos = cat.pesos?.[familia] || [];
  const pesoOtro = h.pesoOtro || (h.peso && !pesos.includes(Number(h.peso)));
  const nmax = cfg ? nivelesMaximos(h, cfg) : null;
  const apoyos = cfg ? apoyosPosibles(cfg) : [];
  const accs = cat.accesorios.filter(a => a.familia === 'Ambas' || a.familia === (pallet ? 'RP' : 'RM'));

  const estadoHoja = c.s.realizada
    ? `<div class="alerta ok"><span>✓</span><div><b>HOJA REALIZADA</b> el ${fechaLarga(c.s.realizada)}. ${c.s.listaModulo ? 'La información técnica quedó cerrada para el asesor.' : ''}</div></div>`
    : `<div class="alerta in"><span>i</span><div>Levantamiento iniciado el <b>${fechaLarga(c.s.enProceso)}</b>.${editable ? '' : ' <b>Solo lectura</b> para tu rol.'}</div></div>`;

  const medidaAuto = (k, label) => H.auto(label, numo(h[k]) ? mm(h[k]) + ' mm' : '—');
  const unidadTxt = d.B ? `${pallet ? 'Pallet con carga' : 'Caja'}: frente ${mm(d.B)} × fondo ${mm(d.C)} × alto ${mm(d.A)} mm` : '';

  return `${estadoHoja}
  ${ambienteEspecial(c) ? `<div class="alerta al"><span>⚠</span><div><b>Ambiente ${esc(c.form.ambiente.toLowerCase())}:</b> paso extra de preparación del metal (fosfato). Se suma solo a la propuesta.</div></div>` : ''}
  <fieldset ${editable ? '' : 'disabled'} class="card" style="display:grid;gap:0">
    <div class="apartado">
      <h4><span class="num">1</span>La carga <span class="pill pr prio">Prioridad 1</span></h4>
      ${H.seg('manipulacion', ['Pallet', 'Manual'], 'Tipo de carga')}
      ${pallet ? `
        <div class="grid3">${H.sel('palletTipo', [...cat.pallets.map(p => ({ v: p.nombre, l: p.nombre })), { v: 'Pallet personalizado', l: 'Pallet personalizado' }], 'Tipo de pallet', '', true, 'elegirPallet')}</div>
        <div class="sub"><b>Pallet vacío</b> · ${h.palletTipo === 'Pallet personalizado' ? 'escribe las medidas' : 'se completa solo al elegir el pallet'}</div>
        <div class="grid3">${h.palletTipo === 'Pallet personalizado'
          ? `${H.txt('psLong', 'Frente · lado del pasillo (mm)', 'ej. 1000', true, 'number')}${H.txt('psProf', 'Profundidad · entra al rack (mm)', 'ej. 1200', true, 'number')}${H.txt('psAlt', 'Altura del pallet vacío (mm)', 'ej. 150', true, 'number')}`
          : `${medidaAuto('psLong', 'Frente · lado del pasillo')}${medidaAuto('psProf', 'Profundidad · entra al rack')}${medidaAuto('psAlt', 'Altura del pallet vacío')}`}</div>
        <div class="sub"><b>Mercadería</b> · ocupa el mismo frente y profundidad que el pallet</div>
        <div class="grid3">${H.txt('merAlt', 'Altura de la mercadería (mm)', 'ej. 1200', true, 'number')}
          ${H.auto('Pallet con carga · altura', d.A && numo(h.merAlt) ? mm(d.A) + ' mm (calculado)' : '—')}
          ${H.auto('Pallet con carga · frente × profundidad', numo(h.psLong) ? `${mm(d.B)} × ${mm(d.C)} mm` : '—')}</div>
        <label class="check"><input type="checkbox" data-k="hoja.merSobresale" data-rr ${h.merSobresale ? 'checked' : ''}> La mercadería sobresale del pallet</label>
        ${h.merSobresale ? `<div class="grid3">${H.txt('merLong', 'Frente de la mercadería (mm)', '', true, 'number')}${H.txt('merProf', 'Profundidad de la mercadería (mm)', '', true, 'number')}
          <label class="check" style="align-self:end"><input type="checkbox" data-k="hoja.merAutorizada" data-rr ${h.merAutorizada ? 'checked' : ''}> Excepción autorizada por Ingeniería</label></div>
          ${((numo(h.merLong) || 0) > (numo(h.psLong) || 0) || (numo(h.merProf) || 0) > (numo(h.psProf) || 0)) && !h.merAutorizada ? '<div class="alerta er"><span>!</span><div><b>Bloqueado:</b> la mercadería excede el pallet. Solo sigue con una excepción autorizada.</div></div>' : ''}` : ''}` : ''}
      ${manual ? `
        <div class="grid3">${H.sel('cajaTipo', [...cat.cajas.map(p => ({ v: p.nombre, l: p.nombre })), { v: 'Caja personalizada', l: 'Caja personalizada' }], 'Tipo de caja o unidad', '', true, 'elegirCaja')}</div>
        <div class="grid3">${h.cajaTipo === 'Caja personalizada'
          ? `${H.txt('cjLong', 'Frente (mm)', '', true, 'number')}${H.txt('cjProf', 'Profundidad (mm)', '', true, 'number')}${H.txt('cjAlt', 'Altura (mm)', '', true, 'number')}`
          : `${medidaAuto('cjLong', 'Frente')}${medidaAuto('cjProf', 'Profundidad')}${medidaAuto('cjAlt', 'Altura')}`}</div>` : ''}
      ${h.manipulacion ? `<div class="grid3">
        <label class="campo"><span>Peso máximo por nivel (kg) <em>*</em></span><select id="h-pesoOpc" data-act-change="elegirPeso">${opciones([...pesos.map(p => ({ v: p, l: mm(p) + ' kg' })), { v: 'otro', l: 'Otro valor…' }], pesoOtro ? 'otro' : h.peso)}</select></label>
        ${pesoOtro ? H.txt('peso', 'Peso personalizado (kg por nivel)', 'ej. 750', true, 'number') : ''}
        ${H.auto('Clasificación de carga', clase ? `${clase} <span class="sub">· automática</span>` : '—')}</div>` : ''}
    </div>

    ${h.manipulacion ? `
    <div class="apartado">
      <h4><span class="num">2</span>Espacio físico <span class="pill prio">Prioridad 2</span></h4>
      <div class="grid4">${H.siNo('columnas', 'Columnas')}${H.siNo('cerchas', 'Cerchas')}${H.siNo('bordos', 'Bordos')}${H.siNo('rampas', 'Rampas o plataformas')}</div>
      <div class="grid3">${H.txt('alturaLibre', 'Altura libre (m)', 'ej. 6,5')}${H.sel('piso', OPCIONES.piso, 'Tipo de piso')}${H.siNo('placas', '¿Requiere placas de nivelación?')}</div>
    </div>

    <div class="apartado">
      <h4><span class="num">3</span>Montacargas <span class="pill prio">Prioridad 2</span></h4>
      ${manual ? `<label class="check"><input type="checkbox" data-k="hoja.conMontacargas" data-rr ${h.conMontacargas ? 'checked' : ''}> Se usa montacargas con este rack (opcional en carga manual)</label>` : ''}
      ${conMc ? `<div class="grid3">${H.sel('mcCod', [...cat.montacargas.map(m => ({ v: m.codigo, l: m.modelo })), { v: 'Otro', l: 'Otro montacargas' }], 'Montacargas del cliente')}</div>
        ${h.mcCod === 'Otro' ? `<div class="grid3">${H.txt('mcModelo', 'Modelo', '', false)}${H.txt('mcTipoOp', 'Tipo de operación', 'ej. Contrabalanceado', false)}${H.txt('mcCap', 'Capacidad (kg)', '', false, 'number')}
            ${H.txt('mcElev', 'Elevación máxima con carga (mm)', 'ej. 4500', true, 'number')}${H.txt('mcPasillo', 'Ancho mínimo de pasillo (mm)', 'ej. 3400', true, 'number')}${H.txt('mcGiro', 'Radio de giro (mm)', '', false, 'number')}</div>`
          : mc ? `<div class="grid3">${H.auto('Tipo de operación', esc(mc.tipo))}${H.auto('Capacidad', mm(mc.capacidad) + ' kg')}${H.auto('Elevación máxima con carga', mm(mc.elevacion) + ' mm')}
            ${H.auto('Ancho mínimo de pasillo', mm(mc.pasillo) + ' mm')}${H.auto('Radio de giro', mm(mc.giro) + ' mm')}</div><div class="sub">Se completó solo al elegir el montacargas. Limita el número de niveles.</div>` : ''}`
      : '<div class="sub">No aplica: carga manual sin montacargas.</div>'}
    </div>

    <div class="apartado">
      <h4><span class="num">4</span>Configuración estándar por nivel <span class="pill prio">Prioridad 2</span></h4>
      <div class="sub">${h.peso ? `${clase} · ${esc(unidadTxt)}` : 'Escribe el peso por nivel para filtrar.'} · Modo ${esc(par.modo.toLowerCase())}${par.modo === 'Simulación' ? ' (compara la carga objetivo; Ingeniería valida después)' : ' (solo configuraciones aprobadas por Ingeniería)'}</div>
      <div class="modulos">${evals.sort((a, b) => b.ok - a.ok).map(({ cfg: k, ok, pendiente, motivos, avisos, n }) => `
        <button type="button" class="mod ${h.config === k.codigo ? 'sel' : ''} ${ok ? '' : 'no'}" ${ok ? `data-act="elegirConfig" data-m="${esc(k.codigo)}"` : 'disabled'} aria-pressed="${h.config === k.codigo}">
          <b>${esc(k.codigo)}${h.config === k.codigo ? ' ✓' : ''} <small style="font-weight:500">${esc(k.familia)} · ${esc(k.clase)}</small></b>
          <small>${mm(k.capacidad)} kg/nivel · viga ${esc(k.viga)} de ${mm(k.largo)} mm · fondo ${mm(k.fondo)} mm</small>
          <small>Perfil ${esc(k.perfil)}${n != null && n > 0 ? ` · ${n} ${d.unidad === 'pallet' ? 'pallet(s)' : 'caja(s)'} por nivel` : ''}</small>
          ${pendiente && ok ? '<small style="color:var(--alerta)">Pendiente de validación técnica</small>' : ''}
          ${!ok ? `<small style="color:var(--error)">Bloqueada: ${esc(motivos.join('; '))}</small>` : ''}
          ${ok && avisos.length ? `<small style="color:var(--alerta)">⚠ ${esc(avisos.join('; '))}</small>` : ''}
        </button>`).join('')}</div>
      ${evals.length && !evals.some(e => e.ok) ? '<div class="alerta er"><span>!</span><div>Ninguna configuración estándar cumple. Revisa las medidas o el peso, o consulta con Ingeniería un diseño especial.</div></div>' : ''}
      ${cfg && apoyos.length ? `<div class="grid3"><label class="campo"><span>Superficie de apoyo por nivel</span><select id="h-apoyo" data-k="hoja.apoyo" data-rr>${opciones([
          ...apoyos.map(a => ({ v: a.tipo, l: `${a.tipo} · ${a.unidades} por nivel · ${a.dimension}${a.tipo === cfg.apoyo ? ' (de la configuración)' : ''}` })), { v: 'Sin superficie', l: 'Sin superficie de apoyo' }], h.apoyo || cfg.apoyo, 'Elegir…')}</select></label></div>` : ''}
      <div class="grid3">${H.siNo('nivelPiso', 'Nivel al piso')}${H.txt('nivelesCliente', 'Niveles que pide el cliente (referencia)', 'opcional', false, 'number')}
        ${H.auto('Niveles elevados posibles', nmax ? `hasta ${nmax.max}${nmax.limite ? ` <span class="sub">· limita la ${nmax.limite}</span>` : ''}` : 'elige configuración y completa la carga')}</div>
      <div class="sub">El número definitivo de niveles y la altura del marco los define Ingeniería y diseño.</div>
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
      ${h.requiereAcc === 'Sí' ? `<div class="sub">Solo elige cuáles. Las medidas y cantidades se calculan solas cuando Ingeniería define niveles y módulos.</div>
        <div class="acc-lista">${accs.map(a => `<label class="check acc"><input type="checkbox" data-k="hoja.accs.${a.id}" data-rr ${(h.accs || {})[a.id] ? 'checked' : ''}>
          <span><b>${esc(a.nombre)}</b><span class="sub">${a.regla === 'nivel' ? `${a.porUnidad} por nivel${cfg ? ` · ${mm(cfg.largo)} × ${mm(cfg.fondo)} mm` : ''}` : a.regla === 'marco' ? `${a.porUnidad} por marco` : 'cantidad según el diseño de Ingeniería'}</span></span></label>`).join('')}</div>` : ''}
    </div>

    <div class="apartado">
      <h4><span class="num">8</span>Colores y acabados <span class="pill prio">Prioridad 3</span></h4>
      <div class="grid3">${H.sel('colorPerfil', cat.colores.perfil, 'Color del perfil')}${H.sel('colorViga', cat.colores.viga, 'Color de la viga')}
        ${H.auto('Se aplica a', 'Perfil → marcos completos · Viga → vigas. Seguros, placas y anclajes van en su acabado estándar.')}</div>
    </div>` : ''}
  </fieldset>

  ${h.manipulacion ? `<fieldset ${editable ? '' : 'disabled'} class="cierre">
    <div class="card"><h3>Conformidad del cliente</h3>
      <p class="sub" style="margin:0">El cliente revisa la información y pulsa «Conforme». Queda como evidencia. La política de datos ya la aceptó en el formulario.</p>
      ${c.s.conforme ? `<div class="alerta ok"><span>✓</span><div>Conforme · ${fechaHora(c.s.conforme)}</div></div>` : `<button class="btn sec grande" data-act="conforme">Conforme</button>`}
    </div>
    <div class="card"><h3>Aprobación del asesor</h3>
      <p class="sub" style="margin:0">Aprueba la información y arma la lista de nivel.</p>
      ${c.s.realizada ? `<div class="alerta ok"><span>✓</span><div>Hoja realizada · ${fechaHora(c.s.realizada)}</div></div>` : `
        ${faltan.length ? `<div class="alerta al"><span>!</span><div><b>Faltan ${faltan.length} dato(s):</b><ul>${faltan.slice(0, 8).map(f => `<li>${esc(f)}</li>`).join('')}${faltan.length > 8 ? `<li>y ${faltan.length - 8} más…</li>` : ''}</ul></div></div>` : ''}
        <button class="btn grande" data-act="hojaRealizada" ${faltan.length ? 'disabled' : ''}>HOJA REALIZADA</button>`}
    </div>
  </fieldset>` : ''}`;
};

const cotDe = el => cot(el.closest('[data-cot]').dataset.cot);
ACC.elegirPallet = el => {
  const c = cotDe(el), h = c.hoja, p = DB.catalogo.pallets.find(x => x.nombre === el.value);
  h.palletTipo = el.value;
  // El ancho del pallet va al frente (pasillo) y el largo entra en la profundidad del rack
  if (p) { h.psLong = p.ancho; h.psProf = p.largo; h.psAlt = p.alto; }
  guardar(); render();
};
ACC.elegirCaja = el => {
  const c = cotDe(el), h = c.hoja, p = DB.catalogo.cajas.find(x => x.nombre === el.value);
  h.cajaTipo = el.value;
  if (p) { h.cjLong = p.largo; h.cjProf = p.ancho; h.cjAlt = p.alto; }
  guardar(); render();
};
ACC.elegirPeso = el => {
  const c = cotDe(el), h = c.hoja;
  if (el.value === 'otro') { h.pesoOtro = true; if (DB.catalogo.pesos[h.manipulacion === 'Pallet' ? 'Paletizado' : 'Manual'].includes(Number(h.peso))) h.peso = ''; }
  else { h.pesoOtro = false; h.peso = el.value === '' ? '' : Number(el.value); }
  guardar(); render();
};
ACC.elegirConfig = el => {
  const c = cotDe(el);
  c.hoja.config = el.dataset.m;
  c.hoja.apoyo = '';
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
  c.s.conforme = Date.now(); registrar(c, 'El cliente pulsó «Conforme» con la información del levantamiento', cliente(c.cli).contacto + ' (cliente)');
  guardar(); render();
};
ACC.hojaRealizada = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  if (faltantesHoja(c).length) return toast('El levantamiento está incompleto', 'Completa los datos marcados.', 'er');
  c.s.realizada = Date.now();
  c.hoja.clasificacion = clasificar(c.hoja.peso);
  registrar(c, `HOJA REALIZADA: levantamiento completo · configuración ${c.hoja.config}`);
  guardar(); ir(`cot/${c.id}/lista`);
  toast('Levantamiento completo', 'Revisa la lista de nivel y termínala para pasar a Ingeniería.');
};
