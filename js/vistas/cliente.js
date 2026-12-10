/* Etapa 1 · Formulario del cliente (lo abre el enlace que envía el asesor por WhatsApp). */
window.FC = { pais: '+593' };
window.FC_RES = null;

const radios = (k, lista, obj, rr = true) => `<div class="seg" role="radiogroup">${lista.map(o =>
  `<label><input type="radio" name="${k}" value="${esc(o)}" data-k="${k}" ${rr ? 'data-rr' : ''} ${obj[k] === o ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div>`;

/* ---------- Validaciones (Ecuador) ---------- */
const PROVINCIA_OK = p => (p >= 1 && p <= 24) || p === 30;
function cedulaValida(ci) {
  if (!/^\d{10}$/.test(ci)) return false;
  if (!PROVINCIA_OK(Number(ci.slice(0, 2))) || Number(ci[2]) >= 6) return false;
  let suma = 0;
  for (let i = 0; i < 9; i++) { let v = Number(ci[i]) * (i % 2 === 0 ? 2 : 1); if (v > 9) v -= 9; suma += v; }
  return (10 - (suma % 10)) % 10 === Number(ci[9]);
}
// Devuelve '' si es válida o el motivo si no lo es
function validarIdentificacion(v) {
  const x = String(v || '').replace(/\s|-/g, '');
  if (!/^\d+$/.test(x)) return 'La cédula o el RUC solo lleva números.';
  if (x.length === 10) return cedulaValida(x) ? '' : 'La cédula no es válida: revisa los 10 dígitos.';
  if (x.length !== 13) return 'Escribe la cédula (10 dígitos) o el RUC (13 dígitos).';
  if (!PROVINCIA_OK(Number(x.slice(0, 2)))) return 'El RUC no es válido: los dos primeros dígitos no corresponden a una provincia.';
  const t = Number(x[2]);
  if (t < 6) return cedulaValida(x.slice(0, 10)) && x.slice(10) !== '000' ? '' : 'El RUC no es válido: revisa los 13 dígitos.';
  if (t === 6) return x.slice(9) !== '0000' ? '' : 'El RUC no es válido.';
  if (t === 9) return x.slice(10) !== '000' ? '' : 'El RUC no es válido.';
  return 'El RUC no es válido: el tercer dígito no corresponde a persona natural, sociedad ni entidad pública.';
}
function validarTelefono(pais, num) {
  const x = String(num || '').replace(/[\s()-]/g, '');
  if (!/^\d+$/.test(x)) return 'El teléfono solo lleva números.';
  if (pais === '+593') return /^09\d{8}$/.test(x) || /^0[2-7]\d{7}$/.test(x) ? '' : 'Celular de 10 dígitos que empiece en 09 (o fijo de 9 dígitos con código de provincia).';
  return x.length >= 7 && x.length <= 15 ? '' : 'El teléfono debe tener entre 7 y 15 dígitos.';
}
const CORREO_RE = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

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
        <p class="sub">Guarda este código. Un asesor comercial te contactará para agendar la visita${c.correo ? ` y te escribirá a ${esc(c.correo)}` : ''}.</p>
        ${c.ambiente && c.ambiente !== 'Temperatura ambiente' ? `<div class="alerta al"><span>⚠</span><div>Por el ambiente <b>${esc(c.ambiente.toLowerCase())}</b>, tu rack lleva un paso extra de preparación del metal (fosfato) para que no se descascare.</div></div>` : ''}
        <div class="fila"><button class="btn sec" data-act="otraSolicitud">Enviar otra solicitud</button></div>
      </div></div></div>`;
  }
  const campo = (k, l, tipo = 'text', extra = '') => `<label class="campo"><span>${l} <em>*</em></span><input id="fc-${k}" type="${tipo}" data-k="${k}" value="${esc(f[k] || '')}" ${extra}></label>`;
  return `<div class="publico"><div class="caja" data-obj="FC">
    <div class="encab"><div class="marca"><i><b></b><b></b><b></b><b></b></i>RACKERS</div>
      <h1>Solicitar cotización</h1><p>Racks estándar para bodegas, galpones y locales. Llena tus datos una sola vez.</p>${volver}</div>
    <div class="card"><h3>Datos de la empresa</h3>
      <div class="grid2">
        ${campo('razon', 'Razón social o nombre')}
        ${campo('ruc', 'RUC o cédula', 'text', 'inputmode="numeric" maxlength="13" placeholder="10 dígitos (cédula) o 13 (RUC)" autocomplete="off"')}
        ${campo('contacto', 'Contacto')}
        ${campo('cargo', 'Cargo')}
        <div class="campo"><span>Teléfono <em>*</em></span><div class="tel">
          <select id="fc-pais" data-k="pais" data-rr aria-label="Código de país">${opciones(OPCIONES.paises, f.pais || '+593', 'País')}</select>
          <input id="fc-telefono" type="tel" inputmode="numeric" data-k="telefono" value="${esc(f.telefono || '')}" maxlength="${(f.pais || '+593') === '+593' ? 10 : 15}" placeholder="${(f.pais || '+593') === '+593' ? '09XXXXXXXX' : 'número'}" aria-label="Número de teléfono"></div></div>
        ${campo('correo', 'Correo', 'email', 'autocomplete="email"')}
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
    <button class="btn grande" data-act="enviarSolicitud" ${window.FC_ENVIANDO ? 'disabled' : ''}>${window.FC_ENVIANDO ? 'Enviando…' : 'Enviar solicitud'}</button>
  </div></div>`;
};

