'use strict';
/* Cada reporte devuelve {titulo, lineas, tablas:[{t, cab, filas, pie, n(columnas numéricas)}]}. La misma tabla sirve para pantalla, PDF y Excel. */
const rango = [{ k: 'd', n: 'Desde', t: 'fecha', req: 1 }, { k: 'h', n: 'Hasta', t: 'fecha', req: 1 }];
const enR = (l, p) => l.filter(x => x.fecha >= p.d && x.fecha <= p.h).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
const lr = p => 'Desde el ' + fmt(p.d) + ' hasta el ' + fmt(p.h);
const nA = id => { const a = D.animal && D.animal.get(id); return a ? rotulo(a) : ''; };
const mon = x => (C.moneda || 'RD$') + ' ' + f2(x);
const deEsp = t => todos(t).filter(x => { const a = D.animal && D.animal.get(x.animal); return a && a.esp === E; });
const REP = {
  hato: { n: 'Inventario de animales', gen: () => {
    const l = activos(), g = {}; l.forEach(a => { const k = etapa(a); g[k] = (g[k] || 0) + 1; });
    return { titulo: 'INVENTARIO DE ANIMALES', lineas: [nAnim(l.length) + ' en la finca'], tablas: [{ t: 'Por etapa', cab: ['Etapa', 'Cantidad'], filas: Object.entries(g), n: [1] },
      { t: 'Detalle', cab: ['Microchip', 'Segundo chip', esp().arete || 'Arete', 'Nombre', 'Etapa', 'Sexo', esp().raza || 'Raza', esp().color || 'Color', 'Edad', 'Grupo', 'Último peso ' + Uni()], filas: l.map(a => { const u = ultPeso(a); return [a.p, a.s, a.arete, a.nombre, etapa(a), a.sexo, a.raza, a.color, edad(a), nomGrupo(a), u ? fp(u.peso) : '']; }), n: [10] }] };
  } },
  hoy: { n: 'Resumen del pesaje', gen: () => {
    const j = jor(); if (!j.fecha) throw new Error('Todavía no hay jornada de pesaje.');
    const gs = {}; let T = [0, 0, 0];
    activosYSalidos().forEach(a => { const p = pesos(a).find(x => x.fecha === j.fecha); if (!p) return; const pr = pesos(a).filter(x => x.fecha < j.fecha).pop(), k = (ver('grupo', p.grupo) || { nombre: 'Sin grupo' }).nombre, r = gs[k] = gs[k] || [0, 0, 0], c = pr ? p.peso - pr.peso : 0; r[0]++; r[1] += p.peso; r[2] += c; T[0]++; T[1] += p.peso; T[2] += c; });
    return { titulo: 'RESUMEN DEL PESAJE DEL ' + fmt(j.fecha), lineas: ['Ciclo ' + j.ciclo + ', pesaje ' + j.n + ' de 7. Operador: ' + (C.operador || '—'), (T[0] === 1 ? 'El animal pesado ha ' : 'Los ' + T[0] + ' animales pesados han ') + (T[2] < 0 ? 'perdido ' : 'ganado ') + fp(Math.abs(T[2])) + ' ' + Uni() + ' respecto a su pesaje anterior.'],
      tablas: [{ cab: ['Grupo', 'Pesados', 'Total ' + Uni(), 'Ganado o perdido ' + Uni()], filas: Object.entries(gs).map(([k, r]) => [k, r[0], fp(r[1]), fpS(r[2])]), pie: ['TOTAL', T[0], fp(T[1]), fpS(T[2])], n: [1, 2, 3] }] };
  } },
  nodet: { n: 'Animales no detectados', gen: () => { const l = noDetectados(), j = jor(); return { titulo: 'ANIMALES NO DETECTADOS EN EL PESAJE', lineas: [j.fecha ? 'Jornada del ' + fmt(j.fecha) + '. No detectados: ' + l.length : 'Sin jornada iniciada.'], tablas: [{ cab: ['Microchip', 'Arete', 'Nombre', 'Etapa', 'Grupo', 'Último peso ' + Uni(), 'Fecha'], filas: l.map(a => { const u = ultPeso(a); return [chipDe(a), a.arete, a.nombre, etapa(a), nomGrupo(a), u ? fp(u.peso) : '', u ? fmt(u.fecha) : '']; }), n: [5] }] }; } },
  pesos: { n: 'Pesos desde – hasta', p: () => rango, gen: p => {
    let ki = 0, kf = 0; const filas = [];
    activosYSalidos().forEach(a => { const l = pesos(a).filter(x => x.fecha >= p.d && x.fecha <= p.h); if (!l.length) return; const x = l[0], y = l[l.length - 1], d = dias(x.fecha, y.fecha); ki += x.peso; kf += y.peso; filas.push([chipDe(a), a.arete, a.nombre, nomGrupo(a), fmt(x.fecha), fp(x.peso), fmt(y.fecha), fp(y.peso), fpS(y.peso - x.peso), d ? f2((y.peso - x.peso) / d) : '']); });
    return { titulo: 'PESOS DESDE – HASTA', lineas: [lr(p), 'Diferencia total: ' + fpS(kf - ki) + ' ' + Uni()], tablas: [{ cab: ['Microchip', 'Arete', 'Nombre', 'Grupo', 'Primer pesaje', Uni(), 'Último pesaje', Uni(), 'Diferencia', 'Por día'], filas, pie: ['TOTAL', '', '', '', '', fp(ki), '', fp(kf), fpS(kf - ki), ''], n: [5, 7, 8, 9] }] };
  } },
  comp: { n: 'Comparación entre pesajes', p: () => { const j = jor(), op = j.fechas.map((f, i) => [String(i + 1), 'Pesaje ' + (i + 1) + ' (' + fmt(f) + ')']); if (op.length < 2) throw new Error('Hacen falta al menos dos pesajes en este ciclo.'); return [{ k: 'a', n: 'Pesaje A', t: 'sel', op, req: 1, v: '1' }, { k: 'b', n: 'Pesaje B', t: 'sel', op, req: 1, v: String(op.length) }]; }, gen: p => {
    const j = jor(); let sa = 0, sb = 0; const filas = [];
    const de_ = (a, n) => pesos(a).find(x => x.ciclo === j.ciclo && x.n === +n);
    activos().forEach(a => { const x = de_(a, p.a), y = de_(a, p.b); if (!x && !y) return; if (x && y) { sa += x.peso; sb += y.peso; } filas.push([chipDe(a), a.arete, a.nombre, nomGrupo(a), x ? fp(x.peso) : '', y ? fp(y.peso) : '', x && y ? fpS(y.peso - x.peso) : '', x && y && x.peso ? f1((y.peso - x.peso) / x.peso * 100) + '%' : '']); });
    return { titulo: 'COMPARACIÓN ENTRE PESAJES', lineas: ['Ciclo ' + j.ciclo + '. Pesaje ' + p.a + ' (' + fmt(j.fechas[p.a - 1]) + ') contra pesaje ' + p.b + ' (' + fmt(j.fechas[p.b - 1]) + ')', 'El total solo suma los animales que tienen los dos pesajes.'], tablas: [{ cab: ['Microchip', 'Arete', 'Nombre', 'Grupo', 'A ' + Uni(), 'B ' + Uni(), 'Diferencia', 'Cambio'], filas, pie: ['TOTAL', '', '', '', fp(sa), fp(sb), fpS(sb - sa), sa ? f1((sb - sa) / sa * 100) + '%' : ''], n: [4, 5, 6, 7] }] };
  } },
  repro: { n: 'Reproducción', gen: () => {
    const h = activos().filter(a => a.sexo === 'Hembra');
    if (esp().huevo) return { titulo: 'NIDADAS', lineas: [], tablas: [{ cab: ['Gallina', 'Gallo', 'Fecha', 'Huevos', 'Fértiles', 'Nacimiento probable', 'Nacidos'], filas: h.flatMap(a => nidadas(a).map(x => [rotulo(a), nA(x.n.toro), fmt(x.n.fecha), x.n.huevos, x.rev ? x.rev.fertiles : '', x.nace ? '' : fmt(mas(x.n.fecha, 21)), x.nace ? x.nace.machos + x.nace.hembras : ''])), n: [3, 4, 6] }] };
    const l = h.map(a => [a, repro(a)]).sort((x, y) => (x[1].prob || '9') < (y[1].prob || '9') ? -1 : 1), c = k => l.filter(x => x[1].est === k).length;
    return { titulo: 'REPRODUCCIÓN', lineas: ['Preñadas: ' + c('Preñada') + '. Servidas sin revisar: ' + c('Servida') + '. Abiertas: ' + c('Abierta') + '.'], tablas: [{ cab: ['Microchip', 'Arete', 'Nombre', 'Etapa', 'Estado', 'Servicio', esp().padre, 'Parto probable', 'Partos', 'Último parto'], filas: l.map(([a, s]) => [chipDe(a), a.arete, a.nombre, etapa(a), s.est, s.serv ? fmt(s.serv.fecha) : '', s.serv ? nA(s.serv.toro) || s.serv.toroTxt : '', fmt(s.prob), s.partos, s.ult ? fmt(s.ult.fecha) : '']), n: [8] }] };
  } },
  leche: { n: 'Producción de leche', si: e => e.leche, p: () => rango, gen: p => {
    const l = enR(deEsp('leche'), p), porA = {}, porD = {}; l.forEach(x => { const r = porA[x.animal] = porA[x.animal] || [0, new Set()]; r[0] += x.litros; r[1].add(x.fecha); porD[x.fecha] = (porD[x.fecha] || 0) + x.litros; });
    const t = suma(l, x => x.litros), nd = Object.keys(porD).length;
    return { titulo: 'PRODUCCIÓN DE LECHE', lineas: [lr(p), 'Total: ' + f1(t) + ' litros' + (nd ? '. Promedio por día de ordeño: ' + f1(t / nd) : '')], tablas: [{ t: 'Por animal', cab: ['Animal', 'Litros', 'Días', 'Litros por día'], filas: Object.entries(porA).sort((a, b) => b[1][0] - a[1][0]).map(([k, r]) => [nA(k), f1(r[0]), r[1].size, f1(r[0] / r[1].size)]), pie: ['TOTAL', f1(t), '', ''], n: [1, 2, 3] }, { t: 'Por día', cab: ['Fecha', 'Litros'], filas: Object.entries(porD).map(([k, v]) => [fmt(k), f1(v)]), n: [1] }] };
  } },
  salud: { n: 'Salud y tratamientos', p: () => rango, gen: p => { const l = enR(deEsp('salud'), p), t = suma(l, x => x.costo); return { titulo: 'SALUD Y TRATAMIENTOS', lineas: [lr(p)], tablas: [{ cab: ['Fecha', 'Animal', 'Tipo', 'Producto', 'Dosis', 'Próxima', 'Veterinario', 'Costo'], filas: l.map(x => [fmt(x.fecha), nA(x.animal), x.tipo, x.producto, x.dosis, fmt(x.proxima), x.vet, x.costo ? f2(x.costo) : '']), pie: ['TOTAL', '', '', '', '', '', '', f2(t)], n: [7] }] }; } },
  lotes: { n: 'Lotes de aves', lote: 1, p: () => rango, gen: p => ({ titulo: 'LOTES DE AVES', lineas: [lr(p)], tablas: [{ cab: ['Lote', 'Clase', 'Inicio', 'Entraron', 'Vivas', 'Muertas', 'Mortalidad', 'Huevos en el período'], filas: todos('lote').map(l => { const m = suma(movLote(l).filter(x => x.tipo === 'Muertes'), x => x.cant); return [l.nombre, l.clase, fmt(l.fecha), l.cant, avesVivas(l), m, l.cant ? f1(m / l.cant * 100) + '%' : '', suma(enR(movLote(l), p).filter(x => x.tipo === 'Huevos'), x => x.cant)]; }), n: [3, 4, 5, 6, 7] }] }) },
  inv: { n: 'Alimento e inventario', com: 1, p: () => rango, gen: p => ({ titulo: 'ALIMENTO E INVENTARIO', lineas: [lr(p)], tablas: [{ t: 'Existencia actual', cab: ['Artículo', 'Clase', 'Existencia', 'Unidad', 'Mínimo', 'Costo por unidad'], filas: todos('item').map(i => [i.nombre, i.clase, f1(existencia(i)), i.unidad, i.minimo ? f1(i.minimo) : '', f2(costoUnidad(i))]), n: [2, 4, 5] }, { t: 'Movimientos', cab: ['Fecha', 'Artículo', 'Movimiento', 'Cantidad', 'Grupo o lote', 'Costo'], filas: enR(todos('inv'), p).map(m => [fmt(m.fecha), (ver('item', m.item) || {}).nombre, m.tipo, f1(m.cant), (ver('grupo', m.grupo) || ver('lote', m.grupo) || {}).nombre, m.costo ? f2(m.costo) : '']), n: [3, 5] }] }) },
  dinero: { n: 'Ingresos y gastos', com: 1, p: () => rango, gen: p => {
    const l = enR(todos('dinero'), p), c = {}; l.forEach(x => { const k = x.tipo + '|' + x.cat; c[k] = (c[k] || 0) + x.monto; }); const i = suma(l.filter(x => x.tipo === 'Ingreso'), x => x.monto), g = suma(l.filter(x => x.tipo === 'Gasto'), x => x.monto);
    return { titulo: 'INGRESOS Y GASTOS', lineas: [lr(p), 'Ingresos: ' + mon(i) + '. Gastos: ' + mon(g) + '. Resultado: ' + mon(i - g)], tablas: [{ t: 'Por categoría', cab: ['Tipo', 'Categoría', 'Monto'], filas: Object.entries(c).sort((a, b) => a[0] < b[0] ? 1 : -1).map(([k, v]) => k.split('|').concat(f2(v))), n: [2] }, { t: 'Detalle', cab: ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto'], filas: l.map(x => [fmt(x.fecha), x.tipo, x.cat, x.desc, f2(x.monto)]), n: [4] }] };
  } },
  salidas: { n: 'Salidas (venta, matadero y bajas)', p: () => rango, gen: p => { const l = enR(todos('salida').filter(s => s.esp === E), p); return { titulo: 'SALIDAS DE ANIMALES', lineas: [lr(p)], tablas: [{ cab: ['Fecha', 'Motivo', 'Animal', 'Etapa', 'Peso inicial', 'Peso final', 'A quién', 'Precio'], filas: l.flatMap(s => s.lista.map(x => [fmt(s.fecha), s.tipo, x.rot, x.etapa, x.ini == null ? '' : fp(x.ini), x.fin == null ? '' : fp(x.fin), s.quien, x.precio ? f2(x.precio) : ''])), pie: ['TOTAL', '', '', '', '', '', '', f2(suma(l, s => s.total))], n: [4, 5, 7] }] }; } }
};
const activosYSalidos = () => todos('animal').filter(a => a.esp === E);
const TIT_SALIDA = { Venta: 'REPORTE DE VENTA DE ANIMALES', Matadero: 'REPORTE DE ENVÍO A MATADERO', Muerte: 'REPORTE DE ANIMALES FALLECIDOS', 'Robo o pérdida': 'REPORTE DE ROBO O PÉRDIDA' };
function repSalida(s) {
  const c = s.lista.filter(x => x.ini != null), i = suma(c, x => x.ini), f = suma(c, x => x.fin), e = ESPECIES[s.esp];
  return { titulo: TIT_SALIDA[s.tipo], lineas: ['Fecha: ' + fmt(s.fecha) + '. ' + nAnim(s.lista.length) + '. Operador: ' + (s.operador || '—'), s.quien ? (s.tipo === 'Venta' ? 'Comprador: ' : 'Destino o persona: ') + s.quien : '', s.notas].filter(Boolean),
    tablas: [{ cab: ['Microchip', 'Segundo chip', 'Animal', 'Etapa', 'Sexo', 'Grupo', 'Peso inicial', 'Peso final', 'Diferencia', 'Precio'], filas: s.lista.map(x => [x.p, x.s, x.rot, x.etapa, x.sexo, x.grupo, x.ini == null ? '' : fp(x.ini, e), x.fin == null ? '' : fp(x.fin, e), x.ini == null ? '' : fpS(x.fin - x.ini, e), x.precio ? f2(x.precio) : '']), pie: ['TOTAL', '', '', '', '', '', fp(i, e), fp(f, e), fpS(f - i, e), s.total ? f2(s.total) : ''], n: [6, 7, 8, 9] }] };
}
function repFicha(a) {
  const n = id => nA(id), u = pesos(a), T = [];
  T.push({ t: 'Datos', cab: ['Dato', 'Valor'], filas: datosFicha(a) });
  const m = ver('animal', a.madre), p = ver('animal', a.padre);
  T.push({ t: 'Genealogía', cab: ['Parentesco', 'Animal'], filas: [['Madre', n(a.madre) || a.madreTxt], ['Padre', n(a.padre) || a.padreTxt], ['Abuela materna', m ? n(m.madre) || m.madreTxt : ''], ['Abuelo materno', m ? n(m.padre) || m.padreTxt : ''], ['Abuela paterna', p ? n(p.madre) || p.madreTxt : ''], ['Abuelo paterno', p ? n(p.padre) || p.padreTxt : '']].map(x => [x[0], x[1] || 'Sin dato']).concat(hijos(a).map(h => [conSexo(h, 'Hijo', 'Hija'), rotulo(h)])) });
  if (u.length) T.push({ t: 'Pesos', cab: ['Fecha', Uni(), 'Cambio'], filas: u.map((x, i) => [fmt(x.fecha), fp(x.peso, esp(a)), i ? fpS(x.peso - u[i - 1].peso, esp(a)) : '']), n: [1, 2] });
  const s = de('salud', a.id); if (s.length) T.push({ t: 'Salud', cab: ['Fecha', 'Tipo', 'Producto', 'Dosis', 'Próxima', 'Notas'], filas: s.map(x => [fmt(x.fecha), x.tipo, x.producto, x.dosis, fmt(x.proxima), x.notas]) });
  const r = de('repro', a.id); if (r.length) T.push({ t: 'Reproducción', cab: ['Fecha', 'Evento', 'Detalle'], filas: r.map(x => [fmt(x.fecha), nomEvento(a, x), detEvento(a, x)]) });
  const l = de('leche', a.id); if (l.length) T.push({ t: 'Leche', cab: ['Total litros', 'Días de ordeño'], filas: [[f1(suma(l, x => x.litros)), new Set(l.map(x => x.fecha)).size]] });
  return { titulo: 'FICHA DE ' + rotulo(a), lineas: [], tablas: T, foto: a.foto ? a.foto.n : '' };
}
const EV_HUEVO = { Nidada: 'Huevos a incubar', 'Revisión': 'Revisión de huevos', Parto: 'Nacimiento' };
const nomEvento = (a, r) => esp(a).huevo ? EV_HUEVO[r.tipo] || r.tipo : r.tipo === 'Revisión' ? 'Revisión de preñez' : r.tipo;
function detEvento(a, r) {
  const t = nA(r.toro) || r.toroTxt || '', q = [];
  if (r.tipo === 'Servicio') q.push(r.metodo, t); if (r.tipo === 'Nidada') q.push(plural(r.huevos, 'huevo', 'huevos'), t ? 'con ' + t : '');
  if (r.tipo === 'Revisión') q.push(esp(a).huevo ? plural(r.fertiles, 'fértil', 'fértiles') : r.resultado, r.dias ? r.dias + ' días de preñez' : '');
  if (r.tipo === 'Parto') q.push(plural(r.machos, 'macho', 'machos') + ' y ' + plural(r.hembras, 'hembra', 'hembras'), r.muertos ? plural(r.muertos, 'nació muerto', 'nacieron muertos') : '');
  q.push(r.notas); return q.filter(Boolean).join(', ');
}

/* ----- PDF y Excel ----- */
let fuentes = null;
async function cargarFuentes() {
  if (fuentes) return fuentes;
  const b = async f => { const u = new Uint8Array(await (await fetch(f)).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  return fuentes = [await b('fonts/roboto.ttf'), await b('fonts/robotob.ttf')];
}
const arcNombre = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) + '_' + sello();
async function fotoB64(n) { const r = await fetch(urlFoto(n)); const b = await r.blob(); return new Promise(k => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b); }); }
async function hacerPDF(r) {
  const [n, b] = await cargarFuentes(), d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter', compress: true });
  d.addFileToVFS('R.ttf', n); d.addFont('R.ttf', 'R', 'normal'); d.addFileToVFS('B.ttf', b); d.addFont('B.ttf', 'R', 'bold');
  d.setFont('R', 'normal'); d.setFontSize(10); d.setTextColor(107, 90, 84); d.text(C.finca + (r.titulo.startsWith('FICHA') || r.com ? '' : ' · ' + ESPECIES[r.esp || E].nombre), 14, 13);
  d.setFont('R', 'bold'); d.setFontSize(15); d.setTextColor(201, 58, 11); d.text(r.titulo, 14, 20);
  d.setFont('R', 'normal'); d.setFontSize(10); d.setTextColor(30); let y = 27;
  r.lineas.filter(Boolean).forEach(l => { d.splitTextToSize(l, 250).forEach(x => { d.text(x, 14, y); y += 5.5; }); });
  let ancho = 14;
  if (r.foto) { try { const f = await fotoB64(r.foto), p = d.getImageProperties(f), k = Math.min(62 / p.width, 52 / p.height); d.addImage(f, 'JPEG', 265 - p.width * k, 12, p.width * k, p.height * k); ancho = 84; } catch (e) { } }
  r.tablas.forEach((t, i) => {
    if (y > 185) { d.addPage(); y = 16; }
    if (t.t) { d.setFont('R', 'bold'); d.setFontSize(11); d.text(t.t, 14, y + 3); y += 6; d.setFont('R', 'normal'); }
    const cs = {}; (t.n || []).forEach(c => cs[c] = { halign: 'right' });
    d.autoTable({ startY: y, head: [t.cab], body: t.filas.length ? t.filas.map(f => f.map(c => c == null ? '' : String(c))) : [[{ content: 'Sin datos', colSpan: t.cab.length }]], foot: t.pie && t.filas.length ? [t.pie] : undefined, showFoot: 'lastPage', styles: { font: 'R', fontSize: 9, cellPadding: 1.6 }, columnStyles: cs, headStyles: { fillColor: [255, 87, 34], fontStyle: 'bold' }, alternateRowStyles: { fillColor: [255, 249, 246] }, footStyles: { fillColor: [255, 235, 226], textColor: 30, fontStyle: 'bold' }, margin: { left: 14, right: i === 0 ? ancho : 14 }, didParseCell: h => { if (h.section !== 'body' && (t.n || []).includes(h.column.index)) h.cell.styles.halign = 'right'; } });
    y = d.lastAutoTable.finalY + 8;
  });
  const N = d.getNumberOfPages(); for (let i = 1; i <= N; i++) { d.setPage(i); d.setFontSize(8); d.setTextColor(107, 90, 84); d.text('Ganadero Canópolis · Generado el ' + fmt(hoy()) + ' a las ' + hora(), 14, 210); d.text('Página ' + i + ' de ' + N, 265, 210, { align: 'right' }); }
  return archivo('Reportes', arcNombre(r.titulo) + '.pdf', d.output('datauristring').split(',')[1], 'application/pdf');
}
function hacerExcel(r) {
  const wb = XLSX.utils.book_new(), us = {};
  r.tablas.forEach((t, i) => {
    const N = t.n || [], val = f => f.map((c, j) => { if (c == null) return ''; if (N.includes(j) && typeof c === 'string' && /^[+-]?[\d,]*\.?\d+$/.test(c)) return Number(c.replace(/,/g, '')); return c; });
    const ws = XLSX.utils.aoa_to_sheet([[r.titulo], ...r.lineas.map(l => [l]), [], t.cab, ...t.filas.map(val), ...(t.pie && t.filas.length ? [val(t.pie)] : [])]);
    ws['!cols'] = t.cab.map((c, j) => ({ wch: Math.min(40, Math.max(c.length, ...t.filas.map(f => String(f[j] == null ? '' : f[j]).length)) + 2) }));
    let n = (t.t || 'Reporte').slice(0, 28); if (us[n]) n += i; us[n] = 1; XLSX.utils.book_append_sheet(wb, ws, n);
  });
  return archivo('Reportes', arcNombre(r.titulo) + '.xlsx', XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
function enviar(f, asunto) {
  if (A) A.share(f.uri, f.mime, C.correos || '', asunto + ' – ' + C.finca, 'Adjunto: ' + asunto + '.\n\n' + C.finca + (C.operador ? '\n' + C.operador : ''));
  else window.__enviado = f.nombre;
}
