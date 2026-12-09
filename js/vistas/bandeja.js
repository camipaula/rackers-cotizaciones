/* Bandejas por rol, calendario semanal de visitas y agenda del asesor. */

// Días transcurridos con color: verde en plazo, amarillo en riesgo (día 4), rojo vencida (día 6)
function pillDias(c) {
  const d = diasAbierta(c), p = plazo(c), meta = DB.catalogo.parametros.meta;
  return `<span class="dias ${p.cls}" title="${esc(p.txt)}"><span class="barrita"><i style="width:${Math.min(100, d / meta * 100)}%"></i></span><b>${num1(d)} d</b><span>${esc(p.txt)}</span></span>`;
}
function otrasAbiertas(c) { return DB.cots.filter(x => x.cli === c.cli && x.id !== c.id && !x.s.enviada); }

function filaCot(c, accion = true) {
  const cl = cliente(c.cli) || { razon: '—' }, sg = siguiente(c);
  return `<tr class="clic" data-act="ir" data-ir="cot/${esc(c.id)}">
    <td><b>${esc(c.id)}</b><div class="sub">${esc(cl.razon)}</div></td>
    <td><span class="pill pr">${esc(estado(c))}</span>${ambienteEspecial(c) ? ' <span class="pill al" title="Ambiente especial">fosfato</span>' : ''}</td>
    ${accion ? `<td>${esc(sg.texto)}</td>` : ''}
    <td>${pillDias(c)}</td>
  </tr>`;
}
function tablaCots(lista, vacio, accion = true) {
  if (!lista.length) return `<div class="vacio">${vacio}</div>`;
  return `<div class="tabla-scroll"><table class="t"><thead><tr><th>N°</th><th>Estado</th>${accion ? '<th>Siguiente paso</th>' : ''}<th>Días (estándar ${DB.catalogo.parametros.meta})</th></tr></thead>
    <tbody>${lista.map(c => filaCot(c, accion)).join('')}</tbody></table></div>`;
}
const porDias = (a, b) => diasAbierta(b) - diasAbierta(a);
// Sin repetidos (por si llega dos veces la misma cotización)
const unicas = lista => lista.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i);