// Un solo envío a la vez: mientras se espera la respuesta, la pantalla puede volver a dibujarse (avisos en vivo)
// y el botón debe seguir bloqueado; si no, un segundo clic creaba otra cotización.
ACC.enviarSolicitud = async el => {
  if (window.FC_ENVIANDO) return;
  const f = window.FC, falta = [];
  const nombres = { razon: 'Razón social o nombre', ruc: 'RUC o cédula', contacto: 'Contacto', cargo: 'Cargo', telefono: 'Teléfono', correo: 'Correo', ciudad: 'Ciudad', direccion: 'Dirección', alcance: 'Alcance del proyecto', edificacion: 'Tipo de edificación', ambiente: 'Condiciones ambientales' };
  Object.entries(nombres).forEach(([k, l]) => { if (!String(f[k] || '').trim()) falta.push(l); });
  if (f.ruc) { const m = validarIdentificacion(f.ruc); if (m) falta.push(m); }
  if (f.telefono) { const m = validarTelefono(f.pais || '+593', f.telefono); if (m) falta.push(m); }
  if (f.correo && !CORREO_RE.test(f.correo.trim())) falta.push('El correo no tiene un formato válido (ej. nombre@empresa.com).');
  if (!f.politica) falta.push('Aceptar la política de datos personales');
  if (falta.length) {
    document.getElementById('fc-err').innerHTML = `<div class="alerta er" role="alert"><span>!</span><div><b>Revisa estos datos:</b><ul>${falta.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
    return;
  }
  const envio = { ...f, ruc: f.ruc.replace(/\s|-/g, ''), correo: f.correo.trim(),
    telefono: `${f.pais && f.pais !== 'otro' ? f.pais + ' ' : ''}${String(f.telefono).replace(/[\s()-]/g, '')}` };
  window.FC_ENVIANDO = true; el.disabled = true; el.textContent = 'Enviando…';
  try {
    window.FC_RES = await crearSolicitud(envio);
    window.FC = { pais: '+593' };
    window.FC_ENVIANDO = false;
    if (MODO === 'nube' && DB && SESION && !DB.cots.some(c => c.id === window.FC_RES.id)) await cargarNube();
  } catch (e) {
    window.FC_ENVIANDO = false; el = document.querySelector('[data-act="enviarSolicitud"]') || el; el.disabled = false; el.textContent = 'Enviar solicitud';
    document.getElementById('fc-err').innerHTML = `<div class="alerta er" role="alert"><span>!</span><div>No se pudo enviar la solicitud. Revisa tu conexión e inténtalo otra vez.</div></div>`;
    return;
  }
  render(); window.scrollTo(0, 0);
};
ACC.otraSolicitud = () => { window.FC_RES = null; window.FC = { pais: '+593' }; render(); };
