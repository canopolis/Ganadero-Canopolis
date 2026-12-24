'use strict';
const A = window.Android || null;
/* ---------- utilidades ---------- */
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const hoy = () => iso(new Date());
const hora = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const sello = () => hoy() + '_' + hora().replace(':', '') + p2(new Date().getSeconds());
const fmt = s => s ? s.split('-').reverse().join('/') : '';
function parseFecha(t) {
  const m = String(t || '').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (!m) return '';
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getMonth() === m[2] - 1 && d.getDate() === +m[1] ? iso(d) : '';
}
const aDia = s => { const [y, m, d] = s.split('-'); return Date.UTC(y, m - 1, d) / 864e5; };
const dias = (a, b) => aDia(b) - aDia(a);
const mas = (s, n) => new Date((aDia(s) + n) * 864e5).toISOString().slice(0, 10);
const red = (x, n = 1) => { const f = 10 ** n; return Math.round((+x + Number.EPSILON) * f) / f; };
const f1 = x => red(x).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = x => red(x, 2).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signo = x => (red(x) >= 0 ? '+' : '') + f1(x);
function num(s) { const t = String(s == null ? '' : s).trim(); return t === '' ? NaN : Number(/,\d{3}(\D|$)/.test(t) || (t.includes(',') && t.includes('.')) ? t.replace(/,/g, '') : t.replace(',', '.')); }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const plural = (n, u, v) => n + ' ' + (n === 1 ? u : v);
const nAnim = n => plural(n, 'animal', 'animales');
const suma = (l, f) => l.reduce((s, x) => s + (+f(x) || 0), 0);
const nombrePropio = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const sinTilde = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
async function sha(t) {
  const b = typeof t === 'string' ? new TextEncoder().encode(t) : t;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---------- registros: cada uno con id, fecha de cambio y tableta (listo para sincronizar) ---------- */
let D = {}, IDX = {};
let C = null;                       // configuración de la finca
let E = 'vacuno';                   // especie en pantalla
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function cargar() {
  D = {}; IDX = {};
  const txt = A ? A.todo() : (localStorage.getItem('ganadero') || '[]');
  JSON.parse(txt).forEach(([t, o]) => { (D[t] = D[t] || new Map()).set(o.id, o); });
  C = D.conf ? D.conf.get('finca') : null;
}
/* Guarda varios registros a la vez: o entran todos o no entra ninguno. */
function poner(...pares) {
  const lote = pares.map(([t, o]) => [t, Object.assign({}, o, { id: o.id || nuevoId(), mod: Date.now(), disp: C ? C.disp : (o.disp || '') })]);
  if (A) { const e = A.poner(JSON.stringify(lote)); if (e) throw new Error('No se pudo guardar: ' + e); }
  lote.forEach(([t, o]) => { (D[t] = D[t] || new Map()).set(o.id, o); delete IDX[t]; if (t === 'conf') C = o; });
  if (!A) localStorage.setItem('ganadero', JSON.stringify(Object.entries(D).flatMap(([t, m]) => [...m.values()].map(o => [t, o]))));
  return lote.map(x => x[1]);
}
const pon1 = (t, o) => poner([t, o])[0];
const conf = c => poner(['conf', Object.assign({}, C, c)]);
const todos = t => D[t] ? [...D[t].values()].filter(o => !o.del) : [];
const ver = (t, id) => { const o = D[t] && D[t].get(id); return o && !o.del ? o : null; };
function de(t, animal) {            // registros de un animal, del más viejo al más nuevo
  if (!IDX[t]) { IDX[t] = new Map(); todos(t).forEach(o => { if (o.animal) { if (!IDX[t].has(o.animal)) IDX[t].set(o.animal, []); IDX[t].get(o.animal).push(o); } }); IDX[t].forEach(l => l.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id < b.id ? -1 : 1)); }
  return IDX[t].get(animal) || [];
}
const anotar = txt => ['bitacora', { fecha: hoy(), hora: hora(), texto: txt, operador: C ? C.operador : '' }];

