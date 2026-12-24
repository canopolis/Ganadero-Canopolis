'use strict';
/* Reglas del negocio. No tocan la pantalla, así se pueden probar solas. */
const esp = a => ESPECIES[(a && a.esp) || E];
const Uni = () => C.unidad || 'kg';
const fp = (x, e) => { const n = (e || ESPECIES[E]).dec || 1; return red(x, n).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n }); };
const fpS = (x, e) => (red(x, (e || ESPECIES[E]).dec || 1) >= 0 ? '+' : '') + fp(x, e);
const activos = (e = E) => todos('animal').filter(a => a.estado === 'Activo' && a.esp === e);
const chipDe = a => a.p || a.s || '';
const rotulo = a => [a.nombre, a.arete, chipDe(a)].filter(Boolean).join(' · ') || etapa(a) + ' sin identificar';
const conSexo = (a, m, h) => a.sexo === 'Hembra' ? h : m;
const meses = a => a.nac ? Math.floor(dias(a.nac, hoy()) / 30.44) : null;
function edad(a) { const m = meses(a); if (m == null) return ''; if (m < 1) return plural(Math.max(0, dias(a.nac, hoy())), 'día', 'días'); if (m < 24) return plural(m, 'mes', 'meses'); const y = Math.floor(m / 12); return y + ' años' + (m % 12 ? ' y ' + plural(m % 12, 'mes', 'meses') : ''); }
function etapa(a) {
  const e = esp(a), T = e.etapas, m = meses(a), h = a.sexo === 'Hembra';
  if (h && de('repro', a.id).some(r => r.tipo === 'Parto')) return T.ha;
  if (m == null) return h ? T.ha : a.castrado === 'Sí' ? T.mc : T.ma;
  if (m < e.joven) return h ? T.hj : T.mj;
  if (!h && a.castrado === 'Sí') return T.mc;
  return m < e.adulto || (h && !e.huevo && !e.adultaPorEdad) ? (h ? T.hm : T.mm) : (h ? T.ha : T.ma);
}
/* Microchip: Trovan de 10, ISO de 15 (con o sin espacio tras el país) */
function limpiarChip(s) { const t = String(s || '').trim().toUpperCase(); const m = t.match(/^(\d{3})\s+(\d{12})$/); return m ? m[1] + m[2] : t; }
const chipValido = c => /^[0-9A-F]{10}$/.test(c) || /^\d{15}$/.test(c);
const chipTexto = 'El microchip lleva 10 caracteres (números y letras de la A a la F) o 15 números.';
const porChip = c => { c = limpiarChip(c); return c ? todos('animal').find(a => a.p === c || a.s === c) || null : null; };
function hallar(t, filtro) {
  const c = limpiarChip(t), q = sinTilde(t.trim()); if (!q) return [];
  const l = todos('animal').filter(a => a.esp === E && (!filtro || filtro(a)));
  const x = l.filter(a => a.p === c || a.s === c); if (x.length) return x;
  const y = l.filter(a => sinTilde(a.arete) === q); if (y.length) return y;
  return l.filter(a => sinTilde(a.nombre) === q);
}
function chipRepetido(p, s, id) {
  for (const c of [p, s]) { if (!c) continue; if (!chipValido(c)) return 'El microchip «' + c + '» no es válido. ' + chipTexto; const o = porChip(c); if (o && o.id !== id) return 'El microchip ' + c + ' ya pertenece a ' + rotulo(o) + ' (' + ESPECIES[o.esp].nombre + (o.estado === 'Activo' ? '' : ', ' + o.estado.toLowerCase()) + ').'; }
  return p && p === s ? 'Los dos microchips son iguales.' : '';
}
const grupoDe = a => ver('grupo', a.grupo);
const nomGrupo = a => { const g = grupoDe(a); return g ? g.nombre : 'Sin grupo'; };
const potreroDe = a => { const g = grupoDe(a); return g && g.potrero ? ver('potrero', g.potrero) : null; };

/* ----- familia ----- */
const hijos = a => todos('animal').filter(x => x.madre === a.id || x.padre === a.id);
function esAncestro(id, de_, prof = 0) { const a = ver('animal', de_); if (!a || prof > 30) return false; return [a.madre, a.padre].some(x => x && (x === id || esAncestro(id, x, prof + 1))); }
function parentesco(a, b) {
  if (!a || !b) return '';
  if (a.madre === b.id || a.padre === b.id) return conSexo(b, 'su padre', 'su madre');
  if (b.madre === a.id || b.padre === a.id) return conSexo(b, 'su hijo', 'su hija');
  if ((a.madre && a.madre === b.madre) || (a.padre && a.padre === b.padre)) return conSexo(b, 'su hermano o medio hermano', 'su hermana o media hermana');
  if (esAncestro(b.id, a.id) || esAncestro(a.id, b.id)) return 'de su misma línea directa';
  return '';
}

