/* Catálogos editables: datos de la empresa (configuraciones, recetas, precios, holguras…).
   Un número vacío significa PENDIENTE (desconocido), no cero. */
const ESQ = {
  configs: { titulo: 'Configuraciones estándar por nivel', nota: 'Capacidad = carga objetivo para simular. «Aprobada» y «Cap. aprobada» las completa Ingeniería (modo operativo).', cols: [
    ['codigo', 'Código'], ['familia', 'Familia'], ['clase', 'Clase'], ['capacidad', 'kg/nivel', 'n'], ['capAprobada', 'Cap. aprobada', 'n'], ['aprobada', 'Aprobada', 'b'],
    ['largo', 'Largo viga', 'n'], ['alto', 'Alto ref. marco', 'n'], ['fondo', 'Fondo', 'n'], ['perfil', 'Perfil'], ['espMarco', 'Esp. marco', 'n'], ['viga', 'Viga'], ['espViga', 'Esp. viga'],
    ['refCarga', 'Ref. carga viga'], ['vigasNivel', 'Vigas/nivel', 'n'], ['extremosNivel', 'Extremos/nivel', 'n'], ['segurosNivel', 'Seguros/nivel', 'n'], ['apoyo', 'Apoyo']] },
  marcos: { titulo: 'Recetas por marco completo', nota: 'Cantidades por marco. Precio = marco completo. Vacío = pendiente.', cols: [
    ['perfil', 'Perfil'], ['alto', 'Alto', 'n'], ['fondo', 'Fondo', 'n'], ['esp', 'Esp.', 'n'], ['perfilIzq', 'Perfil izq.', 'n'], ['perfilDer', 'Perfil der.', 'n'], ['riostraH', 'Riostra horiz.', 'n'], ['riostraD', 'Riostra diag.', 'n'],
    ['baseRiostra', 'Base riostra', 'n'], ['soporteRiostra', 'Soporte riostra', 'n'], ['placaBase', 'Placa base', 'n'], ['pernos', 'Pernos', 'n'], ['tuercas', 'Tuercas', 'n'], ['anclajes', 'Anclajes', 'n'], ['precio', 'Precio USD', 'n'], ['fuente', 'Fuente']] },
  vigas: { titulo: 'Precios de vigas completas', nota: 'Una fila por referencia y largo (incluye sus extremos de conexión).', cols: [['viga', 'Viga'], ['largo', 'Largo mm', 'n'], ['precio', 'Precio USD', 'n']] },
  fijos: { titulo: 'Elementos fijos', nota: 'RP = paletizado · RM = manual. Seguros por nivel; placa base y anclaje por marco; kit por módulo.', cols: [['cod', 'Código'], ['descripcion', 'Descripción'], ['familia', 'Familia'], ['unidad', 'Unidad'], ['precio', 'Precio USD', 'n']] },
  apoyos: { titulo: 'Superficies de apoyo por nivel', nota: 'Según el grupo de viga, el largo y el fondo.', cols: [['grupo', 'Viga'], ['tipo', 'Tipo'], ['largo', 'Largo', 'n'], ['fondo', 'Fondo', 'n'], ['unidades', 'Unid./nivel', 'n'], ['dimension', 'Dimensión'], ['precio', 'Precio USD', 'n']] },
  pallets: { titulo: 'Pallets estándar', nota: 'mm. El ancho va al frente (pasillo) y el largo entra en la profundidad del rack.', cols: [['nombre', 'Nombre'], ['largo', 'Largo', 'n'], ['ancho', 'Ancho', 'n'], ['alto', 'Alto', 'n']] },
  cajas: { titulo: 'Cajas estándar', nota: 'mm y kg.', cols: [['nombre', 'Nombre'], ['largo', 'Largo', 'n'], ['ancho', 'Ancho', 'n'], ['alto', 'Alto', 'n'], ['peso', 'Peso típico', 'n']] },
  montacargas: { titulo: 'Montacargas', nota: 'mm y kg. Se completan solos en el levantamiento.', cols: [['codigo', 'Código'], ['tipo', 'Tipo'], ['modelo', 'Modelo'], ['capacidad', 'Capacidad kg', 'n'], ['elevacion', 'Elevación mm', 'n'], ['giro', 'Radio giro mm', 'n'], ['pasillo', 'Pasillo mín. mm', 'n']] },
  accesorios: { titulo: 'Accesorios', nota: 'Precio = fijo + USD/m² × área del nivel. Regla: nivel, marco o proyecto (cantidad de Ingeniería).', cols: [['id', 'Código'], ['nombre', 'Nombre'], ['fijo', 'Fijo USD', 'n'], ['m2', 'USD/m²', 'n'], ['familia', 'Familia'], ['regla', 'Regla'], ['porUnidad', 'Cant. por unidad', 'n']] },
  servicios: { titulo: 'Servicios', nota: 'SRV-FOS entra solo con ambiente especial. SRV-INS sugiere el precio de instalación al comité.', cols: [['id', 'Código'], ['nombre', 'Nombre'], ['unidad', 'Unidad'], ['precio', 'Precio USD', 'n']] }
};
const HOLG = { ci_RM: 'Manual · holgura entre cajas', ce_RM: 'Manual · holgura en cada extremo', cf_RM: 'Manual · holgura de fondo', cv_RM: 'Manual · holgura vertical por nivel', base_RM: 'Manual · altura del primer nivel', tope_RM: 'Manual · espacio sobre el último nivel', techo_RM: 'Manual · holgura al techo',
  ci_RP: 'Pallet · holgura entre pallets', ce_RP: 'Pallet · holgura en cada extremo', vol_RP: 'Pallet · voladizo máximo', cv_RP: 'Pallet · holgura vertical por nivel', base_RP: 'Pallet · altura del primer nivel', tope_RP: 'Pallet · espacio sobre el último nivel', techo_RP: 'Pallet · holgura a techo/cerchas',
  elev_extra: 'Elevación extra del montacargas', margen_cap: 'Margen de capacidad (%)' };
