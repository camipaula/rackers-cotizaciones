/* Expediente de una cotización: todo en un solo lugar, atado al código COT. Se abre en la etapa que toca. */
const TABS = [
  ['resumen', 'Resumen'], ['hoja', 'Levantamiento'], ['lista', 'Lista de nivel'], ['plano', 'Diseño y plano'],
  ['respaldo', 'Respaldo'], ['final', 'Lista final'], ['propuesta', 'Propuesta'], ['historial', 'Historial']
];
window.AG = {};

VISTAS.cot = (id, tab) => {
  const c = cot(id);
  if (!c) return { titulo: 'No encontrada', html: `<div class="vacio">No existe la cotización ${esc(id)}. <a href="#/bandeja">Volver</a></div>` };
  const actual = etapaActual(c);
  tab = tab || (actual ? actual.tab : 'propuesta');
  const cl = cliente(c.cli) || { razon: '—' }, sg = siguiente(c), p = plazo(c);
  const pasos = PROCESOS.map(pr => `<a href="#/cot/${esc(c.id)}/${pr.tab}" class="paso ${procesoHecho(c, pr.n) ? 'hecho' : actual === pr ? 'actual' : ''} ${pr.tab === tab ? 'sel' : ''}">
      <b>ETAPA ${pr.n}</b>${esc(pr.nombre)}</a>`).join('');
  const cuerpo = (VISTAS['tab_' + tab] || VISTAS.tab_resumen)(c);
  return { titulo: `Expediente ${c.id}`, html: `
    <div class="cabexp" data-cot="${esc(c.id)}">
      <div class="tit"><a href="#/bandeja" class="sub">← Bandeja</a></div>
      <div class="tit"><h2>${esc(c.id)} · ${esc(cl.razon)}</h2>
        <span class="pill pr">${esc(estado(c))}</span>${pillDias(c)}
        ${ambienteEspecial(c) ? `<span class="pill al">Ambiente ${esc(c.form.ambiente.toLowerCase())} · fosfato</span>` : ''}</div>
      <div class="sub">${esc(cl.id)} · ${esc(cl.contacto)} · ${esc(cl.ciudad)} · Asesor: ${esc(c.asesor || 'sin asignar')}${sg.rol ? ` · <b>Siguiente:</b> ${esc(sg.texto)} (${esc(USUARIOS[sg.rol].corto)})` : ''}</div>
      <div class="pasos">${pasos}</div>
      <nav class="tabs" aria-label="Secciones del expediente">${TABS.map(([k, l]) => `<a href="#/cot/${esc(c.id)}/${k}" class="${k === tab ? 'act' : ''}">${l}</a>`).join('')}</nav>
    </div>
    <div data-cot="${esc(c.id)}" style="display:grid;gap:16px">${cuerpo}</div>` };
};

function bloqueado(txt) { return `<div class="card vacio">🔒 ${txt}</div>`; }
function esMiAsesor(c) { return ROL === 'asesor' && c.asesor === usuario().nombre; }

VISTAS.tab_resumen = c => {
  const cl = cliente(c.cli) || {}, f = c.form;
  let agenda = '';
  if (!c.asesor) {
    agenda = `<div class="card"><h3>Asignación</h3><p class="sub">Nadie ha tomado esta solicitud.</p>${ROL === 'asesor' ? `<button class="btn" data-act="tomar" data-id="${esc(c.id)}">Tomar solicitud</button>` : ''}</div>`;
  } else if (esMiAsesor(c) && !c.s.enProceso) {
    const elegido = window.AG[c.id];
    agenda = `<div class="card"><h3>${c.visita ? 'Visita agendada · ' + fechaHora(c.visita.ts) : 'Agendar visita'} <small>toca un horario libre · los ocupados están bloqueados</small></h3>
      ${calendarioSemana({ asesor: c.asesor, cotId: c.id, clave: 'cot-' + c.id, elegir: true })}
      <div class="fila" style="margin-top:12px">
        ${elegido ? `<button class="btn" data-act="agendar">${c.visita ? 'Reprogramar' : 'Agendar'} visita · ${fechaHora(elegido)}</button>` : `<span class="sub">${c.visita ? 'Para reprogramar, elige otro horario libre.' : 'Elige un horario libre en el calendario.'}</span>`}
      </div>
      ${c.visita ? `<div style="margin-top:14px" class="fila"><button class="btn ok grande" data-act="enProceso">▶ En proceso · iniciar levantamiento</button><span class="sub">La fecha del levantamiento se registra al pulsar este botón.</span></div>` : ''}
    </div>`;
  } else if (c.visita) {
    agenda = `<div class="card"><h3>Visita</h3><div class="det"><span>Fecha</span><b>${fechaHora(c.visita.ts)}</b><span>Levantamiento</span><b>${c.s.enProceso ? fechaHora(c.s.enProceso) : 'pendiente'}</b></div></div>`;
  }
  return `
    ${ambienteEspecial(c) ? `<div class="alerta al"><span>⚠</span><div><b>Ambiente ${esc(f.ambiente.toLowerCase())}${f.ambienteDetalle ? ' (' + esc(f.ambienteDetalle) + ')' : ''}:</b> paso extra de preparación del metal (fosfato). Se suma solo a la propuesta.</div></div>` : ''}
    ${agenda}
    <div class="grid2">
      <div class="card"><h3>Cliente <small>${esc(cl.id)} · del formulario</small></h3>
        <div class="det"><span>Razón social</span><b>${esc(cl.razon)}</b><span>RUC / cédula</span><span style="color:var(--text)">${esc(cl.ruc)}</span>
        <span>Contacto</span><span style="color:var(--text)">${esc(cl.contacto)} · ${esc(cl.cargo)}</span><span>Teléfono</span><span style="color:var(--text)">${esc(cl.telefono)}</span>
        <span>Correo</span><span style="color:var(--text)">${esc(cl.correo)}</span><span>Ciudad</span><span style="color:var(--text)">${esc(cl.ciudad)}</span>
        <span>Dirección</span><span style="color:var(--text)">${esc(cl.direccion)}</span></div></div>
      <div class="card"><h3>Proyecto <small>del formulario</small></h3>
        <div class="det"><span>Alcance</span><b>${esc(f.alcance)}${f.alcanceDetalle ? ' · ' + esc(f.alcanceDetalle) : ''}</b>
        <span>Edificación</span><b>${esc(f.edificacion)}${f.edificacionDetalle ? ' · ' + esc(f.edificacionDetalle) : ''}</b>
        <span>Ambiente</span><b>${esc(f.ambiente)}</b>
        <span>Política de datos</span><span style="color:var(--ok);font-weight:600">Aceptada ${fecha(f.politica)}</span>
        <span>Recibida</span><span style="color:var(--text)">${fechaHora(c.s.recibida)}</span></div></div>
    </div>`;
};

