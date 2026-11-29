/* Expediente de una cotización: todo en un solo lugar, atado al código COT. */
const TABS = [
  ['resumen', 'Resumen'], ['hoja', 'Hoja de requisitos'], ['lista', 'Lista del módulo'], ['plano', 'Plano'],
  ['respaldo', 'Respaldo'], ['final', 'Lista final'], ['propuesta', 'Propuesta'], ['historial', 'Historial']
];
window.AG = {};

VISTAS.cot = (id, tab = 'resumen') => {
  const c = cot(id);
  if (!c) return { titulo: 'No encontrada', html: `<div class="vacio">No existe la cotización ${esc(id)}. <a href="#/bandeja">Volver</a></div>` };
  const cl = cliente(c.cli), sg = siguiente(c), p = plazo(c);
  const actual = PROCESOS.find(pr => !procesoHecho(c, pr.n));
  const pasos = PROCESOS.map(pr => `<a href="#/cot/${esc(c.id)}/${pr.tab}" class="paso ${procesoHecho(c, pr.n) ? 'hecho' : actual === pr ? 'actual' : ''} ${pr.tab === tab ? 'sel' : ''}">
      <b>PROCESO ${pr.n}</b>${esc(pr.nombre)}</a>`).join('');
  const cuerpo = (VISTAS['tab_' + tab] || VISTAS.tab_resumen)(c);
  return { titulo: `Expediente ${c.id}`, html: `
    <div class="cabexp" data-cot="${esc(c.id)}">
      <div class="tit"><a href="#/bandeja" class="sub">← Bandeja</a></div>
      <div class="tit"><h2>${esc(c.id)} · ${esc(cl.razon)}</h2>
        <span class="pill pr">${esc(estado(c))}</span><span class="pill ${p.cls}">${num1(diasAbierta(c))} días · ${p.txt.toLowerCase()}</span>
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
  const cl = cliente(c.cli), f = c.form;
  let agenda = '';
  if (!c.asesor) {
    agenda = `<div class="card"><h3>Asignación</h3><p class="sub">Nadie ha tomado esta solicitud.</p>${ROL === 'asesor' ? `<button class="btn" data-act="tomar" data-id="${esc(c.id)}">Tomar solicitud</button>` : ''}</div>`;
  } else if (esMiAsesor(c) && !c.s.enProceso) {
    const dias = diasHabiles(6).slice(c.visita ? 0 : 0);
    const horas = []; for (let h = 8; h <= 16; h++) { horas.push(`${String(h).padStart(2, '0')}:00`); if (h < 16) horas.push(`${String(h).padStart(2, '0')}:30`); }
    const ag = window.AG[c.id] || {};
    const ocup = dias.map(d => DB.cots.filter(x => x.asesor === c.asesor && x.visita && x.id !== c.id && new Date(x.visita.ts).toDateString() === d.toDateString()));
    const di = ag.dia != null ? Number(ag.dia) : null;
    agenda = `<div class="card"><h3>${c.visita ? 'Visita agendada · ' + fechaHora(c.visita.ts) : 'Agendar visita'} <small>sin cruces con otras visitas</small></h3>
      <div class="grid3" data-obj="AGX">
        <label class="campo"><span>Día</span><select id="ag-dia" data-act-change="agDia">${opciones(dias.map((d, i) => ({ v: i, l: `${DIAS_C[d.getDay()]} ${d.getDate()} ${MESES_C[d.getMonth()]}${ocup[i].length ? ` · ${ocup[i].length} visita(s)` : ''}` })), ag.dia)}</select></label>
        <label class="campo"><span>Hora</span><select id="ag-hora" data-act-change="agHora">${opciones(horas, ag.hora)}</select></label>
        <div class="campo"><span>&nbsp;</span><button class="btn" data-act="agendar">${c.visita ? 'Reprogramar' : 'Agendar visita'}</button></div>
      </div>
      ${di != null && ocup[di].length ? `<p class="sub" style="margin:10px 0 0">Ese día ya tienes: ${ocup[di].map(x => `${hora(x.visita.ts)} ${esc(cliente(x.cli).razon)}`).join(' · ')}</p>` : ''}
      ${c.visita ? `<div style="margin-top:14px" class="fila"><button class="btn ok grande" data-act="enProceso">▶ En proceso · iniciar levantamiento</button><span class="sub">La fecha de levantamiento se registra al pulsar este botón.</span></div>` : ''}
    </div>`;
  } else if (c.visita) {
    agenda = `<div class="card"><h3>Visita</h3><div class="det"><span>Fecha</span><b>${fechaHora(c.visita.ts)}</b><span>Levantamiento</span><b>${c.s.enProceso ? fechaHora(c.s.enProceso) : 'pendiente'}</b></div></div>`;
  }
  const archivos = [...(c.layout || []), ...(c.anexos || []), ...(c.plano?.archivo ? [c.plano.archivo] : [])];
  return `
    ${ambienteEspecial(c) ? `<div class="alerta al"><span>⚠</span><div><b>Ambiente ${esc(f.ambiente.toLowerCase())}${f.ambienteDetalle ? ' (' + esc(f.ambienteDetalle) + ')' : ''}:</b> paso extra de preparación del metal (fosfato). Se suma solo a la propuesta.</div></div>` : ''}
    ${agenda}
    <div class="grid2">
      <div class="card"><h3>Cliente <small>${esc(cl.id)} · del formulario</small></h3>
        <div class="det"><span>Razón social</span><b>${esc(cl.razon)}</b><span>RUC</span><span style="color:var(--text)">${esc(cl.ruc)}</span>
        <span>Contacto</span><span style="color:var(--text)">${esc(cl.contacto)} · ${esc(cl.cargo)}</span><span>Teléfono</span><span style="color:var(--text)">${esc(cl.telefono)}</span>
        <span>Correo</span><span style="color:var(--text)">${esc(cl.correo)}</span><span>Ciudad</span><span style="color:var(--text)">${esc(cl.ciudad)}</span>
        <span>Dirección</span><span style="color:var(--text)">${esc(cl.direccion)}</span></div></div>
      <div class="card"><h3>Proyecto <small>del formulario</small></h3>
        <div class="det"><span>Alcance</span><b>${esc(f.alcance)}${f.alcanceDetalle ? ' · ' + esc(f.alcanceDetalle) : ''}</b>
        <span>Edificación</span><b>${esc(f.edificacion)}${f.edificacionDetalle ? ' · ' + esc(f.edificacionDetalle) : ''}</b>
        <span>Ambiente</span><b>${esc(f.ambiente)}</b>
        <span>Política de datos</span><span style="color:var(--ok);font-weight:600">Aceptada ${fecha(f.politica)}</span>
        <span>Recibida</span><span style="color:var(--text)">${fechaHora(c.s.recibida)}</span></div></div>
    </div>
    <div class="card"><h3>Archivos del expediente <small>${archivos.length}</small></h3>
      ${archivos.length ? `<div class="adjuntos">${archivos.map(miniArchivo).join('')}</div>` : '<div class="sub">Aún no hay archivos.</div>'}</div>`;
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

ACC.agDia = el => { const id = el.closest('[data-cot]').dataset.cot; window.AG[id] = { ...(window.AG[id] || {}), dia: el.value }; render(); };
ACC.agHora = el => { const id = el.closest('[data-cot]').dataset.cot; window.AG[id] = { ...(window.AG[id] || {}), hora: el.value }; };
ACC.agendar = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot), ag = window.AG[c.id] || {};
  if (ag.dia == null || ag.dia === '' || !ag.hora) return toast('Elige día y hora', '', 'al');
  const d = diasHabiles(6)[Number(ag.dia)]; const [h, m] = ag.hora.split(':').map(Number); d.setHours(h, m, 0, 0);
  if (d.getTime() < Date.now()) return toast('Esa hora ya pasó', 'Elige otra hora.', 'al');
  const choque = cruces(c.asesor, d.getTime(), c.id);
  if (choque.length) return toast('Cruce con otra visita', `${choque[0].id} · ${cliente(choque[0].cli).razon} a las ${hora(choque[0].visita.ts)}. Deja al menos 2 horas.`, 'er');
  const re = !!c.visita;
  c.visita = { ts: d.getTime() }; c.s.visita = Date.now();
  registrar(c, `${re ? 'Visita reprogramada' : 'Visita agendada'} para ${fechaHora(d.getTime())} · evento en Teams, confirmación y recordatorio al cliente`);
  notificar('asesor', `Visita ${c.id} · ${fechaHora(d.getTime())}`, `${cliente(c.cli).razon} · evento creado en Teams`, c.id, ['teams']);
  delete window.AG[c.id];
  guardar(); render();
  toast(`Visita agendada · ${fechaHora(d.getTime())}`, 'Evento en Teams · confirmación y recordatorio al cliente');
};
ACC.enProceso = el => {
  const c = cot(el.closest('[data-cot]').dataset.cot);
  c.s.enProceso = Date.now();
  registrar(c, 'Levantamiento iniciado («En proceso»): se registró la fecha de levantamiento');
  guardar(); ir(`cot/${c.id}/hoja`);
};

VISTAS.tab_historial = c => `<div class="card"><h3>Historial del expediente <small>quién hizo qué y cuándo</small></h3>
  <div class="hist">${[...c.hist].reverse().map(h => `<div class="it"><div class="av">${iniciales(h.quien)}</div><div><b>${esc(h.texto)}</b><div class="sub">${esc(h.quien)}</div></div><span class="sub">${fechaHora(h.ts)}</span></div>`).join('')}</div></div>`;
