/* Utilidades de interfaz: escape, formatos, avisos. */
const DIA_MS = 86400000;

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 1320 -> "1.320,00" (formato Ecuador)
function money(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const [ent, dec] = Math.abs(v).toFixed(2).split('.');
  return (v < 0 ? '−' : '') + ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
}
function num1(n) { return (Math.round((Number(n) || 0) * 10) / 10).toFixed(1).replace('.', ','); }
function mm(n) { return n == null || n === '' ? '—' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

const DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function hora(ts) { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function fecha(ts) { if (!ts) return '—'; const d = new Date(ts); return `${DIAS_C[d.getDay()]} ${d.getDate()} ${MESES_C[d.getMonth()]}`; }
// «2 de diciembre a las 20:08»
function fechaLarga(ts) { const d = new Date(ts); return `${d.getDate()} de ${MESES_L[d.getMonth()].toLowerCase()} a las ${hora(ts)}`; }
function fechaHora(ts) { return ts ? `${fecha(ts)}, ${hora(ts)}` : '—'; }
function hace(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'ahora';
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}
function iniciales(nombre) { return String(nombre || '?').split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase(); }

function toast(titulo, texto = '', tipo = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + tipo;
  t.innerHTML = `<b>${esc(titulo)}</b>${texto ? `<span>${esc(texto)}</span>` : ''}`;
  document.getElementById('toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('ver'));
  setTimeout(() => { t.classList.remove('ver'); setTimeout(() => t.remove(), 400); }, 4200);
}

function opciones(lista, valor, vacio = 'Elegir…') {
  return `<option value="">${esc(vacio)}</option>` + lista.map(o => {
    const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o;
    return `<option value="${esc(v)}"${String(v) === String(valor ?? '') ? ' selected' : ''}>${esc(l)}</option>`;
  }).join('');
}

function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function setPath(obj, path, val) {
  const ks = path.split('.'); let o = obj;
  ks.slice(0, -1).forEach(k => { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
  o[ks[ks.length - 1]] = val;
}

// Lee un archivo como dataURL (para guardar adjuntos en IndexedDB)
function leerArchivo(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
}

// Registro de pantallas y acciones (data-act="nombre")
const VISTAS = {};
const ACC = {};
