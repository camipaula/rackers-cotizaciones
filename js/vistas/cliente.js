/* Proceso 1 · Formulario del cliente (lo abre el enlace que envía el asesor por WhatsApp). */
window.FC = {};
window.FC_RES = null;

const radios = (k, lista, obj, rr = true) => `<div class="seg" role="radiogroup">${lista.map(o =>
  `<label><input type="radio" name="${k}" value="${esc(o)}" data-k="${k}" ${rr ? 'data-rr' : ''} ${obj[k] === o ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div>`;

VISTAS.solicitar = () => {
  const f = window.FC;
  const interno = MODO === 'nube' ? !!(SESION && PERFIL) : ROL !== 'cliente';
  const volver = interno ? `<a href="#/bandeja" style="color:#fff;font-size:13px">← Volver al sistema</a>` : '';
  if (window.FC_RES) {
    const c = window.FC_RES;
    return `<div class="publico"><div class="caja">
      <div class="encab"><div class="marca"><i><b></b><b></b><b></b><b></b></i>RACKERS</div>${volver}</div>
      <div class="card exito">
        <div class="circ">✓</div>
        <h2>Solicitud recibida · ${esc(c.id)}</h2>
        <p class="sub">Cliente ${esc(c.cli)} · te llega la confirmación por correo a ${esc(c.correo)}.<br>Un asesor comercial te contactará para agendar la visita.</p>
        ${c.ambiente && c.ambiente !== 'Temperatura ambiente' ? `<div class="alerta al"><span>⚠</span><div>Por el ambiente <b>${esc(c.ambiente.toLowerCase())}</b>, tu rack lleva un paso extra de preparación del metal (fosfato) para que no se descascare.</div></div>` : ''}
        <div class="fila"><button class="btn sec" data-act="otraSolicitud">Enviar otra solicitud</button>
        ${interno ? `<a class="btn" href="#/cot/${esc(c.id)}">Ver el expediente</a>` : ''}</div>
      </div></div></div>`;
  }
  const campo = (k, l, tipo = 'text', extra = '') => `<label class="campo"><span>${l} <em>*</em></span><input id="fc-${k}" type="${tipo}" data-k="${k}" value="${esc(f[k] || '')}" ${extra}></label>`;
  return `<div class="publico"><div class="caja" data-obj="FC">
    <div class="encab"><div class="marca"><i><b></b><b></b><b></b><b></b></i>RACKERS</div>
      <h1>Solicitar cotización</h1><p>Racks estándar para bodegas, galpones y locales. Llena tus datos una sola vez.</p>${volver}</div>
    <div class="card"><h3>Datos de la empresa</h3>
      <div class="grid2">
        ${campo('razon', 'Razón social')}
        ${campo('ruc', 'RUC', 'text', 'inputmode="numeric" maxlength="13" placeholder="13 dígitos"')}
        ${campo('contacto', 'Contacto')}
        ${campo('cargo', 'Cargo')}
        ${campo('telefono', 'Teléfono', 'tel')}
        ${campo('correo', 'Correo', 'email')}
        ${campo('ciudad', 'Ciudad')}
        ${campo('direccion', 'Dirección')}
      </div></div>
    <div class="card"><h3>Tu proyecto</h3>
      <div style="display:grid;gap:14px">
        <div class="campo"><span>Alcance del proyecto <em>*</em></span>${radios('alcance', OPCIONES.alcance, f)}</div>
        ${f.alcance === 'Otro' ? `<label class="campo"><span>Detalle del alcance</span><input id="fc-ad" data-k="alcanceDetalle" value="${esc(f.alcanceDetalle || '')}"></label>` : ''}
        <div class="campo"><span>Tipo de edificación <em>*</em></span>${radios('edificacion', OPCIONES.edificacion, f)}</div>
        ${f.edificacion === 'Otro' ? `<label class="campo"><span>Detalle de la edificación</span><input id="fc-ed" data-k="edificacionDetalle" value="${esc(f.edificacionDetalle || '')}"></label>` : ''}
        <div class="campo"><span>Condiciones ambientales <em>*</em></span>${radios('ambiente', OPCIONES.ambiente, f)}</div>
        ${f.ambiente === 'Otro' ? `<label class="campo"><span>Detalle del ambiente</span><input id="fc-am" data-k="ambienteDetalle" value="${esc(f.ambienteDetalle || '')}"></label>` : ''}
        ${f.ambiente && f.ambiente !== 'Temperatura ambiente' ? `<div class="alerta al"><span>⚠</span><div><b>Alerta:</b> paso extra de preparación del metal (fosfato).</div></div>` : ''}
      </div></div>
    <div class="card">
      <h3>Protección de datos personales</h3>
      <p class="sub" style="margin:0 0 10px">Rackers Cía. Ltda. usará tus datos solo para gestionar esta cotización y el proyecto, conforme a la Ley Orgánica de Protección de Datos Personales.</p>
      <label class="check"><input type="checkbox" id="fc-pol" data-k="politica" ${f.politica ? 'checked' : ''}> Sí, acepto la política de datos personales</label>
    </div>
    <div id="fc-err"></div>
    <button class="btn grande" data-act="enviarSolicitud">Enviar solicitud</button>
  </div></div>`;
};

ACC.enviarSolicitud = async el => {
  const f = window.FC, falta = [];
  const nombres = { razon: 'Razón social', ruc: 'RUC', contacto: 'Contacto', cargo: 'Cargo', telefono: 'Teléfono', correo: 'Correo', ciudad: 'Ciudad', direccion: 'Dirección', alcance: 'Alcance del proyecto', edificacion: 'Tipo de edificación', ambiente: 'Condiciones ambientales' };
  Object.entries(nombres).forEach(([k, l]) => { if (!String(f[k] || '').trim()) falta.push(l); });
  if (f.ruc && !/^\d{13}$/.test(f.ruc.trim())) falta.push('RUC válido (13 dígitos)');
  if (f.correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.correo.trim())) falta.push('Correo válido');
  if (!f.politica) falta.push('Aceptar la política de datos personales');
  if (falta.length) {
    document.getElementById('fc-err').innerHTML = `<div class="alerta er" role="alert"><span>!</span><div><b>Completa estos datos:</b><ul>${falta.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
    return;
  }
  el.disabled = true; el.textContent = 'Enviando…';
  try {
    window.FC_RES = await crearSolicitud(f);
    window.FC = {};
    if (MODO === 'nube' && DB && !DB.cots.some(c => c.id === window.FC_RES.id)) await cargarNube();
  } catch (e) {
    el.disabled = false; el.textContent = 'Enviar solicitud';
    document.getElementById('fc-err').innerHTML = `<div class="alerta er" role="alert"><span>!</span><div>No se pudo enviar la solicitud. Revisa tu conexión e inténtalo otra vez.</div></div>`;
    return;
  }
  render(); window.scrollTo(0, 0);
};
ACC.otraSolicitud = () => { window.FC_RES = null; window.FC = {}; render(); };