const puedeCat = () => ROL === 'gerente' || ROL === 'diseno';
window.CAT_ABIERTO = window.CAT_ABIERTO || {};

function pendientesCatalogo() {
  const cat = DB.catalogo, n = v => v == null || v === '';
  return [
    ...cat.vigas.filter(v => n(v.precio)).map(v => `Precio de la viga ${v.viga} de ${v.largo} mm`),
    ...cat.marcos.filter(m => n(m.precio)).map(m => `Precio del marco ${m.perfil} ${m.alto} × ${m.fondo}`),
    ...cat.marcos.filter(m => ['riostraH', 'riostraD', 'placaBase', 'pernos', 'anclajes'].some(k => n(m[k]))).map(m => `Receta del marco ${m.perfil} ${m.alto} × ${m.fondo}`),
    ...cat.configs.filter(c => n(c.segurosNivel)).map(c => `Seguros por nivel de ${c.codigo}`)
  ];
}

VISTAS.catalogos = () => {
  const cat = DB.catalogo, ed = puedeCat();
  const tabla = k => {
    const e = ESQ[k];
    return `<details class="card cat" ${window.CAT_ABIERTO[k] ? 'open' : ''} data-cat="${k}"><summary><b>${e.titulo}</b> <span class="sub">${cat[k].length} filas · ${e.nota}</span></summary>
      <fieldset ${ed ? '' : 'disabled'} style="margin-top:10px"><div class="tabla-scroll"><table class="t"><thead><tr>${e.cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${cat[k].map((r, i) => `<tr>${e.cols.map(([f, l, t]) => `<td>${
        t === 'b' ? `<input type="checkbox" ${r[f] ? 'checked' : ''} data-act-change="catSet" data-path="${k}.${i}.${f}" data-tipo="b" aria-label="${l}">`
        : `<input ${t === 'n' ? `type="number" step="any" class="cant ${r[f] == null || r[f] === '' ? 'pendiente' : ''}" placeholder="pendiente"` : 'class="txt-cat"'} value="${esc(r[f] ?? '')}" data-act-change="catSet" data-path="${k}.${i}.${f}" data-tipo="${t || 's'}" aria-label="${l}">`
      }</td>`).join('')}<td><button class="btn sec mini" data-act="catQuitar" data-k="${k}" data-i="${i}" aria-label="Quitar fila">×</button></td></tr>`).join('')}
      </tbody></table></div>
      <button class="btn sec mini" data-act="catAgregar" data-k="${k}" style="margin-top:8px">＋ Agregar fila</button></fieldset></details>`;
  };
  const lista = (path, l) => `<label class="campo"><span>${l}</span><input value="${esc((getPath(cat, path) || []).join(', '))}" data-act-change="catLista" data-path="${path}" ${path.startsWith('pesos') ? 'data-num="1"' : ''}></label>`;
  const p = cat.parametros, pend = pendientesCatalogo();
  const num = (path, l, step = 'any') => `<label class="campo"><span>${l}</span><input type="number" step="${step}" value="${esc(getPath(cat, path))}" data-act-change="catSet" data-path="${path}" data-tipo="n"></label>`;
  return { titulo: 'Catálogos', html: `
    <div class="alerta ${pend.length ? 'al' : 'ok'}"><span>${pend.length ? '!' : '✓'}</span><div>${pend.length
      ? `<b>${pend.length} dato(s) pendientes</b> que la empresa todavía no ha pasado. Mientras falten, las listas los muestran como «pendiente» y los totales suman solo lo conocido.<details><summary class="sub" style="cursor:pointer">Ver cuáles</summary><ul>${pend.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`
      : 'Catálogo completo.'}${ed ? '' : ' · Solo lectura: lo editan Ingeniería y diseño o Gerencia.'}</div></div>
    <div class="fila"><button class="btn sec" data-act="exportar">Exportar datos (JSON)</button>
      ${ed ? `<label class="btn sec">Importar datos (JSON)<input type="file" accept=".json" data-subir="importar" hidden></label>
      ${ROL === 'gerente' || MODO === 'local' ? `<button class="btn sec" data-act="restablecer">Cargar cotizaciones de ejemplo</button>
      <button class="btn sec" data-act="vaciar">Borrar cotizaciones y empezar en limpio</button>
      <button class="btn sec" data-act="catReiniciar">Volver al catálogo de los Excel</button>` : ''}` : ''}</div>
    <fieldset ${ed ? '' : 'disabled'} class="card"><h3>Selección y propuesta</h3>
      <div class="grid3">
        <label class="campo"><span>Modo de selección</span><select data-act-change="catSet" data-path="parametros.modo" data-tipo="s">${opciones(['Simulación', 'Operativo'], p.modo, 'Elegir…')}</select></label>
        ${num('parametros.iva', 'IVA %')}${num('parametros.meta', 'Estándar comercial (días)')}
        ${num('parametros.recordarDia', '«En riesgo» desde el día')}${num('parametros.escalarDia', '«Vencida» desde el día')}${num('parametros.diasNoEjecutada', 'Sin respuesta → No ejecutada (días)')}
        ${num('parametros.metaCumplimiento', 'Meta de cumplimiento %')}${num('parametros.lineaBase', 'Línea base (días)')}${num('parametros.lineaBaseCumplimiento', 'Línea base de cumplimiento %')}
      </div>
      <div class="sub" style="margin-top:8px">Simulación: las configuraciones se eligen por carga objetivo. Operativo: solo las aprobadas por Ingeniería y no deja emitir propuestas con datos pendientes.</div>
      <div class="grid2" style="margin-top:12px">
        <label class="campo"><span>Texto fijo de pago</span><textarea data-act-change="catSet" data-path="parametros.textoPago">${esc(p.textoPago)}</textarea></label>
        <label class="campo"><span>Texto fijo de garantía</span><textarea data-act-change="catSet" data-path="parametros.textoGarantia">${esc(p.textoGarantia)}</textarea></label>
      </div></fieldset>
    ${Object.keys(ESQ).map(tabla).join('')}
    <details class="card cat" ${window.CAT_ABIERTO.holguras ? 'open' : ''} data-cat="holguras"><summary><b>Holguras técnicas</b> <span class="sub">mm · se usan para validar dimensiones y alturas</span></summary>
      <fieldset ${ed ? '' : 'disabled'} style="margin-top:10px"><div class="grid3">${Object.entries(HOLG).map(([k, l]) => num('holguras.' + k, l)).join('')}</div></fieldset></details>
    <details class="card cat" ${window.CAT_ABIERTO.listas ? 'open' : ''} data-cat="listas"><summary><b>Listas desplegables</b> <span class="sub">separadas por comas</span></summary>
      <fieldset ${ed ? '' : 'disabled'} style="margin-top:10px"><div class="grid2">${lista('pesos.Paletizado', 'Pesos por nivel · paletizado (kg)')}${lista('pesos.Manual', 'Pesos por nivel · manual (kg)')}
      ${lista('colores.perfil', 'Colores del perfil')}${lista('colores.viga', 'Colores de la viga')}</div></fieldset></details>` };
};
document.addEventListener('toggle', e => { const k = e.target.dataset?.cat; if (k) window.CAT_ABIERTO[k] = e.target.open; }, true);

ACC.catSet = el => {
  if (el.dataset.tipo === "n" && el.value.trim() === "") { setPath(DB.catalogo, el.dataset.path, null); guardar(); render(); return toast("Marcado como pendiente"); }
  let v = el.dataset.tipo === 'b' ? el.checked : el.value;
  if (el.dataset.tipo === 'n') v = Number(String(v).replace(',', '.')) || 0;
  setPath(DB.catalogo, el.dataset.path, v); guardar(); el.classList.remove('pendiente'); toast('Catálogo actualizado');
};
ACC.catLista = el => {
  const vals = el.value.split(',').map(x => x.trim()).filter(Boolean).map(x => el.dataset.num ? Number(x) : x).filter(x => !el.dataset.num || x > 0);
  setPath(DB.catalogo, el.dataset.path, vals); guardar(); render(); toast('Lista actualizada');
};
ACC.catAgregar = el => {
  const k = el.dataset.k, fila = {};
  ESQ[k].cols.forEach(([f, , t]) => { fila[f] = t === 'n' ? null : t === 'b' ? false : ''; });
  DB.catalogo[k].push(fila); guardar(); render();
};
ACC.catQuitar = el => {
  const k = el.dataset.k, i = Number(el.dataset.i);
  if (!confirm('¿Quitar esta fila del catálogo?')) return;
  DB.catalogo[k].splice(i, 1); guardar(); render();
};
ACC.exportar = () => {
  const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `rackers-datos-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
ACC.importar = async el => {
  const f = el.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.cots || !d.catalogo) throw new Error('formato');
    if (!confirm('Esto reemplaza los datos actuales por los del archivo. ¿Continuar?')) return;
    if (MODO === 'nube') {
      DB = d; SNAP.cots = {}; SNAP.clientes = {}; SNAP.notifs = {}; SNAP.catalogo = '';
      await sincronizar();
    } else { DB = d; guardar(); }
    render(); toast('Datos importados');
  } catch (e) { toast('Archivo no válido', 'Debe ser un JSON exportado desde esta aplicación.', 'er'); }
};
async function reiniciar(conDemo) {
  const msg = conDemo
    ? 'Se BORRAN todas las cotizaciones y clientes actuales y se cargan cotizaciones de ejemplo. El catálogo se conserva. ¿Continuar?'
    : 'Se BORRAN todas las cotizaciones, clientes y avisos para empezar en limpio. El catálogo se conserva. No se puede deshacer. ¿Continuar?';
  if (!confirm(msg)) return;
  try { await restablecer(conDemo); ir('bandeja'); toast(conDemo ? 'Cotizaciones de ejemplo cargadas' : 'Listo: empezamos en limpio'); }
  catch (e) { toast('No se pudo completar', e.message || String(e), 'er'); }
}
ACC.restablecer = () => reiniciar(true);
ACC.vaciar = () => reiniciar(false);
ACC.catReiniciar = () => {
  if (!confirm('Se reemplaza el catálogo por el de los Excel (se pierden los precios que hayas escrito aquí). ¿Continuar?')) return;
  DB.catalogo = migrarCatalogo(null).cat; guardar(); render(); toast('Catálogo de los Excel cargado');
};