/* ---------- archivos ---------- */
const FOTOS = {};
function archivo(carpeta, nombre, b64, mime) {
  if (A) { const r = JSON.parse(A.saveFile(carpeta, nombre, b64, mime)); if (!r.ok) throw new Error('No se pudo guardar el archivo: ' + r.error); return Object.assign(r, { mime }); }
  const r = { ok: true, nombre, ruta: 'Descargas/GanaderoCanopolis/' + carpeta + '/' + nombre, uri: nombre, mime, b64 };
  (window.__archivos = window.__archivos || []).push(r); return r;
}
const urlFoto = n => A ? '/fotos/' + n : (FOTOS[n] || '');
async function guardarFoto(nombre, b64) { if (A) return A.savePhoto(nombre, b64); FOTOS[nombre] = 'data:image/jpeg;base64,' + b64; return sha(deB64(b64)); }
async function huellaFoto(n) { if (A) return A.hashPhoto(n); return FOTOS[n] ? sha(deB64(FOTOS[n].split(',')[1])) : ''; }
function elegirImagen() {
  return new Promise(res => {
    const i = document.getElementById('archivo'); i.value = '';
    let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; document.removeEventListener('visibilitychange', vis); res(v); };
    const vis = () => { if (document.visibilityState === 'visible') setTimeout(() => { if (!i.files.length) fin(null); }, 1500); };
    i.oncancel = () => fin(null); document.addEventListener('visibilitychange', vis);
    i.onchange = () => fin(i.files[0] || null); i.click();
  });
}
function reducir(file, lado) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82).split(',')[1]); };
    im.onerror = () => rej(new Error('Ese archivo no es una foto válida.')); im.src = u;
  });
}

/* ---------- ventanas ---------- */
let cerrarVentana = null;
const nota = t => { const n = document.getElementById('nota'); n.textContent = t; n.classList.add('ver'); clearTimeout(nota.t); nota.t = setTimeout(() => n.classList.remove('ver'), 3200); };
function ventana(html, montar) {
  return new Promise(res => {
    const m = document.getElementById('modal'), c = m.firstElementChild, antes = document.activeElement;
    c.innerHTML = html; m.classList.remove('oculto'); c.scrollTop = 0;
    const fin = v => { if (cerrarVentana !== salir) return; cerrarVentana = null; m.classList.add('oculto'); c.innerHTML = ''; if (antes && antes.isConnected) antes.focus({ preventScroll: true }); res(v); };
    const salir = () => fin(null); cerrarVentana = salir;
    montar(c, fin);
  });
}
const msg = (texto, titulo = 'Ganadero Canópolis') => opciones(titulo, texto, null, 'Aceptar');
const si = async (texto, titulo = 'Confirmar', boton = 'Sí') => (await ventana('<h3>' + esc(titulo) + '</h3><p>' + esc(texto) + '</p><div class="pie"><button class="btn" data-r="">No</button><button class="btn pri" data-r="1">' + esc(boton) + '</button></div>',
  (c, fin) => c.querySelectorAll('[data-r]').forEach(b => b.onclick = () => fin(b.dataset.r)))) === '1';