/* ----- peso ----- */
const pesos = a => de('peso', a.id);
const ultPeso = a => { const l = pesos(a); return l[l.length - 1] || null; };
function gananciaDia(a) { const l = pesos(a); if (l.length < 2) return null; const x = l[0], y = l[l.length - 1], d = dias(x.fecha, y.fecha); return d ? (y.peso - x.peso) / d : null; }
const jor = (e = E) => (C.jor && C.jor[e]) || { ciclo: 1, n: 0, fecha: '', fechas: [] };
function iniciarJornada(f) {
  const j = jor();
  if (j.fecha && f < j.fecha) throw new Error('Esa fecha es anterior al último pesaje (' + fmt(j.fecha) + ').');
  if (j.fecha === f) return j;
  if (j.n >= 7) throw new Error('Ya se completaron los 7 pesajes del ciclo ' + j.ciclo + '. Cierre el ciclo primero.');
  const n = { ciclo: j.ciclo, n: j.n + 1, fecha: f, fechas: j.fechas.concat(f) };
  conf({ jor: Object.assign({}, C.jor, { [E]: n }) }); return n;
}
/* Un solo peso por animal y por día: si se repite, se corrige. */
function regPeso(a, peso, fecha, enJornada) {
  const j = jor(a.esp), ya = pesos(a).find(p => p.fecha === fecha), prev = pesos(a).filter(p => p.fecha < fecha).pop() || null;
  const enJ = enJornada || (j.fecha === fecha);
  poner(['peso', Object.assign({}, ya, { animal: a.id, fecha, peso: red(peso, 3), ciclo: enJ ? j.ciclo : ya ? ya.ciclo : 0, n: enJ ? j.n : ya ? ya.n : 0, grupo: a.grupo || '', operador: C.operador })]);
  return { antes: prev, cambio: prev ? peso - prev.peso : null, corregido: !!ya };
}
const noDetectados = () => { const j = jor(); return j.fecha ? activos().filter(a => !pesos(a).some(p => p.fecha === j.fecha)) : []; };

/* ----- reproducción ----- */
function repro(a) {
  const e = esp(a), l = de('repro', a.id); let serv = null, conf_ = null, partos = 0, ult = null, seca = null;
  l.forEach(r => {
    if (r.tipo === 'Servicio') { serv = r; conf_ = null; }
    else if (r.tipo === 'Revisión') { if (r.resultado === 'Preñada') conf_ = r; else { serv = null; conf_ = null; } }
    else if (r.tipo === 'Parto') { partos++; ult = r; serv = null; conf_ = null; seca = null; }
    else if (r.tipo === 'Aborto') { serv = null; conf_ = null; }
    else if (r.tipo === 'Secado') seca = r;
  });
  let est = 'Abierta', prob = '';
  if (conf_) { est = 'Preñada'; prob = serv ? mas(serv.fecha, e.gestacion) : conf_.dias ? mas(conf_.fecha, e.gestacion - conf_.dias) : ''; }
  else if (serv) { est = 'Servida'; prob = mas(serv.fecha, e.gestacion); }
  return { est, prob, serv, partos, ult, lactando: !!(e.leche && ult && !seca), seca };
}
/* Aves: una gallina puede tener varias nidadas a la vez, cada una por separado. */
const nidadas = a => de('repro', a.id).filter(r => r.tipo === 'Nidada').map(n => ({ n, rev: de('repro', a.id).filter(r => r.serv === n.id && r.tipo === 'Revisión').pop(), nace: de('repro', a.id).find(r => r.serv === n.id && r.tipo === 'Parto') }));
const nidAbiertas = a => nidadas(a).filter(x => !x.nace);
function crias(madre, padre, fecha, machos, hembras, grupo) {
  const r = []; [['Macho', machos], ['Hembra', hembras]].forEach(([sexo, n]) => { for (let i = 0; i < n; i++) r.push(['animal', { id: nuevoId() + i, esp: madre.esp, p: '', s: '', arete: '', nombre: '', sexo, raza: madre.raza || '', color: '', nac: fecha, madre: madre.id, padre: padre || '', grupo: grupo || '', origen: 'Nacido aquí', estado: 'Activo', castrado: '', notas: '' }]); });
  return r;
}
function regParto(a, v) { // v: fecha, machos, hembras, muertos, fichas, serv, padre, notas
  const nid = v.serv ? ver('repro', v.serv) : null, st = nid ? null : repro(a);
  const padre = v.padre || (nid ? nid.toro : st && st.serv ? st.serv.toro : '') || '';
  const cr = v.fichas ? crias(a, padre, v.fecha, v.machos, v.hembras, a.grupo) : [];
  poner(['repro', { animal: a.id, tipo: 'Parto', fecha: v.fecha, machos: v.machos, hembras: v.hembras, muertos: v.muertos, toro: padre, serv: v.serv || '', crias: cr.map(x => x[1].id), notas: v.notas || '' }], ...cr);
  return cr.map(x => ver('animal', x[1].id));
}

