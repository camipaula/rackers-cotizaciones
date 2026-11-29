/* Bandejas por rol y agenda del asesor. */
function filaCot(c, accion = true) {
  const cl = cliente(c.cli), p = plazo(c), sg = siguiente(c);
  return `<tr class="clic" data-act="ir" data-ir="cot/${esc(c.id)}">
    <td><b>${esc(c.id)}</b><div class="sub">${esc(cl.razon)}</div></td>
    <td><span class="pill pr">${esc(estado(c))}</span>${ambienteEspecial(c) ? ' <span class="pill al" title="Ambiente especial">fosfato</span>' : ''}</td>
    ${accion ? `<td>${esc(sg.texto)}</td>` : ''}
    <td class="n">${num1(diasAbierta(c))} d</td>
    <td><span class="pill ${p.cls}">${p.txt}</span></td>
  </tr>`;
}
function tablaCots(lista, vacio, accion = true) {
  if (!lista.length) return `<div class="vacio">${vacio}</div>`;
  return `<div class="tabla-scroll"><table class="t"><thead><tr><th>N°</th><th>Estado</th>${accion ? '<th>Siguiente paso</th>' : ''}<th class="n">Días</th><th>Plazo</th></tr></thead>
    <tbody>${lista.map(c => filaCot(c, accion)).join('')}</tbody></table></div>`;
}
const porDias = (a, b) => diasAbierta(b) - diasAbierta(a);

VISTAS.bandeja = () => {
  const yo = usuario().nombre;
  if (ROL === 'asesor') {
    const nuevas = DB.cots.filter(c => !c.asesor).sort(porDias);
    const mias = DB.cots.filter(c => c.asesor === yo && !c.s.enviada).sort(porDias);
    const enviadas = DB.cots.filter(c => c.asesor === yo && c.s.enviada).sort((a, b) => b.s.enviada - a.s.enviada).slice(0, 5);
    return { titulo: 'Bandeja del asesor', html: `
      <div class="fila entre"><div><h2 style="font-size:20px">Hola, ${esc(yo.split(' ')[0])}</h2><div class="sub">Solicitudes nuevas y tus cotizaciones abiertas</div></div>
        <a class="btn sec" href="#/solicitar">Abrir el formulario del cliente</a></div>
      <div class="card"><h3>Solicitudes nuevas <small>sin asesor · llegan del formulario con su código</small></h3>
        ${nuevas.length ? `<table class="t"><thead><tr><th>N°</th><th>Cliente</th><th>Proyecto</th><th>Recibida</th><th></th></tr></thead><tbody>
        ${nuevas.map(c => { const cl = cliente(c.cli); return `<tr><td><b>${esc(c.id)}</b><div class="sub">${esc(cl.id)}</div></td><td>${esc(cl.razon)}<div class="sub">${esc(cl.contacto)} · ${esc(cl.ciudad)}</div></td>
          <td>${esc(c.form.alcance)} · ${esc(c.form.edificacion)}<div class="sub">${esc(c.form.ambiente)}${ambienteEspecial(c) ? ' · <b style="color:var(--alerta)">fosfato</b>' : ''}</div></td>
          <td>${hace(c.s.recibida)}</td><td class="n"><button class="btn mini" data-act="tomar" data-id="${esc(c.id)}">Tomar solicitud</button></td></tr>`; }).join('')}
        </tbody></table>` : '<div class="vacio">No hay solicitudes nuevas. Cuando un cliente llene el formulario, aparecerá aquí y te llegará un aviso.</div>'}
      </div>
      <div class="card"><h3>Mis cotizaciones abiertas <small>${mias.length}</small></h3>${tablaCots(mias, 'No tienes cotizaciones abiertas.')}</div>
      <div class="card"><h3>Propuestas enviadas recientes</h3>${tablaCots(enviadas, 'Todavía no hay propuestas enviadas.', false)}</div>` };
  }
  if (ROL === 'diseno') {
    const plano = DB.cots.filter(c => estado(c) === 'Lista del módulo terminada').sort(porDias);
    const enComite = DB.cots.filter(c => estado(c) === 'Plano en aprobación').sort(porDias);
    const finales = DB.cots.filter(c => c.s.gerente && !c.s.enviada).sort(porDias);
    const proximas = DB.cots.filter(c => !c.s.realizada || !c.s.listaModulo).filter(c => c.s.enProceso).sort(porDias);
    return { titulo: 'Bandeja de Ingeniería y diseño', html: `
      <div class="card"><h3>Esperando plano <small>la hoja y la lista del módulo están terminadas</small></h3>${tablaCots(plano, 'No hay planos pendientes.')}</div>
      <div class="card"><h3>Lista final y propuesta <small>el comité ya respaldó · se hacen en paralelo</small></h3>${tablaCots(finales, 'No hay listas finales ni propuestas pendientes.')}</div>
      <div class="card"><h3>En el comité <small>esperando respaldo</small></h3>${tablaCots(enComite, 'Nada en el comité.')}</div>
      <div class="card"><h3>Próximas <small>el asesor está levantando requisitos</small></h3>${tablaCots(proximas, 'Nada en levantamiento.')}</div>` };
  }
  if (ROL === 'jefe' || ROL === 'gerente') {
    const mias = pendientesDe(ROL).sort(porDias);
    const otras = DB.cots.filter(c => c.s.plano && !c.s.gerente && !mias.includes(c));
    const recientes = DB.cots.filter(c => c.s.gerente).sort((a, b) => b.s.gerente - a.s.gerente).slice(0, 6);
    return { titulo: 'Respaldos del comité de proyectos', html: `
      <div class="alerta in"><span>i</span><div>El comité ya no devuelve planos: <b>fija los tiempos de entrega e instalación y respalda el proyecto</b>. Primero aprueba el jefe de planta y después el gerente.</div></div>
      <div class="card"><h3>Esperan tu aprobación <small>${ROL === 'jefe' ? 'como jefe de planta' : 'como gerente'}</small></h3>${tablaCots(mias, 'No hay respaldos pendientes para ti.')}</div>
      ${otras.length ? `<div class="card"><h3>En el comité, esperando a ${ROL === 'jefe' ? 'gerencia' : 'jefe de planta'}</h3>${tablaCots(otras, '')}</div>` : ''}
      <div class="card"><h3>Respaldados recientemente</h3>
        ${recientes.length ? `<div class="hist">${recientes.map(c => `<a class="it" href="#/cot/${esc(c.id)}" style="text-decoration:none;color:inherit"><div class="av">${iniciales(USUARIOS.gerente.nombre)}</div>
          <div><b>${esc(c.id)} · ${esc(cliente(c.cli).razon)}</b><div class="sub">Entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d</div></div><span class="sub">${hace(c.s.gerente)}</span></a>`).join('')}</div>` : '<div class="vacio">Aún no hay proyectos respaldados.</div>'}
      </div>` };
  }
  return { titulo: 'Bandeja', html: '<div class="vacio">Elige un rol arriba a la derecha.</div>' };
};