function miniArchivo(a, borrar) {
  const ext = (a.nombre.split('.').pop() || '').toUpperCase();
  const img = /^image\//.test(a.tipo || '') || /\.(jpe?g|png|webp|gif|heic)$/i.test(a.nombre);
  return `<div class="adj"><div class="min" ${a.id ? `data-min="${esc(a.id)}"` : ''} ${img ? 'data-img="1"' : ''}>${esc(ext)}</div>
    <div class="nom" title="${esc(a.nombre)}">${a.id ? `<a href="#" data-act="verArchivo" data-id="${esc(a.id)}">${esc(a.nombre)}</a>` : esc(a.nombre) + (a.demo ? ' (demo)' : '')}</div>
    ${borrar ? `<button data-act="${borrar}" data-id="${esc(a.id || a.nombre)}" aria-label="Quitar ${esc(a.nombre)}">×</button>` : ''}</div>`;
}
ACC.verArchivo = async (el, e) => {
  e.preventDefault();
  const w = window.open('', '_blank');   // se abre antes de esperar, para que el navegador no la bloquee
  const d = await Archivos.leer(el.dataset.id);
  if (!d) { w?.close(); return toast('Archivo no disponible', 'No se encontró el archivo.', 'er'); }
  if (!w) return;
  if (d.startsWith('data:')) w.document.write(`<title>Archivo</title><iframe src="${d}" style="border:0;position:fixed;inset:0;width:100%;height:100%"></iframe>`);
  else w.location.href = d;
};

/* ---------- Agendamiento ---------- */
ACC.elegirSlot = el => { const id = el.closest('[data-cot]').dataset.cot; window.AG[id] = Number(el.dataset.ts); render(); };
ACC.slotOcupado = () => toast('Horario no disponible', 'Seleccione otra hora.', 'er');
ACC.agendar = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot), ts = window.AG[c.id];
  if (!ts) return toast('Elige un horario', '', 'al');
  if (ts < Date.now()) return toast('Esa hora ya pasó', 'Seleccione otra hora.', 'al');
  const choque = cruces(c.asesor, ts, c.id);
  if (choque.length) return toast('Horario no disponible', `Seleccione otra hora. Choca con ${choque[0].id} a las ${hora(choque[0].visita.ts)}.`, 'er');
  const re = !!c.visita;
  c.visita = { ts }; c.s.visita = Date.now();
  registrar(c, `${re ? 'Visita reprogramada' : 'Visita agendada'} para ${fechaHora(ts)} · confirmación al cliente y al asesor`);
  notificar('asesor', `Visita ${c.id} · ${fechaHora(ts)}`, `${cliente(c.cli).razon} · ${cliente(c.cli).direccion || ''}`, c.id, ['correo']);
  delete window.AG[c.id];
  guardar(); render();
  toast(`Visita agendada · ${fechaHora(ts)}`, 'Quedó en tu agenda.');
};
ACC.enProceso = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  c.s.enProceso = Date.now();
  registrar(c, 'Levantamiento iniciado («En proceso»)');
  guardar(); ir(`cot/${c.id}/hoja`);
};

VISTAS.tab_historial = c => `<div class="card"><h3>Historial del expediente <small>quién hizo qué y cuándo</small></h3>
  <div class="hist">${[...c.hist].reverse().map(h => `<div class="it"><div class="av">${iniciales(h.quien)}</div><div><b>${esc(h.texto)}</b><div class="sub">${esc(h.quien)}</div></div><span class="sub">${fechaHora(h.ts)}</span></div>`).join('')}</div></div>`;