const opciones = (titulo, texto, lista, cancelar = 'Cancelar') => ventana('<h3>' + esc(titulo) + '</h3>' + (texto ? '<p>' + esc(texto) + '</p>' : '') + (lista ? '<div class="opc">' + lista.map((o, i) => '<button class="btn" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div>' : '') + '<div class="pie"><button class="btn' + (lista ? '' : ' pri') + '" data-x>' + cancelar + '</button></div>',
  (c, fin) => { c.querySelectorAll('[data-i]').forEach(b => b.onclick = () => fin(+b.dataset.i)); const x = c.querySelector('[data-x]'); x.onclick = () => fin(null); if (!lista) setTimeout(() => x.isConnected && x.focus(), 350); });

/* Formulario. campo: {k, n(ombre), t(ipo): texto|num|fecha|sel|area|animal|clave, v, op, req, min, ayuda, si(valores)} */
function campoHTML(c) {
  const v = c.v == null ? '' : c.v, id = 'data-k="' + c.k + '"';
  let h;
  if (c.t === 'sel') h = '<select ' + id + '>' + (c.req ? '' : '<option value="">—</option>') + c.op.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(a) + '"' + (a === v ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>';
  else if (c.t === 'area') h = '<textarea ' + id + '>' + esc(v) + '</textarea>';
  else if (c.t === 'fecha') h = '<div class="fecha"><input ' + id + ' inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" value="' + esc(fmt(v)) + '"><input type="date" tabindex="-1" aria-hidden="true"><button type="button" class="btn" data-cal aria-label="Abrir calendario">' + ico('repro') + '</button></div>';
  else h = '<input ' + id + ' autocomplete="off" spellcheck="false"' + (c.t === 'num' ? ' inputmode="decimal"' : '') + (c.t === 'clave' ? ' type="password"' : '') + ' value="' + esc(v) + '"' + (c.lista ? ' placeholder="' + esc(c.lista) + '"' : '') + '>';
  return '<label class="c" data-c="' + c.k + '"><span>' + esc(c.n) + (c.req ? ' *' : '') + '</span>' + h + (c.t === 'animal' ? '<em data-an></em>' : '') + (c.ayuda ? '<em>' + esc(c.ayuda) + '</em>' : '') + '</label>';
}
function formulario(titulo, campos, { texto = '', boton = 'Guardar', revisar } = {}) {
  return ventana('<h3>' + esc(titulo) + '</h3>' + (texto ? '<p>' + esc(texto) + '</p>' : '') + '<div class="dos">' + campos.map(campoHTML).join('') + '</div><div class="error" role="alert"></div><div class="pie"><button class="btn" data-x>Cancelar</button><button class="btn pri" data-ok>' + esc(boton) + '</button></div>',
    (c, fin) => {
      const el = k => c.querySelector('[data-k="' + k + '"]'), err = c.querySelector('.error');
      const crudo = () => Object.fromEntries(campos.map(f => [f.k, el(f.k).value.trim()]));
      const visibles = () => { const v = crudo(); campos.forEach(f => { if (f.si) c.querySelector('[data-c="' + f.k + '"]').classList.toggle('oculto', !f.si(v)); }); };
      campos.forEach(f => {
        const e = el(f.k);
        e.addEventListener('input', visibles); e.addEventListener('change', visibles);
        if (f.t === 'fecha') {
          const d = e.nextElementSibling;
          e.addEventListener('input', ev => { if (ev.inputType && ev.inputType.startsWith('delete')) return; const n = e.value.replace(/\D/g, '').slice(0, 8); e.value = n.length > 4 ? n.slice(0, 2) + '/' + n.slice(2, 4) + '/' + n.slice(4) : n.length > 2 ? n.slice(0, 2) + '/' + n.slice(2) : n; });
          e.parentElement.querySelector('[data-cal]').onclick = ev => { ev.preventDefault(); d.value = parseFecha(e.value) || hoy(); try { d.showPicker(); } catch (x) { d.focus(); } };
          d.onchange = () => { e.value = fmt(d.value); };
        }
        if (f.t === 'animal') { const m = c.querySelector('[data-c="' + f.k + '"] [data-an]'); const p = () => { const l = e.value.trim() ? hallar(e.value, f.f) : null; m.textContent = !l ? 'Escanee el chip o escriba el arete o el nombre' : l.length === 1 ? '✓ ' + rotulo(l[0]) : l.length ? 'Hay ' + l.length + ' con ese dato: ' + l.slice(0, 4).map(rotulo).join(', ') : 'No encontrado'; }; e.addEventListener('input', p); p(); }
        // El lector manda Enter al final: pasa al siguiente campo, nunca guarda solo.
        if (e.tagName === 'INPUT') e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); const v = [...c.querySelectorAll('[data-k]')].filter(x => x.offsetParent), i = v.indexOf(e); (v[i + 1] || c.querySelector('[data-ok]')).focus(); } });
      });
      visibles();
      c.querySelector('[data-x]').onclick = () => fin(null);
      c.querySelector('[data-ok]').onclick = async () => {
        const v = crudo(), r = {}; let malo = null;
        const falla = (f, t) => { if (!malo) malo = [f, t]; };
        campos.forEach(f => {
          let x = v[f.k];
          if (f.si && !f.si(v)) { r[f.k] = f.t === 'num' ? null : ''; return; }
          if (f.req && !x) return falla(f, 'Falta llenar «' + f.n + '».');
          if (f.t === 'num') { if (x === '') x = null; else { x = num(x); if (isNaN(x)) return falla(f, '«' + f.n + '» debe ser un número.'); if (x < (f.min == null ? 0 : f.min)) return falla(f, '«' + f.n + '» no puede ser menor que ' + (f.min || 0) + '.'); if (f.pos && x <= 0) return falla(f, '«' + f.n + '» debe ser mayor que cero.'); if (f.ent && x % 1) return falla(f, '«' + f.n + '» debe ser un número entero.'); } }
          if (f.t === 'fecha' && x) { x = parseFecha(x); if (!x) return falla(f, '«' + f.n + '» no es una fecha válida (dd/mm/aaaa).'); if (!f.futuro && x > hoy()) return falla(f, '«' + f.n + '» no puede ser una fecha futura.'); }
          if (f.t === 'animal' && x) { const l = hallar(x, f.f); if (l.length !== 1) return falla(f, l.length ? 'Hay ' + l.length + ' animales con «' + x + '». Use el chip.' : 'No se encontró «' + x + '» para «' + f.n + '».'); x = l[0].id; }
          r[f.k] = x;
        });
        if (!malo && revisar) { const t = await revisar(r); if (t) malo = [null, t]; }
        if (malo) { err.textContent = malo[1]; if (malo[0]) el(malo[0].k).focus(); else err.scrollIntoView({ block: 'nearest' }); return; }
        fin(r);
      };
      const p = c.querySelector('[data-k]'); if (p && !matchMedia('(pointer:coarse)').matches) p.focus();
    });
}
const pedirClave = async (para, texto = '') => !!(await formulario(para, [{ k: 'c', n: 'Clave del dueño', t: 'clave', req: 1 }], { texto, boton: 'Continuar', revisar: async r => await claveBuena(r.c) ? '' : 'Clave incorrecta. No se cambió nada.' }));
const claveBuena = async c => (await sha(C.sal + c.trim())) === C.clave || (await sha(C.sal + c.trim().toUpperCase())) === C.rescate;