/* ----- salud ----- */
function retiro(a, k) { const f = de('salud', a.id).filter(s => s[k] > 0).map(s => mas(s.fecha, s[k])).filter(x => x > hoy()).sort(); return f.pop() || ''; }
const retLeche = a => retiro(a, 'rLeche'), retCarne = a => retiro(a, 'rCarne');

/* ----- inventario ----- */
const existencia = it => suma(todos('inv').filter(m => m.item === it.id), m => m.tipo === 'Consumo' ? -m.cant : +m.cant);
const costoUnidad = it => { const l = todos('inv').filter(m => m.item === it.id && m.tipo === 'Compra' && m.costo > 0); const q = suma(l, m => m.cant); return q ? suma(l, m => m.costo) / q : 0; };

/* ----- lotes de aves ----- */
const movLote = l => todos('lotemov').filter(m => m.lote === l.id).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
const avesVivas = l => l.cant - suma(movLote(l).filter(m => m.tipo === 'Muertes' || m.tipo === 'Salida'), m => m.cant);

/* ----- salida de animales ----- */
function regSalida(v) { // tipo, fecha, animales:[{id, precio}], quien, notas
  const id = nuevoId(), ests = { Venta: ['Vendido', 'Vendida'], Matadero: ['Enviado a matadero', 'Enviada a matadero'], Muerte: ['Fallecido', 'Fallecida'], 'Robo o pérdida': ['Perdido', 'Perdida'] };
  const l = v.animales.map(x => { const a = ver('animal', x.id), u = ultPeso(a), i = pesos(a)[0]; return { id: a.id, p: a.p, s: a.s, rot: rotulo(a), etapa: etapa(a), color: a.color, sexo: a.sexo, grupo: nomGrupo(a), ini: i ? i.peso : null, fin: u ? u.peso : null, precio: x.precio || 0 }; });
  const total = suma(l, x => x.precio), regs = [['salida', { id, esp: E, tipo: v.tipo, fecha: v.fecha, lista: l, quien: v.quien || '', total, notas: v.notas || '', operador: C.operador }], anotar(v.tipo + ' de ' + nAnim(l.length))];
  l.forEach(x => { const a = ver('animal', x.id); regs.push(['animal', Object.assign({}, a, { estado: conSexo(a, ...ests[v.tipo]), salida: id, fSalida: v.fecha })]); });
  if (total > 0) regs.push(['dinero', { esp: E, tipo: 'Ingreso', cat: v.tipo === 'Matadero' ? 'Matadero' : 'Venta de animales', monto: total, fecha: v.fecha, desc: nAnim(l.length) + (v.quien ? ' a ' + v.quien : ''), ref: id }]);
  poner(...regs); return ver('salida', id);
}
function anularSalida(s) {
  poner(['salida', Object.assign({}, s, { del: 1 })], ...s.lista.map(x => D.animal.get(x.id)).filter(a => a && a.salida === s.id).map(a => ['animal', Object.assign({}, a, { estado: 'Activo', salida: '', fSalida: '' })]),
    ...todos('dinero').filter(d => d.ref === s.id).map(d => ['dinero', Object.assign({}, d, { del: 1 })]), anotar('Anuló la salida del ' + fmt(s.fecha)));
}

/* ----- tareas: las automáticas salen de los registros; no se guardan ----- */
function tareas(e = E) {
  const r = [], X = ESPECIES[e];
  todos('tarea').filter(t => !t.hecha && (!t.esp || t.esp === e)).forEach(t => r.push({ f: t.fecha, t: t.texto, id: t.id, a: t.animal }));
  if (X.lotes) return ordenT(r);
  activos(e).forEach(a => {
    const n = rotulo(a), vis = new Set();
    de('salud', a.id).slice().reverse().forEach(s => { const k = s.tipo + '|' + sinTilde(s.producto); if (vis.has(k)) return; vis.add(k); if (s.proxima) r.push({ f: s.proxima, t: s.tipo + (s.producto ? ' (' + s.producto + ')' : '') + ': ' + n, a: a.id }); });
    if (a.sexo !== 'Hembra') return;
    if (X.huevo) nidAbiertas(a).forEach(({ n: nd, rev }) => { if (!rev) r.push({ f: mas(nd.fecha, X.revisar), t: 'Revisar los huevos de ' + n, a: a.id }); if (!rev || rev.fertiles !== 0) r.push({ f: mas(nd.fecha, X.gestacion), t: 'Nacimiento de la nidada de ' + n, a: a.id }); });
    else {
      const s = repro(a);
      if (s.est === 'Servida') r.push({ f: mas(s.serv.fecha, X.revisar), t: 'Revisar preñez: ' + n, a: a.id });
      if (s.est === 'Preñada' && s.prob) { r.push({ f: s.prob, t: 'Parto probable: ' + n, a: a.id }); if (s.lactando && X.secar) r.push({ f: mas(s.prob, -X.secar), t: 'Secar: ' + n, a: a.id }); }
    }
  });
  return ordenT(r);
}
const ordenT = r => r.sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
