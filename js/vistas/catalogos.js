/* Catálogos editables: aquí se cargan los datos reales de la empresa (módulos, precios, montacargas…). */
const ESQ = {
  modulos: { titulo: 'Módulos estándar', nota: 'Largo = viga (frente), alto = marco, fondo = marco. Capacidad en kg por nivel.', cols: [
    ['codigo', 'Código'], ['largo', 'Largo mm', 'n'], ['alto', 'Alto mm', 'n'], ['fondo', 'Fondo mm', 'n'], ['capacidad', 'kg/nivel', 'n'],
    ['perfil', 'Perfil'], ['viga', 'Viga'], ['marco', 'Comp. marco', 'comp'], ['vigaComp', 'Comp. viga', 'comp'], ['nivelesSugeridos', 'Niveles', 'n']] },
  componentes: { titulo: 'Componentes y precios', nota: 'Precios en USD sin IVA. Equivale a la base del Excel actual.', cols: [['id', 'Código'], ['nombre', 'Nombre'], ['medida', 'Medida'], ['precio', 'Precio', 'n']] },
  montacargas: { titulo: 'Montacargas estándar', nota: 'Medidas en metros; se completan solas en la hoja.', cols: [['tipo', 'Tipo'], ['giro', 'Giro m', 'n'], ['pasillo', 'Pasillo m', 'n'], ['operacion', 'Operación'], ['a', 'A m', 'n'], ['b', 'B m', 'n'], ['c', 'C m', 'n']] },
  accesorios: { titulo: 'Accesorios', nota: 'Precio por unidad × cantidad, sumado a la lista final.', cols: [['id', 'Código'], ['nombre', 'Nombre'], ['precio', 'Precio', 'n']] },
  servicios: { titulo: 'Servicios adicionales sugeridos', nota: 'El de código FOS (fosfato) entra solo cuando el ambiente no es temperatura ambiente.', cols: [['id', 'Código'], ['nombre', 'Nombre'], ['precio', 'Precio', 'n'], ['porModulo', 'Por módulo', 'b']] }
};
const puedeCat = () => ROL === 'gerente' || ROL === 'diseno';