VISTAS.bandeja = () => {
  const yo = usuario().nombre;
  const cots = unicas(DB.cots);
  if (ROL === 'asesor') {
    const nuevas = cots.filter(c => !c.asesor).sort(porDias);
    const mias = cots.filter(c => c.asesor === yo && !c.s.enviada).sort(porDias);
    const enviadas = cots.filter(c => c.asesor === yo && c.s.enviada).sort((a, b) => b.s.enviada - a.s.enviada).slice(0, 5);
    return { titulo: 'Bandeja del asesor', html: `
      <div class="fila entre"><div><h2 style="font-size:20px">Hola, ${esc(yo.split(' ')[0])}</h2><div class="sub">Solicitudes nuevas y tus cotizaciones abiertas</div></div>
        <button class="btn sec" data-act="copiarEnlace">Copiar enlace del formulario para WhatsApp</button></div>
      <div class="card"><h3>Solicitudes nuevas <small>sin asesor · llegan del formulario con su código</small></h3>
        ${nuevas.length ? `<div class="tabla-scroll"><table class="t"><thead><tr><th>N°</th><th>Cliente</th><th>Proyecto</th><th>Días</th><th></th></tr></thead><tbody>
        ${nuevas.map(c => { const cl = cliente(c.cli) || {}, otras = otrasAbiertas(c); return `<tr><td><b>${esc(c.id)}</b><div class="sub">${esc(cl.id)}</div></td><td>${esc(cl.razon)}<div class="sub">${esc(cl.contacto)} · ${esc(cl.ciudad)}</div>
          ${otras.length ? `<span class="pill al" title="El mismo cliente ya tiene cotizaciones abiertas">También abierta: ${otras.map(o => esc(o.id)).join(', ')}</span>` : ''}</td>
          <td>${esc(c.form.alcance)} · ${esc(c.form.edificacion)}<div class="sub">${esc(c.form.ambiente)}${ambienteEspecial(c) ? ' · <b style="color:var(--alerta)">fosfato</b>' : ''}</div></td>
          <td>${pillDias(c)}</td><td class="n"><button class="btn mini" data-act="tomar" data-id="${esc(c.id)}">Tomar solicitud</button></td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="vacio">No hay solicitudes nuevas. Cuando un cliente llene el formulario, aparecerá aquí y te llegará un aviso.</div>'}
      </div>
      <div class="card"><h3>Mis cotizaciones abiertas <small>${mias.length}</small></h3>${tablaCots(mias, 'No tienes cotizaciones abiertas.')}</div>
      <div class="card"><h3>Propuestas enviadas recientes</h3>${tablaCots(enviadas, 'Todavía no hay propuestas enviadas.', false)}</div>` };
  }
  if (ROL === 'diseno') {
    const plano = cots.filter(c => estado(c) === 'Pendiente de plano').sort(porDias);
    const enComite = cots.filter(c => estado(c) === 'En respaldo del comité').sort(porDias);
    const propuestas = cots.filter(c => c.s.gerente && (!c.s.enviada || c.propuesta?.editando)).sort(porDias);
    const proximas = cots.filter(c => c.s.enProceso && !c.s.listaModulo).sort(porDias);
    return { titulo: 'Bandeja de Ingeniería y diseño', html: `
      <div class="card"><h3>Pendiente de plano <small>definir niveles, módulos y filas · adjuntar el plano</small></h3>${tablaCots(plano, 'No hay planos pendientes.')}</div>
      <div class="card"><h3>Propuestas por enviar <small>el comité ya respaldó</small></h3>${tablaCots(propuestas, 'No hay propuestas pendientes.')}</div>
      <div class="card"><h3>En el comité <small>esperando respaldo</small></h3>${tablaCots(enComite, 'Nada en el comité.')}</div>
      <div class="card"><h3>Próximas <small>el asesor está en el levantamiento</small></h3>${tablaCots(proximas, 'Nada en levantamiento.')}</div>` };
  }
  if (ROL === 'jefe' || ROL === 'gerente') {
    const mias = unicas(pendientesDe(ROL)).sort(porDias);
    const otras = cots.filter(c => c.s.plano && !c.s.gerente && !mias.includes(c));
    const recientes = cots.filter(c => c.s.gerente).sort((a, b) => b.s.gerente - a.s.gerente).slice(0, 6);
    return { titulo: 'Respaldos del comité de proyectos', html: `
      <div class="alerta in"><span>i</span><div>El comité recibe el diseño y las cantidades de Ingeniería: <b>registra tiempos, precio de instalación y respalda</b>. Primero aprueba el jefe de planta y después el gerente.</div></div>
      <div class="card"><h3>Esperan tu aprobación <small>${ROL === 'jefe' ? 'como jefe de planta' : 'como gerente'}</small></h3>${tablaCots(mias, 'No hay respaldos pendientes para ti.')}</div>
      ${otras.length ? `<div class="card"><h3>En el comité, esperando a ${ROL === 'jefe' ? 'gerencia' : 'jefe de planta'}</h3>${tablaCots(otras, '')}</div>` : ''}
      <div class="card"><h3>Respaldados recientemente</h3>
        ${recientes.length ? `<div class="hist">${recientes.map(c => `<a class="it" href="#/cot/${esc(c.id)}" style="text-decoration:none;color:inherit"><div class="av">${iniciales(c.respaldo.gerente || 'G')}</div>
          <div><b>${esc(c.id)} · ${esc((cliente(c.cli) || {}).razon)}</b><div class="sub">Entrega ${c.respaldo.entrega} d · instalación ${c.respaldo.instalacion} d</div></div><span class="sub">${hace(c.s.gerente)}</span></a>`).join('')}</div>` : '<div class="vacio">Aún no hay proyectos respaldados.</div>'}
      </div>` };
  }
  return { titulo: 'Bandeja', html: '<div class="vacio">Elige un rol arriba a la derecha.</div>' };
};

ACC.tomar = el => {
  const c = cot(el.dataset.id);
  if (c.asesor) return toast('Ya la tomó otra persona', c.asesor, 'al');
  c.asesor = usuario().nombre; c.s.asignada = Date.now();
  registrar(c, 'Tomó la solicitud');
  guardar(); ir('cot/' + c.id + '/resumen');
  toast(`${c.id} asignada a ti`, 'Ahora agenda la visita con el cliente.');
};
ACC.copiarEnlace = async () => {
  const url = location.origin + location.pathname + '#/solicitar';
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado', 'Pégalo en WhatsApp para el cliente.'); }
  catch (e) { prompt('Copia este enlace para el cliente:', url); }
};

/* ---------- Calendario semanal ---------- */
window.SEM = {};
function lunesDe(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

// elegir: muestra horarios libres para tocar; los que chocan (menos de 2 h con otra visita) quedan bloqueados
function calendarioSemana({ asesor, cotId = null, clave, elegir = false }) {
  const off = window.SEM[clave] || 0;
  const lun = lunesDe(new Date()); lun.setDate(lun.getDate() + off * 7);
  const dias = [0, 1, 2, 3, 4].map(i => new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() + i));
  const horas = []; for (let h = 8; h < 17; h++) { horas.push([h, 0]); horas.push([h, 30]); }
  const visitas = DB.cots.filter(c => c.asesor === asesor && c.visita);
  const elegido = cotId ? window.AG[cotId] : null;
  const ahora = Date.now(), hoy = new Date().toDateString(), MEDIA = 1800000;
  const vie = dias[4];
  const celda = (d, h, m) => {
    const ts = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
    const ev = visitas.find(v => v.visita.ts >= ts && v.visita.ts < ts + MEDIA);
    if (ev) return `<a class="cal-ev ${ev.id === cotId ? 'propia' : ''}" href="#/cot/${esc(ev.id)}"><b>${hora(ev.visita.ts)} · ${esc(ev.id)}</b><span>${esc((cliente(ev.cli) || {}).razon)}</span></a>`;
    if (!elegir) return '';
    if (ts < ahora) return '<span class="cal-x pasado" aria-hidden="true"></span>';
    if (cruces(asesor, ts, cotId).length) return `<button class="cal-x ocupado" data-act="slotOcupado" aria-label="${hora(ts)} no disponible">No disponible</button>`;
    return `<button class="cal-libre ${elegido === ts ? 'sel' : ''}" data-act="elegirSlot" data-ts="${ts}" aria-label="Elegir ${fecha(ts)} ${hora(ts)}">${elegido === ts ? '✓ ' : ''}${hora(ts)}</button>`;
  };
  return `<div class="cal-nav">
      <button class="btn sec mini" data-act="semana" data-clave="${esc(clave)}" data-d="-1">‹ Semana anterior</button>
      <button class="btn sec mini" data-act="semana" data-clave="${esc(clave)}" data-d="0">Esta semana</button>
      <button class="btn sec mini" data-act="semana" data-clave="${esc(clave)}" data-d="1">Semana siguiente ›</button>
      <b>${dias[0].getDate()} ${MESES_C[dias[0].getMonth()]} – ${vie.getDate()} ${MESES_C[vie.getMonth()]} ${vie.getFullYear()}</b></div>
    <div class="cal-scroll"><div class="cal">
      <div class="cal-h"></div>${dias.map(d => `<div class="cal-h ${d.toDateString() === hoy ? 'hoy' : ''}">${DIAS_C[d.getDay()]} ${d.getDate()}</div>`).join('')}
      ${horas.map(([h, m]) => `<div class="cal-t">${String(h).padStart(2, '0')}:${m ? '30' : '00'}</div>${dias.map(d => `<div class="cal-c">${celda(d, h, m)}</div>`).join('')}`).join('')}
    </div></div>`;
}
ACC.semana = el => { const k = el.dataset.clave, d = Number(el.dataset.d); window.SEM[k] = d === 0 ? 0 : (window.SEM[k] || 0) + d; render(); };

/* ---------- Agenda ---------- */
VISTAS.agenda = () => {
  const yo = usuario().nombre;
  const sinAgendar = unicas(DB.cots).filter(c => c.asesor === yo && !c.visita);
  return { titulo: 'Agenda de visitas', html: `
    <div class="sub">Agenda de ${esc(yo)} · lunes a viernes de 8:00 a 17:00. El aplicativo no deja agendar dos visitas con menos de 2 horas entre ellas.</div>
    <div class="card">${calendarioSemana({ asesor: yo, clave: 'agenda' })}</div>
    <div class="card"><h3>Por agendar</h3>${tablaCots(sinAgendar, 'Todas tus solicitudes tienen visita.')}</div>` };
};