ACC.tomar = el => {
  const c = cot(el.dataset.id);
  c.asesor = usuario().nombre; c.s.asignada = Date.now();
  registrar(c, 'Tomó la solicitud');
  guardar(); ir('cot/' + c.id);
  toast(`${c.id} asignada a ti`, 'Ahora agenda la visita con el cliente.');
};

/* ---------- Agenda ---------- */
VISTAS.agenda = () => {
  const yo = usuario().nombre;
  const dias = diasHabiles(5);
  const visitas = DB.cots.filter(c => c.asesor === yo && c.visita);
  const sinAgendar = DB.cots.filter(c => c.asesor === yo && !c.visita);
  return { titulo: 'Agenda de visitas', html: `
    <div class="sub">Disponibilidad de ${esc(yo)} · próximos 5 días hábiles. El aplicativo no deja agendar dos visitas con menos de 2 horas entre ellas.</div>
    <div class="semana">${dias.map(d => {
      const ini = d.getTime(), fin = ini + DIA_MS;
      const del = visitas.filter(c => c.visita.ts >= ini && c.visita.ts < fin).sort((a, b) => a.visita.ts - b.visita.ts);
      return `<div class="dia"><h4>${DIAS_C[d.getDay()]} ${d.getDate()} ${MESES_C[d.getMonth()]}</h4>
        ${del.map(c => `<a class="slot" href="#/cot/${esc(c.id)}"><b>${hora(c.visita.ts)} · ${esc(cliente(c.cli).razon)}</b><span class="sub">${esc(c.id)} · ${esc(cliente(c.cli).ciudad)}</span></a>`).join('') || '<span class="sub">Libre</span>'}
      </div>`; }).join('')}</div>
    <div class="card"><h3>Por agendar</h3>${tablaCots(sinAgendar, 'Todas tus solicitudes tienen visita.')}</div>` };
};
