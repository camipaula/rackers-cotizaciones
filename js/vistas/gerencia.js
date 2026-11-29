/* Gerencia: control de cotizaciones y recordatorios con escalamiento. */
function metricas() {
  const ahora = new Date(), mes = ahora.getMonth(), anio = ahora.getFullYear();
  const abiertas = DB.cots.filter(c => !c.s.enviada);
  const delMes = DB.cots.filter(c => c.s.enviada && new Date(c.s.enviada).getMonth() === mes && new Date(c.s.enviada).getFullYear() === anio);
  const lead = delMes.length ? delMes.reduce((s, c) => s + diasAbierta(c), 0) / delMes.length : null;
  const sumas = {}, cuentas = {};
  DB.cots.forEach(c => Object.entries(tiemposProceso(c)).forEach(([k, v]) => { if (v != null) { sumas[k] = (sumas[k] || 0) + v; cuentas[k] = (cuentas[k] || 0) + 1; } }));
  const prom = Object.keys(sumas).map(k => ({ k, v: sumas[k] / cuentas[k] })).sort((a, b) => b.v - a.v);
  return { abiertas, delMes, lead, prom, mesNombre: MESES_L[mes] };
}

VISTAS.control = () => {
  const m = metricas(), p = DB.catalogo.parametros;
  const conRec = m.abiertas.filter(c => plazo(c).recordar), fuera = m.abiertas.filter(c => plazo(c).escalar);
  const max = Math.max(...m.prom.map(x => x.v), 0.1);
  const movs = DB.cots.flatMap(c => c.hist.map(h => ({ ...h, c }))).sort((a, b) => b.ts - a.ts).slice(0, 8);
  return { titulo: 'Control de cotizaciones', html: `
    <div class="fila entre"><div class="sub">${m.mesNombre} · en vivo · meta: cotizar en menos de 5 días (objetivo ${num1(p.meta)} d)</div>
      <a class="btn sec" href="#/recordatorios">Reglas de recordatorio</a></div>
    <div class="kpis">
      <div class="kpi"><span>Abiertas</span><b>${m.abiertas.length}</b><small>rack estándar</small></div>
      <div class="kpi al"><span>Con recordatorio</span><b>${conRec.length}</b><small>desde el día ${p.recordarDia}</small></div>
      <div class="kpi er"><span>Fuera de plazo</span><b>${fuera.length}</b><small>escaladas a gerencia</small></div>
      <div class="kpi"><span>Lead time del mes</span><b>${m.lead == null ? '—' : num1(m.lead) + ' d'}</b><small>${m.delMes.length} enviadas · línea base ${num1(p.lineaBase)} d</small></div>
    </div>
    <div class="dos">
      <div class="card"><h3>Cotizaciones abiertas <small>por días acumulados</small></h3>
        ${m.abiertas.length ? `<div class="tabla-scroll"><table class="t"><thead><tr><th>N°</th><th>Cliente</th><th>Estado</th><th>Responsable</th><th class="n">Días</th><th>Plazo</th></tr></thead><tbody>
        ${m.abiertas.sort((a, b) => diasAbierta(b) - diasAbierta(a)).map(c => { const pl = plazo(c), sg = siguiente(c); return `<tr class="clic" data-act="ir" data-ir="cot/${esc(c.id)}">
          <td><b>${esc(c.id)}</b></td><td>${esc(cliente(c.cli).razon)}</td><td>${esc(estado(c))}</td><td>${sg.rol ? esc(responsable(c)) : '—'}</td>
          <td class="n">${num1(diasAbierta(c))}</td><td><span class="pill ${pl.cls}">${pl.txt}</span></td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="vacio">No hay cotizaciones abiertas.</div>'}
      </div>
      <div style="display:grid;gap:16px">
        <div class="card"><h3>Días promedio por proceso</h3>
          <div class="barras">${m.prom.map((x, i) => `<div class="b ${i === 0 ? 'max' : ''}"><span>${esc(x.k)}</span><span><i style="width:${Math.max(4, x.v / max * 100)}%"></i></span><span>${num1(x.v)}</span></div>`).join('')}</div>
          <div class="sub" style="margin-top:8px">El más lento en rojo: ahí conviene actuar primero.</div></div>
        <div class="card"><h3>Últimos movimientos <small>quién hizo qué y cuándo</small></h3>
          <div class="hist">${movs.map(x => `<a class="it" href="#/cot/${esc(x.c.id)}" style="text-decoration:none;color:inherit"><div class="av">${iniciales(x.quien)}</div>
            <div><b>${esc(x.c.id)} · ${esc(x.texto)}</b><div class="sub">${hace(x.ts)} · ${esc(x.quien)}</div></div><span class="sub">${num1(diasAbierta(x.c))} d</span></a>`).join('')}</div></div>
      </div>
    </div>` };
};

VISTAS.recordatorios = () => {
  const p = DB.catalogo.parametros;
  const abiertas = DB.cots.filter(c => !c.s.enviada).sort((a, b) => diasAbierta(b) - diasAbierta(a));
  const puede = ROL === 'gerente';
  return { titulo: 'Recordatorios y escalamiento', html: `
    <div class="dos">
      <div class="card"><h3>Reglas <small>estándar: 5 días · revisión diaria 8:00</small></h3>
        <fieldset ${puede ? '' : 'disabled'} style="display:grid;gap:12px">
          <div class="grid2">
            <label class="campo"><span>Recordar al responsable desde el día</span><input id="r-rec" type="number" min="1" max="20" value="${p.recordarDia}" data-act-change="param" data-p="recordarDia"></label>
            <label class="campo"><span>Escalar a gerencia desde el día</span><input id="r-esc" type="number" min="1" max="30" value="${p.escalarDia}" data-act-change="param" data-p="escalarDia"></label>
          </div>
          <div class="sub">Si una tarea queda sin respuesta, el aplicativo vuelve a avisar por correo y Teams con el enlace al expediente.</div>
          <div class="fila"><button class="btn" data-act="revisar">Ejecutar la revisión ahora</button>
            <span class="sub">${DB.ultimaRevision ? 'Última: ' + fechaHora(DB.ultimaRevision) : 'Aún no se ha ejecutado'}</span></div>
        </fieldset>
      </div>
      <div class="card"><h3>Cómo quedarían marcadas hoy <small>${abiertas.length} cotizaciones abiertas</small></h3>
        <div class="tabla-scroll"><table class="t"><thead><tr><th>N°</th><th>Responsable</th><th class="n">Días</th><th>Acción</th></tr></thead><tbody>
          ${abiertas.map(c => { const pl = plazo(c), sg = siguiente(c); return `<tr class="clic" data-act="ir" data-ir="cot/${esc(c.id)}"><td><b>${esc(c.id)}</b></td><td>${sg.rol ? esc(responsable(c)) : '—'}</td><td class="n">${num1(diasAbierta(c))}</td>
            <td>${pl.escalar ? '<span class="pill er">Escalar a gerencia</span>' : pl.recordar ? '<span class="pill al">Recordar</span>' : '<span class="sub">—</span>'}</td></tr>`; }).join('')}
        </tbody></table></div>
      </div>
    </div>` };
};

ACC.param = el => {
  const v = Number(el.value);
  if (!(v > 0)) return;
  DB.catalogo.parametros[el.dataset.p] = v;
  guardar(); render(); toast('Regla actualizada');
};
ACC.revisar = () => {
  let rec = 0, esc_ = 0;
  DB.cots.filter(c => !c.s.enviada).forEach(c => {
    const pl = plazo(c), sg = siguiente(c);
    if (!pl.recordar || !sg.rol) return;
    const d = num1(diasAbierta(c));
    notificar(sg.rol, `Recordatorio · ${c.id}`, `${sg.texto} · lleva ${d} días abierta`, c.id);
    registrar(c, `Recordatorio enviado a ${responsable(c)} (${d} d)`, 'Aplicativo');
    rec++;
    if (pl.escalar) {
      notificar('gerente', `Escalada · ${c.id}`, `${cliente(c.cli).razon} · ${d} días · responsable: ${responsable(c)}`, c.id);
      registrar(c, 'Escalada a gerencia por pasar el plazo', 'Aplicativo');
      esc_++;
    }
  });
  DB.ultimaRevision = Date.now();
  guardar(); render();
  toast('Revisión ejecutada', `${rec} recordatorio(s) · ${esc_} escalada(s) a gerencia`);
};