/* ---------- dibujos ---------- */
function linea(pts, unidad) {        // pts: [[fecha, valor]]
  if (pts.length < 2) return '';
  const W = 640, H = 190, x0 = 50, v = pts.map(p => p[1]), t = pts.map(p => aDia(p[0]));
  let mn = Math.min(...v), mx = Math.max(...v); if (mn === mx) { mn -= 1; mx += 1; }
  const a = Math.min(...t), b = Math.max(...t), X = d => x0 + 10 + (b === a ? 0 : (d - a) / (b - a)) * (W - x0 - 30), Y = y => 20 + (mx - y) / (mx - mn) * (H - 55);
  return '<div class="tabla"><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;min-width:420px;max-width:820px;display:block" role="img" aria-label="Gráfica de ' + f1(v[0]) + ' a ' + f1(v[v.length - 1]) + ' ' + unidad + '">' +
    [mn, (mn + mx) / 2, mx].map(y => '<line x1="' + x0 + '" x2="' + (W - 10) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" stroke="#ead9d2"/><text x="' + (x0 - 6) + '" y="' + (Y(y) + 4) + '" text-anchor="end" font-size="12" fill="#6b5a54">' + f1(y) + '</text>').join('') +
    '<polyline fill="none" stroke="#ff5722" stroke-width="2.5" points="' + pts.map((p, i) => X(t[i]) + ',' + Y(p[1])).join(' ') + '"/>' +
    pts.map((p, i) => '<circle cx="' + X(t[i]) + '" cy="' + Y(p[1]) + '" r="4" fill="#ff5722"><title>' + fmt(p[0]) + ': ' + f1(p[1]) + ' ' + unidad + '</title></circle>').join('') +
    '<text x="' + x0 + '" y="' + (H - 8) + '" font-size="12" fill="#6b5a54">' + fmt(pts[0][0]) + '</text><text x="' + (W - 10) + '" y="' + (H - 8) + '" text-anchor="end" font-size="12" fill="#6b5a54">' + fmt(pts[pts.length - 1][0]) + '</text></svg></div>';
}
function tabla(cab, filas, pie, nums = []) {
  const cl = i => nums.includes(i) ? ' class="n"' : '';
  return '<div class="tabla"><table><thead><tr>' + cab.map((c, i) => '<th' + cl(i) + '>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + (filas.length ? filas.map(f => '<tr>' + f.map((c, i) => '<td' + cl(i) + '>' + esc(c) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + cab.length + '">Sin datos</td></tr>') + '</tbody>' + (pie ? '<tfoot><tr>' + pie.map((c, i) => '<td' + cl(i) + '>' + esc(c) + '</td>').join('') + '</tr></tfoot>' : '') + '</table></div>';
}