VISTAS.catalogos = () => {
  const cat = DB.catalogo, ed = puedeCat();
  const tabla = k => {
    const e = ESQ[k];
    return `<div class="card"><h3>${e.titulo} <small>${e.nota}</small></h3>
      <fieldset ${ed ? '' : 'disabled'}><div class="tabla-scroll"><table class="t"><thead><tr>${e.cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${cat[k].map((r, i) => `<tr>${e.cols.map(([f, l, t]) => `<td>${
        t === 'b' ? `<input type="checkbox" ${r[f] ? 'checked' : ''} data-act-change="catSet" data-path="${k}.${i}.${f}" data-tipo="b" aria-label="${l}">`
        : t === 'comp' ? `<select data-act-change="catSet" data-path="${k}.${i}.${f}" aria-label="${l}" style="border:1px solid var(--border);border-radius:6px;padding:4px">${opciones(cat.componentes.map(x => ({ v: x.id, l: x.id })), r[f])}</select>`
        : `<input ${t === 'n' ? 'type="number" step="any" class="cant"' : 'style="border:1px solid var(--border);border-radius:6px;padding:4px 6px;width:100%;min-width:90px"'} value="${esc(r[f])}" data-act-change="catSet" data-path="${k}.${i}.${f}" data-tipo="${t || 's'}" aria-label="${l}">`
      }</td>`).join('')}<td><button class="btn sec mini" data-act="catQuitar" data-k="${k}" data-i="${i}" aria-label="Quitar fila">×</button></td></tr>`).join('')}
      </tbody></table></div>
      <button class="btn sec mini" data-act="catAgregar" data-k="${k}" style="margin-top:8px">＋ Agregar fila</button></fieldset></div>`;
  };
  const lista = (path, l) => `<label class="campo"><span>${l}</span><input value="${esc(getPath(cat, path).join(', '))}" data-act-change="catLista" data-path="${path}" ${path.startsWith('medidas') ? 'data-num="1"' : ''}></label>`;
  const p = cat.parametros;
  return { titulo: 'Catálogos', html: `
    <div class="alerta ${ed ? 'al' : 'in'}"><span>i</span><div>${ed ? 'Los catálogos traen <b>datos ilustrativos</b>. Reemplázalos por los reales de la empresa: los cambios se usan de inmediato en hojas y listas nuevas.' : 'Solo lectura: los editan Ingeniería y diseño o Gerencia.'}</div></div>
    <div class="fila"><button class="btn sec" data-act="exportar">Exportar datos (JSON)</button>
      ${ed ? `<label class="btn sec">Importar datos (JSON)<input type="file" accept=".json" data-subir="importar" hidden></label>
      ${ROL === 'gerente' || MODO === 'local' ? `<button class="btn sec" data-act="restablecer">Cargar cotizaciones de ejemplo</button>
      <button class="btn sec" data-act="vaciar">Borrar cotizaciones y empezar en limpio</button>` : ''}` : ''}</div>
    ${tabla('modulos')}${tabla('componentes')}${tabla('montacargas')}${tabla('accesorios')}${tabla('servicios')}
    <fieldset ${ed ? '' : 'disabled'} class="card"><h3>Listas desplegables <small>separadas por comas · medidas en mm</small></h3>
      <div class="grid2">${lista('medidas.palletAltura', 'Pallet · altura sin carga')}${lista('medidas.cargaAltura', 'Pallet con carga · altura')}
      ${lista('medidas.palletLongitud', 'Pallet · longitud')}${lista('medidas.palletProfundidad', 'Pallet · profundidad')}
      ${lista('medidas.cajaAltura', 'Caja · altura')}${lista('medidas.cajaLongitud', 'Caja · longitud')}${lista('medidas.cajaProfundidad', 'Caja · profundidad')}
      ${lista('colores.perfil', 'Colores del perfil')}${lista('colores.viga', 'Colores de la viga')}</div></fieldset>
    <fieldset ${ed ? '' : 'disabled'} class="card"><h3>Parámetros de la propuesta</h3>
      <div class="grid3">
        <label class="campo"><span>IVA %</span><input type="number" value="${p.iva}" data-act-change="catSet" data-path="parametros.iva" data-tipo="n"></label>
        <label class="campo"><span>Meta de días</span><input type="number" step="0.1" value="${p.meta}" data-act-change="catSet" data-path="parametros.meta" data-tipo="n"></label>
        <label class="campo"><span>Línea base (días)</span><input type="number" step="0.01" value="${p.lineaBase}" data-act-change="catSet" data-path="parametros.lineaBase" data-tipo="n"></label>
      </div>
      <div class="grid2" style="margin-top:12px">
        <label class="campo"><span>Texto fijo de pago</span><textarea data-act-change="catSet" data-path="parametros.textoPago">${esc(p.textoPago)}</textarea></label>
        <label class="campo"><span>Texto fijo de garantía</span><textarea data-act-change="catSet" data-path="parametros.textoGarantia">${esc(p.textoGarantia)}</textarea></label>
      </div></fieldset>` };
};

ACC.catSet = el => {
  let v = el.dataset.tipo === 'b' ? el.checked : el.value;
  if (el.dataset.tipo === 'n') v = Number(String(v).replace(',', '.')) || 0;
  setPath(DB.catalogo, el.dataset.path, v); guardar(); toast('Catálogo actualizado');
};
ACC.catLista = el => {
  const vals = el.value.split(',').map(x => x.trim()).filter(Boolean).map(x => el.dataset.num ? Number(x) : x).filter(x => !el.dataset.num || x > 0);
  setPath(DB.catalogo, el.dataset.path, vals); guardar(); render(); toast('Lista actualizada');
};
ACC.catAgregar = el => {
  const k = el.dataset.k, fila = {};
  ESQ[k].cols.forEach(([f, , t]) => { fila[f] = t === 'n' ? 0 : t === 'b' ? false : ''; });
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
