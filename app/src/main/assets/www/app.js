'use strict';
let V = 'inicio', X = '', pila = [], st = {};
const $ = s => document.querySelector(s);
const btn = (t, a, v = '', c = '', i = '') => '<button class="btn ' + c + '" data-a="' + a + '" data-v="' + esc(v) + '">' + (i ? (i === 'especie' ? dib(E) : ico(i)) : '') + esc(t) + '</button>';
const vacio = t => '<div class="vacio">' + esc(t) + '</div>';
const eti = (t, c = '') => t ? ' <span class="eti ' + c + '">' + esc(t) + '</span>' : '';
const NOMV = () => ({ inicio: 'Inicio', animales: ESPECIES[E].nombre, lotes: 'Lotes de aves', peso: 'Pesaje', leche: 'Leche', repro: ESPECIES[E].huevo ? 'Cría e incubación' : 'Reproducción', salud: 'Salud', grupos: ESPECIES[E].huevo ? 'Grupos y espacios' : 'Grupos y potreros', inventario: 'Alimento e inventario', dinero: 'Ingresos y gastos', salida: 'Salidas', reportes: 'Reportes', tareas: 'Tareas', config: 'Configuración' });
const MENU = () => ESPECIES[E].lotes ? ['inicio', 'lotes', 'tareas', 'inventario', 'dinero', 'reportes', 'config'] : ['inicio', 'animales', 'peso', ...(ESPECIES[E].leche ? ['leche'] : []), 'repro', 'salud', 'tareas', 'grupos', 'inventario', 'dinero', 'salida', 'reportes', 'config'];

function ir(v, x = '', nuevo) { if (nuevo) pila = []; else pila.push([V, X]); V = v; X = x; pintar(); const m = $('main'); if (m) m.scrollTop = 0; }
window.atras = () => {
  if (cerrarVentana) { cerrarVentana(); return true; }
  const n = $('nav'); if (n && n.classList.contains('ver')) { n.classList.remove('ver'); return true; }
  if (pila.length) { [V, X] = pila.pop(); pintar(); return true; }
  if (C && V !== 'inicio') { ir('inicio', '', 1); return true; }
  return false;
};
function pintar() {
  const app = $('#app');
  if (!C) { app.innerHTML = '<div class="inicio"><h1>Ganadero Canópolis</h1><p>Registro de tus animales con microchip. Todo queda guardado en esta tableta y funciona sin internet.</p><div class="fila">' + btn('Empezar una finca nueva', 'crear', '', 'pri') + btn('Traer un respaldo', 'restaurar') + '</div></div>'; return; }
  if (ESPECIES[E].lotes && ['animales', 'peso', 'leche', 'repro', 'salud', 'grupos', 'salida', 'ficha'].includes(V)) V = 'inicio';
  if (V === 'leche' && !ESPECIES[E].leche) V = 'inicio';
  const N = NOMV(), y = $('main') ? $('main').scrollTop : 0;
  const tit = V === 'ficha' ? rotulo(ver('animal', X) || {}) : V === 'lote' ? (ver('lote', X) || {}).nombre : V === 'reporte' ? 'Reporte' : N[V];
  app.innerHTML = '<nav><div class="marca">Ganadero Canópolis<small>' + esc(C.finca) + '</small></div>' + MENU().map(k => '<button data-a="ir" data-v="' + k + '" class="' + (k === V ? 'act' : '') + '">' + (k === 'animales' || k === 'lotes' ? dib(E) : ico(k)) + esc(N[k]) + '</button>').join('') + '</nav><div class="cuerpo"><header>' +
    (pila.length ? '<button class="btn" data-a="atras" aria-label="Volver">' + ico('atras') + '</button>' : '') + '<button class="btn" id="menu" data-a="menu" aria-label="Menú">' + ico('menu') + '</button><h1>' + esc(tit) + '</h1>' +
    (C.especies.length > 1 ? '<button class="btn esp" data-a="especie" aria-label="Cambiar de especie">' + dib(E) + '<span>' + esc(ESPECIES[E].nombre) + '</span></button>' : '') +
    (ESPECIES[E].lotes ? '' : btn('Escanear', 'escanear', '', 'pri', 'chip')) + '</header><main>' + VISTA[V]() + '</main></div>';
  $('main').scrollTop = y;
  const c = $('#cap'); if (c) { c.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); hacer('cap', c.value); } }; c.focus({ preventScroll: true }); }
  const b = $('#busca'); if (b) b.oninput = () => { st.q = b.value; $('#res').innerHTML = listaAnimales(); };
  document.querySelectorAll('[data-f]').forEach(f => f.onchange = () => { st[f.dataset.f] = f.value; pintar(); });
}

/* ================= pantallas ================= */
const mini = a => a.foto ? '<img class="mini" loading="lazy" alt="" src="' + urlFoto(a.foto.m) + '">' : '<span class="mini">' + dib(a.esp === 'gallos' && a.sexo === 'Hembra' ? 'aves' : a.esp || E) + '</span>';
function etiquetas(a) {
  if (a.estado !== 'Activo') return eti(a.estado, 'r');
  let r = ''; if (a.sexo === 'Hembra' && !esp(a).huevo) { const s = repro(a); if (s.est !== 'Abierta') r += eti(s.est); }
  if (retLeche(a)) r += eti('Retiro de leche', 'a'); if (retCarne(a)) r += eti('Retiro de carne', 'a'); return r;
}
const filaAnimal = (a, d = '') => '<button data-a="ficha" data-v="' + a.id + '">' + mini(a) + '<span class="t">' + esc(rotulo(a)) + etiquetas(a) + '<small>' + esc([etapa(a), a.raza, edad(a), nomGrupo(a)].filter(Boolean).join(' · ')) + '</small></span><span class="d">' + d + '</span></button>';
function listaAnimales() {
  const q = sinTilde(st.q || ''), est = st.est || 'Activos';
  let l = todos('animal').filter(a => a.esp === E && (est === 'Activos') === (a.estado === 'Activo') && (!st.sexo || a.sexo === st.sexo) && (!st.grupo || (a.grupo || '-') === st.grupo));
  if (q) l = l.filter(a => sinTilde([a.nombre, a.arete, a.p, a.s, a.raza, a.color].join(' ')).includes(q));
  l.sort((a, b) => rotulo(a).localeCompare(rotulo(b), 'es', { numeric: true }));
  if (!l.length) return vacio(q || st.sexo || st.grupo || est !== 'Activos' ? 'Ningún animal coincide con la búsqueda.' : 'Todavía no hay animales. Escanea un microchip o usa «Agregar animal».');
  return '<p class="ayuda">' + nAnim(l.length) + (l.length > 200 ? '. Se muestran los primeros 200; usa la búsqueda.' : '') + '</p><div class="lista">' + l.slice(0, 200).map(a => { const u = ultPeso(a); return filaAnimal(a, u ? fp(u.peso) + ' ' + Uni() : ''); }).join('') + '</div>';
}
const opGrupos = () => todos('grupo').filter(g => !g.esp || g.esp === E).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true })).map(g => [g.id, g.nombre]);
const filtro = (k, ops, t) => '<select data-f="' + k + '" aria-label="' + t + '"><option value="">' + t + '</option>' + ops.map(([a, b]) => '<option value="' + a + '"' + (st[k] === a ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select>';
const htmlTarea = t => { const d = dias(hoy(), t.f); return '<button data-a="' + (t.id ? 'tareaHecha' : 'ficha') + '" data-v="' + (t.id || t.a) + '"><span class="t">' + esc(t.t) + '<small>' + fmt(t.f) + '</small></span>' + eti(d < 0 ? 'Atrasada ' + plural(-d, 'día', 'días') : d === 0 ? 'Hoy' : 'En ' + plural(d, 'día', 'días'), d < 0 ? 'r' : d <= 3 ? 'a' : '') + '</button>'; };
const cifra = (n, t, v) => '<button data-a="ir" data-v="' + v + '"><b>' + n + '</b><span>' + t + '</span></button>';
const itemsBajos = () => todos('item').filter(i => i.minimo > 0 && existencia(i) <= i.minimo);
function movs(l, f, tipo) { return l.length ? '<div class="lista">' + l.map(x => '<div><span class="t">' + f(x) + '</span>' + btn('Borrar', 'borrar', tipo + '|' + x.id) + '</div>').join('') + '</div>' : ''; }

const VISTA = {
  inicio() {
    const t = tareas().filter(x => dias(hoy(), x.f) <= 30), bajos = itemsBajos(), e = ESPECIES[E]; let h = '';
    const pie = '<div class="portada">' + dib(E) + '<div><b>' + esc(e.nombre) + '</b><span>' + esc(C.finca) + '</span></div></div>';
    if (e.lotes) {
      const l = todos('lote').filter(x => !x.cerrado);
      h = '<div class="cifras">' + cifra(suma(l, avesVivas), 'aves vivas', 'lotes') + cifra(l.length, l.length === 1 ? 'lote activo' : 'lotes activos', 'lotes') + cifra(suma(todos('lotemov').filter(m => m.tipo === 'Huevos' && m.fecha === hoy()), m => m.cant), 'huevos hoy', 'lotes') + '</div><h2>Anotar</h2><div class="accesos">' + btn('Agregar lote', 'nuevoLote', '', '', 'mas') + btn('Huevos, muertes o peso', 'ir', 'lotes', '', 'especie') + btn('Gastos e ingresos', 'ir', 'dinero', '', 'dinero') + '</div>';
    } else {
      const l = activos(), hem = l.filter(a => a.sexo === 'Hembra');
      h = '<div class="cifras">' + cifra(l.length, l.length === 1 ? 'animal' : 'animales', 'animales') + (e.huevo ? cifra(suma(hem, a => nidAbiertas(a).length), 'nidadas incubando', 'repro') : cifra(hem.filter(a => repro(a).est === 'Preñada').length, 'preñadas', 'repro')) +
        (e.leche ? cifra(f1(suma(deEsp('leche').filter(x => x.fecha === hoy()), x => x.litros)), 'litros hoy', 'leche') : '') + cifra(t.filter(x => x.f <= hoy()).length, 'tareas para hoy', 'tareas') + '</div>' +
        '<h2>Anotar</h2><div class="accesos">' + btn('Pesar animales', 'ir', 'peso', '', 'peso') + (e.leche ? btn('Anotar leche', 'ir', 'leche', '', 'leche') : '') + btn('Vacuna o tratamiento', 'nuevaSalud', '', '', 'salud') + btn(e.huevo ? 'Huevos a incubar' : 'Servicio o parto', 'nuevoRepro', '', '', 'repro') + btn('Agregar animal', 'nuevoAnimal', '', '', 'mas') + btn('Venta o matadero', 'ir', 'salida', '', 'salida') + '</div>';
    }
    if (bajos.length) h += '<div class="aviso">Queda poco: ' + bajos.map(i => esc(i.nombre) + ' (' + f1(existencia(i)) + ' ' + esc(i.unidad) + ')').join(', ') + '</div>';
    return pie + h + '<h2>Próximos 30 días</h2>' + (t.length ? '<div class="lista">' + t.slice(0, 12).map(htmlTarea).join('') + '</div>' + (t.length > 12 ? '<div class="fila">' + btn('Ver las ' + t.length, 'ir', 'tareas') + '</div>' : '') : vacio('No hay nada pendiente.'));
  },
  animales() {
    return '<div class="fila"><input id="busca" class="crece" placeholder="Buscar por chip, ' + (esp().arete || 'arete').toLowerCase() + ', nombre, ' + (esp().raza || 'raza').toLowerCase() + '…" value="' + esc(st.q || '') + '">' + btn('Agregar animal', 'nuevoAnimal', '', 'pri', 'mas') + '</div><div class="fila">' + filtro('sexo', [['Macho', 'Machos'], ['Hembra', 'Hembras']], 'Machos y hembras') + filtro('grupo', opGrupos().concat([['-', 'Sin grupo']]), 'Todos los grupos') + filtro('est', [['Salidos', 'Vendidos y bajas']], 'En la finca') + '</div><div id="res">' + listaAnimales() + '</div>';
  },
  ficha() {
    const a = ver('animal', X); if (!a) return vacio('Este animal ya no existe.');
    const e = esp(a), h = a.sexo === 'Hembra', act = a.estado === 'Activo', P = [['datos', 'Datos'], ['familia', 'Familia'], ['salud', 'Salud'], ['peso', 'Peso'], ...(h ? [['repro', e.huevo ? 'Nidadas' : 'Reproducción']] : []), ...(h && e.leche ? [['leche', 'Leche']] : [])], p = P.some(x => x[0] === st.p) ? st.p : 'datos';
    let c = '';
    if (p === 'datos') c = '<dl>' + datosFicha(a).map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v || '—') + '</dd></div>').join('') + '</dl><div class="fila">' + btn('Editar datos', 'editarAnimal', a.id) + btn('Ficha en PDF', 'fichaPDF', a.id) + (act ? btn('Dar salida', 'salidaDe', a.id) : '') + btn('Borrar ficha', 'borrarAnimal', a.id, 'peligro') + '</div>';
    if (p === 'familia') {
      const cel = (id, txt, par) => { const o = ver('animal', id); return o ? '<button data-a="ficha" data-v="' + o.id + '"><small>' + par + '</small>' + esc(rotulo(o)) + '</button>' : '<p><small>' + par + '</small>' + esc(txt || 'Sin dato') + '</p>'; }, m = ver('animal', a.madre) || {}, f = ver('animal', a.padre) || {};
      c = '<div class="tabla" style="padding:12px"><div class="arbol"><p><small>' + esc(etapa(a)) + '</small>' + esc(rotulo(a)) + '</p><div>' + cel(a.madre, a.madreTxt, 'Madre') + cel(a.padre, a.padreTxt, 'Padre') + '</div><div>' + cel(m.madre, m.madreTxt, 'Abuela materna') + cel(m.padre, m.padreTxt, 'Abuelo materno') + cel(f.madre, f.madreTxt, 'Abuela paterna') + cel(f.padre, f.padreTxt, 'Abuelo paterno') + '</div></div></div>';
      const hs = hijos(a); c += '<div class="fila">' + btn('Poner madre o padre', 'padres', a.id) + '</div><h2>Hijos (' + hs.length + ')</h2>' + (hs.length ? '<div class="lista">' + hs.map(x => filaAnimal(x)).join('') + '</div>' : vacio('Sin hijos registrados.'));
    }
    if (p === 'salud') { const rl = retLeche(a), rc = retCarne(a); c = (rl ? '<div class="aviso">No usar la leche hasta el ' + fmt(rl) + '.</div>' : '') + (rc ? '<div class="aviso">No enviar a matadero hasta el ' + fmt(rc) + '.</div>' : '') + (act ? '<div class="fila">' + btn('Agregar vacuna o tratamiento', 'nuevaSalud', a.id, 'pri', 'mas') + '</div>' : '') + (movs(de('salud', a.id).slice().reverse(), x => esc(x.tipo + (x.producto ? ': ' + x.producto : '')) + '<small>' + esc([fmt(x.fecha), x.dosis, x.proxima && 'próxima ' + fmt(x.proxima), x.vet, x.notas].filter(Boolean).join(' · ')) + '</small>', 'salud') || vacio('Sin registros de salud.')); }
    if (p === 'peso') { const l = pesos(a), g = gananciaDia(a); c = (act ? '<div class="fila">' + btn('Agregar peso', 'nuevoPeso', a.id, 'pri', 'mas') + '</div>' : '') + (g != null ? '<p>Ganancia promedio: <b>' + f2(g) + ' ' + Uni() + ' por día</b></p>' : '') + linea(l.map(x => [x.fecha, x.peso]), Uni()) + (movs(l.map((x, i) => [x, i]).reverse().map(([x, i]) => Object.assign({ c: i ? x.peso - l[i - 1].peso : null }, x)), x => fp(x.peso, e) + ' ' + Uni() + (x.c == null ? '' : ' <span class="' + (x.c < 0 ? 'r-txt' : 'v-txt') + '">' + fpS(x.c, e) + '</span>') + '<small>' + fmt(x.fecha) + '</small>', 'peso') || vacio('Sin pesos.')); }
    if (p === 'repro') { let s = ''; if (!e.huevo) { const r = repro(a); s = '<p>Estado: <b>' + r.est + '</b>' + (r.prob ? '. Parto probable: <b>' + fmt(r.prob) + '</b>' : '') + '. Partos: <b>' + r.partos + '</b></p>'; } c = s + (act ? '<div class="fila">' + btn(e.huevo ? 'Agregar evento de cría' : 'Agregar evento', 'nuevoRepro', a.id, 'pri', 'mas') + '</div>' : '') + (movs(de('repro', a.id).slice().reverse(), x => esc(nomEvento(a, x)) + '<small>' + esc([fmt(x.fecha), detEvento(a, x)].filter(Boolean).join(' · ')) + '</small>', 'repro') || vacio('Sin eventos de reproducción.')); }
    if (p === 'leche') { const l = de('leche', a.id), d = {}; l.forEach(x => d[x.fecha] = (d[x.fecha] || 0) + x.litros); const u = Object.entries(d); c = (u.length ? '<p>Total: <b>' + f1(suma(l, x => x.litros)) + ' litros</b>. Promedio: <b>' + f1(suma(l, x => x.litros) / u.length) + ' por día</b></p>' : '') + linea(u.slice(-60), 'litros') + (movs(l.slice().reverse().slice(0, 60), x => f1(x.litros) + ' litros<small>' + fmt(x.fecha) + ' · ' + x.turno + '</small>', 'leche') || vacio('Sin leche registrada.')); }
    return '<div class="ficha"><button class="foto" data-a="foto" data-v="' + a.id + '" aria-label="Foto del animal">' + (a.foto ? '<img alt="Foto de ' + esc(rotulo(a)) + '" src="' + urlFoto(a.foto.n) + '">' : '<span>' + ico('foto') + '<br>Agregar foto</span>') + '</button><dl><div><dt>Microchip</dt><dd>' + esc(chipDe(a) || 'Sin microchip') + '</dd></div><div><dt>Etapa</dt><dd>' + esc(etapa(a)) + '</dd></div><div><dt>Edad</dt><dd>' + esc(edad(a) || '—') + '</dd></div><div><dt>Grupo</dt><dd>' + esc(nomGrupo(a)) + '</dd></div><div><dt>Último peso</dt><dd>' + (ultPeso(a) ? fp(ultPeso(a).peso, e) + ' ' + Uni() : '—') + '</dd></div><div><dt>Estado</dt><dd>' + (etiquetas(a) || eti(conSexo(a, 'Activo', 'Activa'))) + '</dd></div></dl></div><div class="pest" role="tablist">' + P.map(([k, n]) => '<button role="tab" aria-selected="' + (k === p) + '" data-a="pest" data-v="' + k + '" class="' + (k === p ? 'act' : '') + '">' + n + '</button>').join('') + '</div>' + c;
  },
  peso() {
    const j = jor(), l = activos(), hechos = j.fecha ? l.filter(a => pesos(a).some(p => p.fecha === j.fecha)) : [];
    if (!j.fecha || j.fecha !== hoy() && !st.seguir) return '<p>' + (j.fecha ? 'La última jornada fue el ' + fmt(j.fecha) + ' (ciclo ' + j.ciclo + ', pesaje ' + j.n + ' de 7).' : 'Inicia una jornada, escanea cada animal y escribe su peso.') + '</p><div class="fila">' + (j.n >= 7 ? btn('Cerrar el ciclo ' + j.ciclo, 'cerrarCiclo', '', 'pri') : btn('Iniciar jornada', 'jornada', '', 'pri', 'peso')) + (j.fecha ? btn('Seguir la del ' + fmt(j.fecha), 'seguir') : '') + '</div>' + (j.fecha ? tablaCiclo() : '');
    const a = st.pa && ver('animal', st.pa); let h = '<p>Jornada del <b>' + fmt(j.fecha) + '</b>, ciclo ' + j.ciclo + ', pesaje ' + j.n + ' de 7. Pesados <b>' + hechos.length + '</b> de ' + l.length + '.</p><div class="captura">';
    if (a) { const u = pesos(a).filter(p => p.fecha < j.fecha).pop(), ya = pesos(a).find(p => p.fecha === j.fecha); h += '<b>' + esc(rotulo(a)) + '</b><div class="ayuda">' + esc([etapa(a), a.color, nomGrupo(a)].filter(Boolean).join(' · ')) + '</div>' + (ya ? '<div class="aviso">Ya se pesó en esta jornada: ' + fp(ya.peso) + ' ' + Uni() + '. Si escribes otro, se corrige.</div>' : '') + '<p>Peso anterior: ' + (u ? fp(u.peso) + ' ' + Uni() + ' (' + fmt(u.fecha) + ')' : 'ninguno') + '</p><label class="c"><span>Peso de hoy en ' + Uni() + '</span><input id="cap" class="grande" inputmode="decimal" autocomplete="off"></label><div class="error">' + esc(st.err || '') + '</div><div class="fila">' + btn('Guardar peso', 'capBtn', '', 'pri') + btn('Cambiar de grupo', 'moverUno', a.id) + btn('Otro animal', 'capNo') + '</div>'; }
    else h += '<label class="c"><span>Microchip</span><input id="cap" class="grande" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Escanea el animal"></label><div class="ayuda">También sirve el ' + (esp().arete || 'arete').toLowerCase() + ' o el nombre.</div><div class="error">' + esc(st.err || '') + '</div>' + (st.ult ? '<div class="cambio">' + st.ult + '</div>' : '') + '<div class="fila">' + btn('Buscar', 'capBtn', '', 'pri') + '</div>';
    return h + '</div><div class="fila">' + btn('Terminar y ver resumen', 'finJornada') + btn('No detectados (' + noDetectados().length + ')', 'rep', 'nodet') + btn('Cerrar el ciclo ' + j.ciclo, 'cerrarCiclo') + '</div>' + tablaCiclo();
  },
  leche() {
    const f = st.lf || hoy(), t = st.lt || (new Date().getHours() < 12 ? 'Mañana' : 'Tarde'), l = deEsp('leche').filter(x => x.fecha === f && x.turno === t).sort((a, b) => b.mod - a.mod), a = st.la && ver('animal', st.la), d = {}, top = {}, de30 = mas(hoy(), -30);
    deEsp('leche').forEach(x => { if (x.fecha >= de30) { d[x.fecha] = (d[x.fecha] || 0) + x.litros; const r = top[x.animal] = top[x.animal] || [0, new Set()]; r[0] += x.litros; r[1].add(x.fecha); } });
    const lt = Object.entries(top).map(([k, r]) => [k, r[0] / r[1].size]).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return '<div class="fila">' + btn(fmt(f), 'lfecha', '', '', 'repro') + '<select data-f="lt" aria-label="Turno">' + ['Mañana', 'Tarde'].map(x => '<option' + (x === t ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><b>' + f1(suma(l, x => x.litros)) + ' litros en este ordeño</b></div><div class="captura">' +
      (a ? '<b>' + esc(rotulo(a)) + '</b>' + (retLeche(a) ? '<div class="aviso r">Leche en retiro por tratamiento hasta el ' + fmt(retLeche(a)) + '. No la mezcles con la demás.</div>' : '') + '<label class="c"><span>Litros</span><input id="cap" class="grande" inputmode="decimal" autocomplete="off"></label><div class="error">' + esc(st.err || '') + '</div><div class="fila">' + btn('Guardar litros', 'capBtn', '', 'pri') + btn('Otro animal', 'capNo') + '</div>'
        : '<label class="c"><span>Animal que se ordeña</span><input id="cap" class="grande" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Escanea o escribe el arete"></label><div class="error">' + esc(st.err || '') + '</div>' + (st.ult ? '<div class="cambio">' + st.ult + '</div>' : '') + '<div class="fila">' + btn('Buscar', 'capBtn', '', 'pri') + '</div>') + '</div>' +
      (l.length ? '<h2>Este ordeño</h2>' + movs(l, x => esc(nA(x.animal)) + '<small>' + f1(x.litros) + ' litros</small>', 'leche') : '') + (lt.length ? '<h2>Mejores de los últimos 30 días</h2><div class="lista">' + lt.map(([k, v]) => filaAnimal(ver('animal', k) || { id: k }, f1(v) + ' l/día')).join('') + '</div>' : '') + (Object.keys(d).length > 1 ? '<h2>Litros por día</h2>' + linea(Object.entries(d).sort((x, y) => x[0] < y[0] ? -1 : 1), 'litros') : '');
  },
  repro() {
    const h = activos().filter(a => a.sexo === 'Hembra'), e = ESPECIES[E]; let r = '<div class="fila">' + btn(e.huevo ? 'Agregar evento de cría' : 'Agregar evento', 'nuevoRepro', '', 'pri', 'mas') + btn('Reporte', 'rep', 'repro') + '</div>';
    if (e.huevo) { const l = h.flatMap(a => nidAbiertas(a).map(x => [a, x])).sort((x, y) => x[1].n.fecha < y[1].n.fecha ? -1 : 1); return r + '<h2>Nidadas incubando</h2>' + (l.length ? '<div class="lista">' + l.map(([a, x]) => filaAnimal(a, x.n.huevos + ' huevos<br>nacen ' + fmt(mas(x.n.fecha, 21)))).join('') + '</div>' : vacio('No hay nidadas incubando.')); }
    const s = h.map(a => [a, repro(a)]), G = [['Preñadas', 'Preñada'], ['Servidas, falta revisar', 'Servida'], ['Abiertas', 'Abierta']];
    return r + (h.length ? G.map(([t, k]) => { const l = s.filter(x => x[1].est === k).sort((x, y) => (x[1].prob || '') < (y[1].prob || '') ? -1 : 1); return l.length ? '<h2>' + t + ' (' + l.length + ')</h2><div class="lista">' + l.slice(0, 100).map(([a, x]) => filaAnimal(a, x.prob ? 'parto ' + fmt(x.prob) : x.ult ? 'parió ' + fmt(x.ult.fecha) : '')).join('') + '</div>' : ''; }).join('') : vacio('No hay hembras registradas.'));
  },
  salud() {
    const l = deEsp('salud').sort((a, b) => a.fecha < b.fecha ? 1 : -1), ret = activos().filter(a => retLeche(a) || retCarne(a));
    return '<div class="fila">' + btn('A un animal', 'nuevaSalud', '', 'pri', 'mas') + btn('A un grupo completo', 'saludGrupo', '', '', 'grupos') + btn('Reporte', 'rep', 'salud') + '</div>' + (ret.length ? '<h2>En período de retiro</h2><div class="lista">' + ret.map(a => filaAnimal(a, [retLeche(a) && 'leche ' + fmt(retLeche(a)), retCarne(a) && 'carne ' + fmt(retCarne(a))].filter(Boolean).join('<br>'))).join('') + '</div>' : '') + '<h2>Últimos registros</h2>' + (l.length ? '<div class="lista">' + l.slice(0, 60).map(x => '<button data-a="ficha" data-v="' + x.animal + '"><span class="t">' + esc(x.tipo + (x.producto ? ': ' + x.producto : '')) + '<small>' + esc(fmt(x.fecha) + ' · ' + nA(x.animal)) + '</small></span></button>').join('') + '</div>' : vacio('Sin registros de salud.'));
  },
  tareas() { const t = tareas(); return '<div class="fila">' + btn('Agregar tarea', 'nuevaTarea', '', 'pri', 'mas') + '</div><p class="ayuda">Las de vacunas, partos y revisiones salen solas de los registros y desaparecen cuando anotas lo que se hizo.</p>' + (t.length ? '<div class="lista">' + t.slice(0, 200).map(htmlTarea).join('') + '</div>' : vacio('No hay nada pendiente.')); },
  grupos() {
    const p = todos('potrero'), g = opGrupos().map(x => ver('grupo', x[0])), sin = activos().filter(a => !grupoDe(a)).length, pn = ESPECIES[E].huevo ? 'Espacios' : 'Potreros';
    return '<div class="fila">' + btn('Agregar grupo', 'nuevoGrupo', '', 'pri', 'mas') + btn('Mover animales', 'mover') + btn(ESPECIES[E].huevo ? 'Agregar espacio' : 'Agregar potrero', 'nuevoPotrero') + '</div><h2>Grupos</h2>' + (g.length ? '<div class="lista">' + g.map(x => { const l = activos().filter(a => a.grupo === x.id), po = ver('potrero', x.potrero); return '<button data-a="grupo" data-v="' + x.id + '"><span class="t">' + esc(x.nombre) + '<small>' + esc(po ? po.nombre + (x.desde ? (dias(x.desde, hoy()) ? ', desde hace ' + plural(dias(x.desde, hoy()), 'día', 'días') : ', desde hoy') : '') : 'Sin lugar asignado') + '</small></span><span class="d">' + nAnim(l.length) + '<br>' + fp(suma(l, a => (ultPeso(a) || {}).peso)) + ' ' + Uni() + '</span></button>'; }).join('') + '</div>' : vacio('Sin grupos.')) + (sin ? '<p class="ayuda">' + nAnim(sin) + ' sin grupo.</p>' : '') +
      '<h2>' + pn + '</h2>' + (p.length ? '<div class="lista">' + p.map(x => { const gs = todos('grupo').filter(y => y.potrero === x.id), n = suma(gs, y => todos('animal').filter(a => a.grupo === y.id && a.estado === 'Activo').length), lib = !gs.length && x.libre ? dias(x.libre, hoy()) : null; return '<button data-a="potrero" data-v="' + x.id + '"><span class="t">' + esc(x.nombre) + (x.capacidad && n > x.capacidad ? eti('Pasa de su capacidad', 'r') : '') + '<small>' + esc([x.area && f1(x.area) + ' ' + (x.unidad || 'tareas'), x.capacidad && 'para ' + nAnim(x.capacidad), gs.map(y => y.nombre).join(', ') || (lib != null ? (lib ? 'descansando hace ' + plural(lib, 'día', 'días') : 'descansando desde hoy') : 'vacío')].filter(Boolean).join(' · ')) + '</small></span><span class="d">' + nAnim(n) + '</span></button>'; }).join('') + '</div>' : vacio('Sin ' + pn.toLowerCase() + '.'));
  },
  inventario() {
    const i = todos('item').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), m = todos('inv').sort((a, b) => a.fecha < b.fecha || a.fecha === b.fecha && a.mod < b.mod ? 1 : -1).slice(0, 40);
    return '<div class="fila">' + btn('Compra', 'inv', 'Compra', 'pri', 'mas') + btn('Consumo', 'inv', 'Consumo') + btn('Nuevo artículo', 'nuevoItem') + btn('Reporte', 'rep', 'inv') + '</div>' + (i.length ? '<div class="lista">' + i.map(x => { const q = existencia(x); return '<button data-a="item" data-v="' + x.id + '"><span class="t">' + esc(x.nombre) + (x.minimo && q <= x.minimo ? eti('Queda poco', 'a') : '') + '<small>' + esc(x.clase) + '</small></span><span class="d">' + f1(q) + ' ' + esc(x.unidad) + '</span></button>'; }).join('') + '</div>' : vacio('Agrega un artículo: un alimento, una medicina o sal.')) + (m.length ? '<h2>Movimientos</h2>' + movs(m, x => esc(x.tipo + ' de ' + f1(x.cant) + ' ' + ((ver('item', x.item) || {}).unidad || '') + ', ' + ((ver('item', x.item) || {}).nombre || '')) + '<small>' + esc([fmt(x.fecha), (ver('grupo', x.grupo) || ver('lote', x.grupo) || {}).nombre, x.costo && mon(x.costo)].filter(Boolean).join(' · ')) + '</small>', 'inv') : '');
  },
  dinero() {
    const mes = st.mes || hoy().slice(0, 7), l = todos('dinero').filter(x => x.fecha.startsWith(mes)).sort((a, b) => a.fecha < b.fecha ? 1 : -1), s = t => suma(l.filter(x => x.tipo === t), x => x.monto), i = s('Ingreso'), g = s('Gasto'), ms = [...new Set(todos('dinero').map(x => x.fecha.slice(0, 7)).concat(hoy().slice(0, 7)))].sort().reverse(), N = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return '<div class="fila">' + btn('Gasto', 'dinero', 'Gasto', 'pri', 'mas') + btn('Ingreso', 'dinero', 'Ingreso', 'pri', 'mas') + btn('Reporte', 'rep', 'dinero') + '<select data-f="mes" aria-label="Mes">' + ms.map(m => '<option value="' + m + '"' + (m === mes ? ' selected' : '') + '>' + N[+m.slice(5) - 1] + ' de ' + m.slice(0, 4) + '</option>').join('') + '</select></div>' + tabla(['', C.moneda || 'RD$'], [['Ingresos', f2(i)], ['Gastos', f2(g)]], ['Resultado del mes', f2(i - g)], [1]) + (movs(l, x => esc(x.cat) + '<small>' + esc([fmt(x.fecha), x.desc].filter(Boolean).join(' · ')) + '</small></span><span class="d ' + (x.tipo === 'Gasto' ? 'r-txt' : 'v-txt') + '">' + (x.tipo === 'Gasto' ? '-' : '+') + f2(x.monto), 'dinero') || vacio('Sin movimientos este mes.'));
  },
  salida() { const l = todos('salida').filter(s => s.esp === E).sort((a, b) => a.fecha < b.fecha ? 1 : -1); return '<div class="accesos">' + SALIDAS.map(s => btn(s, 'nuevaSalida', s, '', 'salida')).join('') + '</div><h2>Salidas anteriores</h2>' + (l.length ? '<div class="lista">' + l.map(s => '<div><span class="t">' + esc(s.tipo + ' de ' + nAnim(s.lista.length)) + '<small>' + esc([fmt(s.fecha), s.quien, s.total && mon(s.total)].filter(Boolean).join(' · ')) + '</small></span>' + btn('Ver', 'verSalida', s.id) + btn('Anular', 'anular', s.id) + '</div>').join('') + '</div>' : vacio('Sin salidas registradas.')); },
  reportes() { const e = ESPECIES[E]; return '<div class="lista">' + Object.entries(REP).filter(([k, r]) => (r.com || !!r.lote === !!e.lotes) && (!r.si || r.si(e))).map(([k, r]) => '<button data-a="rep" data-v="' + k + '">' + ico('reportes') + '<span class="t">' + r.n + '</span></button>').join('') + '</div>'; },
  reporte() { const r = st.rep; if (!r) return vacio('Vuelve a pedir el reporte.'); return '<div class="fila">' + btn('Enviar PDF', 'repEnviar', '', 'pri') + btn('Guardar PDF', 'repPDF') + btn('Guardar Excel', 'repExcel') + '</div><h2>' + esc(r.titulo) + '</h2>' + r.lineas.map(l => '<p>' + esc(l) + '</p>').join('') + r.tablas.map(t => (t.t ? '<h2>' + esc(t.t) + '</h2>' : '') + tabla(t.cab, t.filas, t.pie, t.n)).join(''); },
  lotes() { const l = todos('lote').sort((a, b) => (a.cerrado ? 1 : 0) - (b.cerrado ? 1 : 0) || (a.fecha < b.fecha ? 1 : -1)); return '<div class="fila">' + btn('Agregar lote', 'nuevoLote', '', 'pri', 'mas') + '</div>' + (l.length ? '<div class="lista">' + l.map(x => '<button data-a="lote" data-v="' + x.id + '"><span class="t">' + esc(x.nombre) + (x.cerrado ? eti('Cerrado') : '') + '<small>' + esc(x.clase + ' · desde el ' + fmt(x.fecha)) + '</small></span><span class="d">' + avesVivas(x) + ' vivas</span></button>').join('') + '</div>' : vacio('Todavía no hay lotes.')); },
  lote() {
    const l = ver('lote', X); if (!l) return vacio('Este lote ya no existe.'); const m = movLote(l), h = m.filter(x => x.tipo === 'Huevos'), pw = m.filter(x => x.tipo === 'Peso'), mu = suma(m.filter(x => x.tipo === 'Muertes'), x => x.cant);
    return '<dl><div><dt>Vivas</dt><dd>' + avesVivas(l) + ' de ' + l.cant + '</dd></div><div><dt>Clase</dt><dd>' + esc(l.clase) + '</dd></div><div><dt>Edad en la finca</dt><dd>' + plural(dias(l.fecha, hoy()), 'día', 'días') + '</dd></div><div><dt>Mortalidad</dt><dd>' + f1(mu / l.cant * 100) + '%</dd></div><div><dt>Huevos</dt><dd>' + suma(h, x => x.cant) + '</dd></div><div><dt>Vacunas</dt><dd>' + m.filter(x => x.tipo === 'Salud').length + '</dd></div></dl><div class="fila">' + (l.cerrado ? '' : btn('Huevos', 'lmov', 'Huevos', 'pri') + btn('Muertes', 'lmov', 'Muertes') + btn('Peso', 'lmov', 'Peso') + btn('Vacuna o tratamiento', 'lmov', 'Salud') + btn('Venta o salida', 'lmov', 'Salida')) + btn(l.cerrado ? 'Reabrir lote' : 'Cerrar lote', 'lcerrar', l.id) + btn('Borrar', 'borrar', 'lote|' + l.id, 'peligro') + '</div>' + linea(pw.map(x => [x.fecha, x.peso]), Uni()) + (movs(m.slice().reverse(), x => esc(x.tipo === 'Peso' ? 'Peso promedio: ' + f2(x.peso) + ' ' + Uni() : x.tipo === 'Salud' ? x.notas : x.tipo + ': ' + x.cant) + '<small>' + esc([fmt(x.fecha), x.tipo !== 'Salud' && x.notas].filter(Boolean).join(' · ')) + '</small>', 'lotemov') || vacio('Sin registros en este lote.'));
  },
  config() {
    const nr = todos('norec').sort((a, b) => b.mod - a.mod);
    return '<div class="lista"><div><span class="t">Finca, operador y especies<small>' + esc(C.finca + ' · Operador: ' + (C.operador || 'sin nombre') + ' · ' + C.especies.map(k => ESPECIES[k].nombre).join(', ')) + '</small></span>' + btn('Cambiar', 'confFinca') + '</div><div><span class="t">Respaldo completo<small>' + (C.ultResp ? 'Último: ' + fmt(C.ultResp) : 'Todavía no has hecho ninguno') + '. Además, cada día se guarda una copia automática de los datos, sin fotos.</small></span>' + btn('Guardar ahora', 'respaldar', '', 'pri') + '</div><div><span class="t">Restaurar un respaldo<small>Pide la clave del dueño</small></span>' + btn('Restaurar', 'restaurar') + '</div><div><span class="t">Verificar fotos<small>Revisa que ninguna foto se haya cambiado por fuera. Pide la clave del dueño</small></span>' + btn('Verificar', 'verFotos') + '</div><div><span class="t">Clave del dueño</span>' + btn('Cambiar', 'cambiarClave') + '</div><div><span class="t">Registro de movimientos<small>Pide la clave del dueño</small></span>' + btn('Ver', 'bitacora') + '</div><div><span class="t">Borrar todo y empezar de nuevo<small>Pide la clave del dueño y guarda un respaldo antes</small></span>' + btn('Borrar todo', 'reiniciar', '', 'peligro') + '</div></div>' + (nr.length ? '<h2>Microchips leídos que no entraron</h2>' + tabla(['Fecha', 'Hora', 'Lectura', 'Motivo'], nr.slice(0, 50).map(x => [fmt(x.fecha), x.hora, x.chip, x.motivo])) : '') + '<p class="ayuda">Los reportes y respaldos quedan en Descargas/GanaderoCanopolis. Versión ' + esc(A ? A.version() : 'de prueba') + '. Dibujos de animales: game-icons.net (CC BY 3.0).</p>';
  }
};
function tablaCiclo() {
  const j = jor(), l = activosYSalidos().filter(a => pesos(a).some(p => p.ciclo === j.ciclo && p.n)); if (!l.length) return '';
  return '<h2>Ciclo ' + j.ciclo + '</h2>' + tabla(['Animal', 'Grupo'].concat(j.fechas.map((f, i) => 'P' + (i + 1) + ' ' + fmt(f).slice(0, 5))), l.slice(0, 200).map(a => { let pr = null; return [rotulo(a), nomGrupo(a)].concat(j.fechas.map((f, i) => { const p = pesos(a).find(x => x.ciclo === j.ciclo && x.n === i + 1); if (!p) return ''; const t = fp(p.peso) + (pr == null ? '' : ' (' + fpS(p.peso - pr) + ')'); pr = p.peso; return t; })); }), null, j.fechas.map((f, i) => i + 2));
}
function datosFicha(a) {
  const e = esp(a), po = potreroDe(a);
  return [['Microchip', a.p], ['Segundo microchip', a.s], [e.arete || 'Arete', a.arete], ['Nombre', a.nombre], ['Sexo', a.sexo + (a.castrado === 'Sí' ? ', castrado' : '')], [e.raza || 'Raza', a.raza], [e.color || 'Color', a.color], ...(e.huevo ? [['Patas', a.patas], ['Cresta', a.cresta]] : []), ['Nacimiento', fmt(a.nac)], ['Origen', a.origen], ['Lugar', po ? po.nombre : ''], ...(a.estado === 'Activo' ? [] : [['Salida', a.estado + ' el ' + fmt(a.fSalida)]]), ['Notas', a.notas]];
}

/* ================= acciones ================= */
const hoyC = (n = 'Fecha', x = {}) => Object.assign({ k: 'fecha', n, t: 'fecha', v: hoy(), req: 1 }, x);
const campoAnimal = (k, n, a, f, x = {}) => Object.assign({ k, n, t: 'animal', v: a ? chipDe(a) || a.arete || a.nombre : '', f }, x);
async function revisarFamilia(r, id) {
  for (const k of ['madre', 'padre']) if (r[k] && id) { if (r[k] === id) return 'Un animal no puede ser su propio ' + (k === 'madre' ? 'madre' : 'padre') + '.'; if (esAncestro(id, r[k])) return 'Ese animal es descendiente del que estás editando; no puede ser su ' + k + '.'; }
  const m = ver('animal', r.madre), p = ver('animal', r.padre);
  if (r.nac && [m, p].some(x => x && x.nac && x.nac >= r.nac)) return 'La madre o el padre aparece nacido después que la cría. Revisa las fechas.';
  return '';
}
const camposFamilia = a => [campoAnimal('madre', 'Madre', ver('animal', a.madre), x => x.sexo === 'Hembra'), { k: 'madreTxt', n: 'Madre que no está registrada', v: a.madreTxt, si: v => !v.madre }, campoAnimal('padre', 'Padre', ver('animal', a.padre), x => x.sexo === 'Macho'), { k: 'padreTxt', n: 'Padre que no está registrado', v: a.padreTxt, si: v => !v.padre }];
async function fichaAnimal(a, chip) {
  const nuevo = !a, e = ESPECIES[a ? a.esp : E]; a = a || { esp: E, sexo: '', estado: 'Activo' };
  const op = (l, v) => v && !l.includes(v) ? l.concat(v) : l;
  const r = await formulario(nuevo ? 'Animal nuevo' : 'Editar datos', [
    { k: 'p', n: 'Microchip', v: chip || a.p, lista: 'Escanea o escribe' }, { k: 's', n: 'Segundo microchip', v: a.s },
    { k: 'arete', n: e.arete || 'Arete', v: a.arete }, { k: 'nombre', n: 'Nombre', v: a.nombre },
    { k: 'sexo', n: 'Sexo', t: 'sel', op: ['Hembra', 'Macho'], v: a.sexo, req: !!a.sexo || 0 },
    { k: 'castrado', n: '¿Está castrado?', t: 'sel', op: ['No', 'Sí'], v: a.castrado, si: v => v.sexo === 'Macho' },
    { k: 'nac', n: 'Fecha de nacimiento', t: 'fecha', v: a.nac, ayuda: 'Si no la sabes exacta, pon la aproximada.' },
    e.razas.length ? { k: 'raza', n: 'Raza', t: 'sel', op: op(e.razas, a.raza), v: a.raza } : { k: 'raza', n: e.raza, v: a.raza },
    { k: 'color', n: e.color || 'Color', t: 'sel', op: op(e.colores || COLORES, a.color), v: a.color },
    ...(e.huevo ? [{ k: 'patas', n: 'Color de las patas', v: a.patas }, { k: 'cresta', n: 'Tipo de cresta', v: a.cresta }] : []),
    { k: 'grupo', n: 'Grupo', t: 'sel', op: opGrupos(), v: a.grupo }, { k: 'origen', n: 'Origen', t: 'sel', op: ['Nacido aquí', 'Comprado', 'Regalado', 'Otro'], v: a.origen },
    ...camposFamilia(a), ...(nuevo ? [{ k: 'peso', n: 'Peso de hoy en ' + Uni(), t: 'num', pos: 1 }, { k: 'precio', n: 'Precio de compra', t: 'num', si: v => v.origen === 'Comprado', ayuda: 'Se anota como gasto.' }] : []),
    { k: 'notas', n: 'Notas', t: 'area', v: a.notas }
  ], { revisar: async r => { r.p = limpiarChip(r.p); r.s = limpiarChip(r.s); if (!r.sexo) return 'Falta escoger el sexo.'; if (!r.p && !r.s && !r.arete && !r.nombre && nuevo) return 'Pon al menos el microchip, ' + (e.huevo ? 'la placa' : 'el arete') + ' o el nombre.'; if (r.arete && todos('animal').some(x => x.id !== a.id && x.esp === a.esp && x.estado === 'Activo' && sinTilde(x.arete) === sinTilde(r.arete))) return 'Ya hay otro animal activo con «' + r.arete + '».'; return chipRepetido(r.p, r.s, a.id) || await revisarFamilia(r, a.id); } });
  if (!r) return null;
  const { peso, precio, ...d } = r; if (d.madre) d.madreTxt = ''; if (d.padre) d.padreTxt = '';
  const id = a.id || nuevoId(), regs = [['animal', Object.assign({}, a, d, { id })]];
  if (precio) regs.push(['dinero', { esp: E, tipo: 'Gasto', cat: 'Compra de animales', monto: precio, fecha: hoy(), desc: r.nombre || r.arete || r.p || r.s }]);
  if (!nuevo && (a.p !== d.p || a.s !== d.s)) regs.push(anotar('Cambió el microchip de ' + rotulo(a) + ' a ' + (d.p || d.s || 'ninguno')));
  poner(...regs); const n = ver('animal', id); if (peso) regPeso(n, peso, hoy());
  nota(nuevo ? 'Animal registrado' : 'Datos guardados'); return n;
}
const pideAnimal = async (titulo, f) => { const r = await formulario(titulo, [campoAnimal('a', 'Animal', null, f || (a => a.estado === 'Activo'), { req: 1 })], { boton: 'Continuar' }); return r && ver('animal', r.a); };
async function abrirChip(txt) {
  const c = limpiarChip(txt), a = porChip(c) || (hallar(txt).length === 1 ? hallar(txt)[0] : null);
  if (a) { if (a.esp !== E) { E = a.esp; st = {}; } st.p = 'datos'; ir('ficha', a.id); return a; }
  if (!chipValido(c)) { pon1('norec', { fecha: hoy(), hora: hora(), chip: c, motivo: 'No es un microchip válido' }); await msg('No se encontró «' + c + '» y no tiene forma de microchip.\n\n' + chipTexto + '\n\nVuelve a leerlo.', 'Lectura no válida'); return null; }
  if (await si('El microchip ' + c + ' no está registrado.\n¿Quieres registrar el animal en ' + ESPECIES[E].nombre + '?', 'Microchip nuevo', 'Registrar')) { const n = await fichaAnimal(null, c); if (n) { ir('ficha', n.id); return n; } return null; }
  pon1('norec', { fecha: hoy(), hora: hora(), chip: c, motivo: 'No registrado' }); return null;
}
const camposSalud = f => [{ k: 'tipo', n: 'Qué se hizo', t: 'sel', op: SALUD, req: 1, v: 'Vacuna' }, { k: 'producto', n: 'Producto o diagnóstico', req: 1 }, { k: 'dosis', n: 'Dosis' }, hoyC(), { k: 'proxima', n: 'Próxima vez', t: 'fecha', futuro: 1, ayuda: 'Crea el recordatorio solo.' },
  ...(f.leche ? [{ k: 'rLeche', n: 'Días sin usar la leche', t: 'num', ent: 1 }] : []), { k: 'rCarne', n: 'Días de retiro de la carne', t: 'num', ent: 1, ayuda: 'Lo dice la etiqueta del producto.' }, { k: 'vet', n: 'Veterinario' }, { k: 'costo', n: 'Costo total', t: 'num', ayuda: 'Se anota como gasto.' }, { k: 'notas', n: 'Notas', t: 'area' }];
const revSalud = async r => r.proxima && r.proxima <= r.fecha ? 'La próxima vez debe ser después de la fecha.' : '';
function guardarSalud(l, r) {
  const { a, g, costo, ...d } = r; d.vet = nombrePropio(d.vet);
  const c = costo ? red(costo / l.length, 2) : 0, ref = nuevoId();
  poner(...l.map((x, i) => ['salud', Object.assign({}, d, { id: ref + i, animal: x.id, costo: c, ref })]), ...(costo ? [['dinero', { esp: E, tipo: 'Gasto', cat: 'Medicinas', monto: costo, fecha: r.fecha, desc: r.tipo + ': ' + r.producto + ' (' + nAnim(l.length) + ')', ref }]] : []));
  nota('Guardado para ' + nAnim(l.length));
}
async function verReporte(r) { st.rep = r; if (V === 'reporte') pintar(); else ir('reporte'); }
async function pedirReporte(k) {
  const R = REP[k]; let p = {};
  if (R.p) { const c = R.p().map(x => x.t === 'fecha' ? Object.assign({}, x, { v: x.k === 'd' ? hoy().slice(0, 8) + '01' : hoy() }) : x); p = await formulario(R.n, c, { boton: 'Ver reporte', revisar: async v => v.d && v.d > v.h ? '«Desde» debe ser antes que «Hasta».' : v.a && v.a === v.b ? 'Escoge dos pesajes distintos.' : '' }); if (!p) return; }
  const r = R.gen(p); r.com = R.com; await verReporte(r);
}
function elegirVarios(titulo, l, marcados = []) { // con lector: cada chip leído se marca solo
  return ventana('<h3>' + esc(titulo) + '</h3><label class="c"><span>Escanea para marcar</span><input id="mk" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><div class="error"></div><label class="chk"><input type="checkbox" id="mt"> Marcar todos (' + l.length + ')</label><div class="lista">' + l.map(a => '<label class="chk"><input type="checkbox" value="' + a.id + '"' + (marcados.includes(a.id) ? ' checked' : '') + '><span class="t">' + esc(rotulo(a)) + '<small>' + esc([etapa(a), nomGrupo(a), ultPeso(a) && fp(ultPeso(a).peso) + ' ' + Uni()].filter(Boolean).join(' · ')) + '</small></span></label>').join('') + '</div><div class="pie"><button class="btn" data-x>Cancelar</button><button class="btn pri" data-ok>Continuar</button></div>', (c, fin) => {
    const ch = [...c.querySelectorAll('.lista input')], ok = c.querySelector('[data-ok]'), er = c.querySelector('.error'), q = c.querySelector('#mk'), n = () => { ok.textContent = 'Continuar con ' + ch.filter(x => x.checked).length; };
    ch.forEach(x => x.onchange = n); n(); c.querySelector('#mt').onchange = e => { ch.forEach(x => x.checked = e.target.checked); n(); };
    q.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const h = hallar(q.value), x = h.length === 1 && ch.find(z => z.value === h[0].id); er.textContent = x ? '' : 'No está en esta lista: ' + q.value; if (x) { x.checked = true; x.scrollIntoView({ block: 'nearest' }); n(); } q.value = ''; q.focus(); };
    c.querySelector('[data-x]').onclick = () => fin(null); ok.onclick = () => { const r = ch.filter(x => x.checked).map(x => x.value); if (!r.length) { er.textContent = 'Marca al menos un animal.'; return; } fin(r); }; q.focus();
  });
}
async function salidaDe(tipo, ids) {
  ids = ids || await elegirVarios(tipo + ': ¿cuáles animales?', activos()); if (!ids) return;
  const l = ids.map(i => ver('animal', i)), rc = tipo === 'Matadero' ? l.filter(retCarne) : [];
  if (rc.length && !(await si('En período de retiro de carne por tratamiento:\n' + rc.map(a => rotulo(a) + ' hasta el ' + fmt(retCarne(a))).join('\n') + '\n\n¿Continuar de todas formas?', 'Cuidado'))) return;
  const vende = tipo === 'Venta' || tipo === 'Matadero';
  const r = await formulario(tipo + ' de ' + nAnim(l.length), [hoyC(), ...(vende ? [{ k: 'total', n: 'Precio total', t: 'num', ayuda: 'Se anota como ingreso.' }] : []), { k: 'quien', n: tipo === 'Venta' ? 'Comprador' : tipo === 'Matadero' ? 'Matadero' : 'Quién lo reporta' }, { k: 'notas', n: tipo === 'Muerte' ? 'Causa' : 'Notas', t: 'area' }, { k: 'c', n: 'Clave del dueño', t: 'clave', req: 1 }], { texto: (l.length === 1 ? 'Este animal saldrá' : 'Estos animales saldrán') + ' de la finca. ' + (l.length === 1 ? 'Su historial se conserva.' : 'Su historial se conserva.'), boton: 'Registrar salida', revisar: async r => await claveBuena(r.c) ? '' : 'Clave incorrecta. No se cambió nada.' });
  if (!r) return;
  const cu = r.total ? red(r.total / l.length, 2) : 0, precios = l.map((a, i) => ({ id: a.id, precio: r.total ? (i === l.length - 1 ? red(r.total - cu * (l.length - 1), 2) : cu) : 0 }));
  const s = regSalida({ tipo, fecha: r.fecha, animales: precios, quien: tipo === 'Muerte' || tipo === 'Venta' ? nombrePropio(r.quien) : r.quien, notas: r.notas });
  nota('Salida registrada'); st.rep = Object.assign(repSalida(s), { esp: s.esp }); ir('reporte');
}
function ponerFoto(a) {
  return (async () => {
    const f = await elegirImagen(); if (!f) return;
    const g = await reducir(f, 1280), m = await reducir(f, 160), n = a.id + '_' + Date.now().toString(36), h = await guardarFoto(n + '.jpg', g); await guardarFoto(n + '_m.jpg', m);
    if (!h) throw new Error('No se pudo guardar la foto.');
    poner(['animal', Object.assign({}, ver('animal', a.id), { foto: { n: n + '.jpg', m: n + '_m.jpg', h, f: hoy() } })], anotar((a.foto ? 'Cambió' : 'Agregó') + ' la foto de ' + rotulo(a))); nota('Foto guardada');
  })();
}
const respaldar = pref => { const n = pref + '_' + sello() + '.zip'; const r = A ? JSON.parse(A.respaldar(n)) : archivo('Respaldos', n.replace('.zip', '.json'), btoa(unescape(encodeURIComponent(localStorage.getItem('ganadero')))), 'application/json'); if (!r.ok) throw new Error('No se pudo guardar el respaldo: ' + r.error); return r; };
const claveNueva = [{ k: 'c', n: 'Clave del dueño', t: 'clave', req: 1, ayuda: 'De 4 caracteres o más. Protege ventas, borrados y respaldos.' }, { k: 'c2', n: 'Repite la clave', t: 'clave', req: 1 }];
const revClave = r => r.c.length < 4 ? 'La clave debe tener al menos 4 caracteres.' : r.c !== r.c2 ? 'Las dos claves no son iguales.' : '';
async function hacerClave(c) { const sal = nuevoId() + nuevoId(), u = crypto.getRandomValues(new Uint8Array(10)), al = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rc = [...u].map(x => al[x % al.length]).join(''); return [{ sal, clave: await sha(sal + c), rescate: await sha(sal + rc) }, rc]; }
const avisoRescate = rc => msg('Si olvidas la clave, este código también sirve:\n\n' + rc + '\n\nAnótalo en papel y guárdalo. No se vuelve a mostrar.', 'Código de rescate');
const revEsp = r => Object.keys(ESPECIES).some(k => r['e_' + k] === 'Sí') ? '' : 'Escoge al menos una especie.';
const camposEsp = l => Object.entries(ESPECIES).map(([k, e]) => ({ k: 'e_' + k, n: e.nombre, t: 'sel', op: ['No', 'Sí'], req: 1, v: l.includes(k) ? 'Sí' : 'No' }));
const espDe = r => Object.keys(ESPECIES).filter(k => r['e_' + k] === 'Sí');

const ACC = {
  async especie() { const k = await ventana('<h3>¿Con cuáles animales vas a trabajar?</h3><div class="especies">' + C.especies.map(x => '<button data-k="' + x + '" class="' + (x === E ? 'act' : '') + '">' + dib(x) + esc(ESPECIES[x].nombre) + '</button>').join('') + '</div><div class="pie"><button class="btn" data-x>Cerrar</button></div>', (c, fin) => { c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => fin(b.dataset.k)); c.querySelector('[data-x]').onclick = () => fin(null); }); if (!k || k === E) return; E = k; st = {}; try { localStorage.setItem('especie', E); } catch (e) { } ir(['config', 'dinero', 'inventario', 'tareas', 'reportes'].includes(V) ? V : 'inicio', '', 1); },
  ir: v => ir(v, '', 1), atras: () => window.atras(), menu: () => $('nav').classList.toggle('ver'), pest: v => { st.p = v; pintar(); }, ficha: v => { if (v !== X) st.p = 'datos'; ir('ficha', v); }, lote: v => ir('lote', v),
  async crear() {
    const r = await formulario('Tu finca', [{ k: 'finca', n: 'Nombre de la finca', req: 1 }, { k: 'operador', n: 'Tu nombre' }, { k: 'unidad', n: 'Peso en', t: 'sel', op: [['kg', 'Kilos'], ['lb', 'Libras']], req: 1, v: 'kg', ayuda: 'No se puede cambiar después de anotar pesos.' }, { k: 'moneda', n: 'Moneda', v: 'RD$', req: 1 }, ...camposEsp(['vacuno']), ...claveNueva], { boton: 'Empezar', revisar: async r => revEsp(r) || revClave(r) });
    if (!r) return; const [k, rc] = await hacerClave(r.c), es = espDe(r); C = null;
    conf(Object.assign({ id: 'finca', finca: r.finca, operador: nombrePropio(r.operador), correos: '', unidad: r.unidad, moneda: r.moneda, especies: es, disp: nuevoId(), jor: {} }, k));
    poner(...es.filter(x => !ESPECIES[x].lotes).map((x, i) => ['grupo', { id: nuevoId() + i, esp: x, nombre: 'Grupo 1', potrero: '' }])); E = es[0]; ir('inicio', '', 1); await avisoRescate(rc);
  },
  async escanear() { const r = await formulario('Buscar animal', [{ k: 'c', n: 'Microchip', req: 1, ayuda: 'También sirve el arete, la placa o el nombre.' }], { boton: 'Buscar', texto: 'Lee el microchip con el lector.' }); if (r) await abrirChip(r.c); },
  async nuevoAnimal() { const a = await fichaAnimal(); if (a) { ir('ficha', a.id); if (await si('¿Quieres ponerle una foto ahora?', 'Foto', 'Agregar foto')) await ponerFoto(a); } },
  editarAnimal: v => fichaAnimal(ver('animal', v)),
  async padres(v) { const a = ver('animal', v), r = await formulario('Madre y padre', camposFamilia(a), { revisar: r => revisarFamilia(Object.assign({ nac: a.nac }, r), a.id) }); if (r) { if (r.madre) r.madreTxt = ''; if (r.padre) r.padreTxt = ''; pon1('animal', Object.assign({}, a, r)); nota('Familia guardada'); } },
  async borrarAnimal(v) { const a = ver('animal', v); if (hijos(a).length) return msg('Tiene hijos registrados. Si se borra, se rompe el árbol familiar. Si ya no está en la finca, usa «Dar salida».', 'No se puede borrar'); if (!(await pedirClave('Borrar ficha', 'Se borrará ' + rotulo(a) + ' con todo su historial. Es para registros hechos por error. Si el animal murió o se vendió, usa «Dar salida».'))) return; poner(['animal', Object.assign({}, a, { del: 1 })], ...['peso', 'repro', 'leche', 'salud'].flatMap(t => de(t, a.id).map(x => [t, Object.assign({}, x, { del: 1 })])), anotar('Borró la ficha de ' + rotulo(a))); pila = pila.filter(p => p[1] !== v); if (!window.atras()) pintar(); nota('Ficha borrada'); },
  async fichaPDF(v) { const a = ver('animal', v); await verReporte(Object.assign(repFicha(a), { esp: a.esp })); },
  async foto(v) { const a = ver('animal', v); if (a.foto) { const h = await huellaFoto(a.foto.n), mal = !h ? 'No se encuentra el archivo de la foto.' : h !== a.foto.h ? 'Atención: esta foto fue cambiada por fuera de la app.' : ''; if (!(await ventana('<h3>' + esc(rotulo(a)) + '</h3>' + (mal ? '<div class="aviso r">' + mal + '</div>' : '') + '<img alt="Foto" style="width:100%;border-radius:8px" src="' + urlFoto(a.foto.n) + '"><p class="ayuda">Guardada el ' + fmt(a.foto.f) + '</p><div class="pie"><button class="btn" data-c>Cambiar foto</button><button class="btn pri" data-x>Cerrar</button></div>', (c, fin) => { c.querySelector('[data-c]').onclick = () => fin(1); c.querySelector('[data-x]').onclick = () => fin(null); }))) return; if (!(await pedirClave('Cambiar la foto'))) return; } await ponerFoto(a); },
  async nuevoPeso(v) { const a = ver('animal', v), r = await formulario('Peso de ' + rotulo(a), [{ k: 'peso', n: 'Peso en ' + Uni(), t: 'num', req: 1, pos: 1 }, hoyC()]); if (r) { const x = regPeso(a, r.peso, r.fecha); nota(x.corregido ? 'Peso corregido' : 'Peso guardado'); } },
  async borrar(v) {
    const [t, id] = v.split('|'), o = ver(t, id); if (!o) return;
    if (!(await pedirClave('Borrar registro', t === 'lote' ? 'Se borrará el lote con todos sus registros.' : t === 'repro' && o.crias && o.crias.length ? 'Se borra el parto, pero las fichas de las crías se quedan.' : 'Se borrará este registro.'))) return;
    const regs = [[t, Object.assign({}, o, { del: 1 })], anotar('Borró un registro de ' + ({ peso: 'peso', leche: 'leche', salud: 'salud', repro: 'reproducción', dinero: 'dinero', inv: 'inventario', lote: 'lote', lotemov: 'lote' }[t]) + (o.fecha ? ' del ' + fmt(o.fecha) : '') + (o.animal ? ' de ' + nA(o.animal) : ''))];
    if (t === 'lote') movLote(o).forEach(m => regs.push(['lotemov', Object.assign({}, m, { del: 1 })]));
    if (o.ref && ['inv', 'lotemov', 'salud'].includes(t)) todos('dinero').filter(d => d.ref === o.ref).forEach(d => { const m = t === 'salud' ? red(d.monto - (o.costo || 0), 2) : 0; regs.push(['dinero', Object.assign({}, d, m > 0.02 ? { monto: m } : { del: 1 })]); });
    poner(...regs); if (t === 'lote') window.atras(); nota('Registro borrado');
  },
  /* pesaje y leche: escanear, escribir, Enter, siguiente */
  async jornada() { const r = await formulario('Iniciar jornada de pesaje', [hoyC()], { boton: 'Iniciar' }); if (r) { iniciarJornada(r.fecha); st = { seguir: 1 }; } },
  seguir: () => { st.seguir = 1; }, capBtn: () => hacer('cap', $('#cap').value), capNo: () => { st.pa = st.la = st.err = ''; },
  async cap(v) {
    v = v.trim(); st.err = ''; if (!v) return; const pe = V === 'peso', k = pe ? 'pa' : 'la', a = ver('animal', st[k]);
    if (!a) {
      const l = hallar(v, x => x.estado === 'Activo'); let x = l.length === 1 ? l[0] : null;
      if (l.length > 1) { st.err = 'Hay ' + l.length + ' animales con ese dato. Usa el microchip.'; return; }
      if (!x) { const c = limpiarChip(v), o = porChip(c); if (o) { st.err = o.esp !== E ? 'Ese microchip es de ' + ESPECIES[o.esp].nombre + '.' : rotulo(o) + ': ' + o.estado.toLowerCase() + ' el ' + fmt(o.fSalida) + '.'; return; } if (!chipValido(c)) { pon1('norec', { fecha: hoy(), hora: hora(), chip: c, motivo: 'No es un microchip válido' }); st.err = 'No se encontró «' + v + '». Vuelve a leerlo.'; return; } if (!(await si('El microchip ' + c + ' no está registrado. ¿Registrar el animal?', 'Microchip nuevo', 'Registrar'))) { pon1('norec', { fecha: hoy(), hora: hora(), chip: c, motivo: 'No registrado' }); return; } x = await fichaAnimal(null, c); if (!x) return; }
      if (!pe && x.sexo !== 'Hembra') { st.err = rotulo(x) + ' es macho.'; return; }
      st[k] = x.id; return;
    }
    const n = num(v); if (!(n > 0)) { st.err = 'Escribe solo el número, por ejemplo 452.5'; return; }
    if (pe) {
      if (chipValido(limpiarChip(v)) || n > 3000) { st.err = 'Eso parece un microchip, no un peso.'; return; }
      const j = jor(), pr = pesos(a).filter(p => p.fecha < j.fecha).pop();
      if (pr && (n > pr.peso * 2 || n < pr.peso / 2) && !(await si('El peso anterior fue ' + fp(pr.peso) + ' ' + Uni() + ' y ahora escribiste ' + fp(n) + '. ¿Es correcto?', 'Revisa el peso'))) return;
      const r = regPeso(a, n, j.fecha, true); st.ult = esc(rotulo(a)) + ': ' + fp(n) + ' ' + Uni() + (r.cambio == null ? '' : ' <span class="' + (r.cambio < 0 ? 'r-txt' : 'v-txt') + '">' + (r.cambio < 0 ? 'perdió ' : 'ganó ') + fp(Math.abs(r.cambio)) + '</span>');
    } else {
      if (n > 100) { st.err = 'Son demasiados litros para un ordeño. Revisa el número.'; return; }
      const f = st.lf || hoy(), t = st.lt || (new Date().getHours() < 12 ? 'Mañana' : 'Tarde'), ya = de('leche', a.id).find(x => x.fecha === f && x.turno === t);
      if (ya && !(await si('Ya tiene ' + f1(ya.litros) + ' litros en este ordeño. ¿Cambiarlos por ' + f1(n) + '?', 'Corregir'))) return;
      pon1('leche', Object.assign({}, ya, { animal: a.id, fecha: f, turno: t, litros: n })); st.ult = esc(rotulo(a)) + ': ' + f1(n) + ' litros';
    }
    st[k] = '';
  },
  async lfecha() { const r = await formulario('Fecha del ordeño', [hoyC('Fecha', { v: st.lf || hoy() })], { boton: 'Usar' }); if (r) st.lf = r.fecha; },
  finJornada: () => pedirReporte('hoy'),
  async cerrarCiclo() {
    const j = jor(); if (!j.fecha) return msg('Este ciclo no tiene pesajes.'); if (!(await si('Se guardan en PDF los pesos, la comparación y los no detectados del ciclo ' + j.ciclo + ', y se hace un respaldo.\n\nLos animales y su historial se quedan. El próximo pesaje será el 1 del ciclo ' + (j.ciclo + 1) + '.', '¿Cerrar el ciclo ' + j.ciclo + '?', 'Cerrar ciclo'))) return;
    const l = [REP.pesos.gen({ d: j.fechas[0], h: j.fecha })]; if (j.n > 1) l.push(REP.comp.gen({ a: '1', b: String(j.n) })); l.push(REP.nodet.gen()); for (const r of l) { r.titulo = 'CICLO ' + j.ciclo + ' – ' + r.titulo; await hacerPDF(r); hacerExcel(r); }
    respaldar('Ciclo_' + j.ciclo); conf({ jor: Object.assign({}, C.jor, { [E]: { ciclo: j.ciclo + 1, n: 0, fecha: '', fechas: [] } }) }); poner(anotar('Cerró el ciclo ' + j.ciclo)); st = {}; await msg('Ciclo ' + j.ciclo + ' cerrado. Los reportes están en Descargas/GanaderoCanopolis/Reportes.');
  },
  /* reproducción */
  async nuevoRepro(v) {
    const a = v ? ver('animal', v) : await pideAnimal('¿Cuál hembra?', x => x.sexo === 'Hembra' && x.estado === 'Activo'); if (!a) return; const e = esp(a);
    const L = e.huevo ? [['Nidada', 'Huevos a incubar'], ['Revisión', 'Revisión de huevos'], ['Parto', 'Nacimiento de pollitos']] : [['Celo', 'Celo'], ['Servicio', 'Servicio (monta o inseminación)'], ['Revisión', 'Revisión de preñez'], ['Parto', 'Parto'], ['Aborto', 'Aborto'], ...(e.leche ? [['Secado', 'Secado']] : [])];
    const i = await opciones(rotulo(a), 'Qué quieres anotar', L.map(x => x[1])); if (i == null) return; const T = L[i][0], tit = L[i][1] + ': ' + rotulo(a);
    const macho = [campoAnimal('toro', e.padre, null, x => x.sexo === 'Macho'), { k: 'toroTxt', n: e.padre + ' que no está registrado', si: v => !v.toro }], nt = { k: 'notas', n: 'Notas', t: 'area' };
    let nid = null; if (e.huevo && T !== 'Nidada') { const ab = nidAbiertas(a); if (!ab.length) return msg('No tiene nidadas incubando. Anota primero los huevos a incubar.'); const k = ab.length === 1 ? 0 : await opciones('¿Cuál nidada?', '', ab.map(x => fmt(x.n.fecha) + ', ' + x.n.huevos + ' huevos')); if (k == null) return; nid = ab[k]; }
    if (T === 'Servicio' || T === 'Nidada') {
      if (T === 'Servicio' && repro(a).est === 'Preñada' && !(await si('Está confirmada como preñada. ¿Anotar otro servicio de todas formas?'))) return;
      const r = await formulario(tit, [hoyC(), ...(T === 'Servicio' ? [{ k: 'metodo', n: 'Método', t: 'sel', op: ['Monta natural', 'Inseminación', 'Transferencia de embrión'], req: 1, v: 'Monta natural' }] : [{ k: 'huevos', n: 'Cantidad de huevos', t: 'num', ent: 1, req: 1, pos: 1 }]), ...macho, nt]); if (!r) return;
      const pa = parentesco(a, ver('animal', r.toro)); if (pa && !(await si('Ese ' + e.padre.toLowerCase() + ' es ' + pa + '. ¿Guardar de todas formas?', 'Son familia'))) return;
      pon1('repro', Object.assign({ animal: a.id, tipo: T }, r)); nota((e.huevo ? 'Nacimiento probable: ' : 'Parto probable: ') + fmt(mas(r.fecha, e.gestacion)));
    } else if (T === 'Revisión') {
      const r = await formulario(tit, e.huevo ? [hoyC(), { k: 'fertiles', n: 'Huevos fértiles', t: 'num', ent: 1, req: 1 }, nt] : [hoyC(), { k: 'resultado', n: 'Resultado', t: 'sel', op: [['Preñada', 'Preñada'], ['Vacía', 'Vacía']], req: 1, v: 'Preñada' }, { k: 'dias', n: 'Días de preñez', t: 'num', ent: 1, si: v => v.resultado === 'Preñada' && !repro(a).serv, ayuda: 'Para calcular el parto, porque no hay servicio anotado.' }, nt], { revisar: async r => nid && r.fertiles > nid.n.huevos ? 'La nidada tiene ' + nid.n.huevos + ' huevos.' : r.dias > e.gestacion ? 'Son más días de los que dura la preñez.' : '' });
      if (r) { pon1('repro', Object.assign({ animal: a.id, tipo: T, serv: nid ? nid.n.id : '' }, r)); nota('Revisión guardada'); }
    } else if (T === 'Parto') {
      const s = nid ? nid.n : repro(a).serv, u = !nid && repro(a).ult, r = await formulario(tit, [hoyC(), { k: 'hembras', n: 'Hembras vivas', t: 'num', ent: 1, v: 0, req: 1 }, { k: 'machos', n: 'Machos vivos', t: 'num', ent: 1, v: 0, req: 1 }, { k: 'muertos', n: 'Nacidos muertos', t: 'num', ent: 1, v: 0, req: 1 }, ...(s && s.toro ? [] : [campoAnimal('padre', 'Padre', null, x => x.sexo === 'Macho')]), { k: 'fichas', n: '¿Crear la ficha de cada cría?', t: 'sel', op: ['Sí', 'No'], v: 'Sí', req: 1, ayuda: 'Quedan con su madre y su padre; el microchip se pone después.' }, nt],
        { revisar: async r => { const n = r.hembras + r.machos + r.muertos; if (!n) return 'Anota al menos una cría.'; if (n > 30) return 'Son demasiadas crías. Revisa los números.'; if (s && r.fecha < s.fecha) return 'La fecha es anterior al servicio (' + fmt(s.fecha) + ').'; if (nid && n > nid.n.huevos) return 'La nidada tiene ' + nid.n.huevos + ' huevos.'; if (u && u.fecha === r.fecha) return 'Ya hay un parto anotado con esa fecha.'; return ''; } }); if (!r) return;
      const c = regParto(a, { fecha: r.fecha, hembras: r.hembras, machos: r.machos, muertos: r.muertos, padre: r.padre, fichas: r.fichas === 'Sí', serv: nid ? nid.n.id : '', notas: r.notas }); nota('Guardado' + (c.length ? ' con ' + plural(c.length, 'cría', 'crías') : '')); if (c.length === 1) ir('ficha', c[0].id);
    } else { const r = await formulario(tit, [hoyC(), nt]); if (r) { pon1('repro', Object.assign({ animal: a.id, tipo: T }, r)); nota('Guardado'); } }
  },
  async nuevaSalud(v) { const a = v && ver('animal', v), r = await formulario(a ? 'Salud de ' + rotulo(a) : 'Vacuna o tratamiento', [...(a ? [] : [campoAnimal('a', 'Animal', null, x => x.estado === 'Activo', { req: 1 })]), ...camposSalud(ESPECIES[E])], { revisar: revSalud }); if (r) guardarSalud([a || ver('animal', r.a)], r); },
  async saludGrupo() { const g = opGrupos(), i = await opciones('¿A cuál grupo?', '', ['Todos los animales'].concat(g.map(x => x[1]))); if (i == null) return; const ids = await elegirVarios('¿A cuáles?', activos().filter(a => !i || a.grupo === g[i - 1][0]), activos().filter(a => !i || a.grupo === g[i - 1][0]).map(a => a.id)); if (!ids) return; const r = await formulario('Vacuna o tratamiento para ' + nAnim(ids.length), camposSalud(ESPECIES[E]), { revisar: revSalud }); if (r) guardarSalud(ids.map(x => ver('animal', x)), r); },
  async nuevaTarea() { const r = await formulario('Tarea nueva', [{ k: 'texto', n: 'Qué hay que hacer', req: 1 }, hoyC('Para cuándo', { futuro: 1 })]); if (r) pon1('tarea', Object.assign({ esp: '' }, r)); },
  async tareaHecha(v) { const t = ver('tarea', v); if (await si(t.texto, '¿Ya se hizo?')) pon1('tarea', Object.assign({}, t, { hecha: hoy() })); },
  /* grupos y potreros */
  async nuevoGrupo() { const r = await formulario('Grupo nuevo', [{ k: 'nombre', n: 'Nombre', req: 1 }, { k: 'potrero', n: 'Lugar', t: 'sel', op: todos('potrero').map(p => [p.id, p.nombre]) }], { revisar: async r => opGrupos().some(g => sinTilde(g[1]) === sinTilde(r.nombre)) ? 'Ya hay un grupo con ese nombre.' : '' }); if (r) pon1('grupo', Object.assign({ esp: E, desde: r.potrero ? hoy() : '' }, r)); },
  async grupo(v) {
    const g = ver('grupo', v), l = activos().filter(a => a.grupo === v), i = await opciones(g.nombre, nAnim(l.length), ['Ver sus animales', 'Cambiar de lugar', 'Cambiar el nombre', ...(l.length ? [] : ['Borrar el grupo'])]);
    if (i === 0) { st = { grupo: v }; ir('animales'); } if (i === 2) { const r = await formulario('Cambiar el nombre', [{ k: 'nombre', n: 'Nombre', req: 1, v: g.nombre }]); if (r) pon1('grupo', Object.assign({}, g, r)); } if (i === 3) pon1('grupo', Object.assign({}, g, { del: 1 }));
    if (i === 1) { const r = await formulario('¿A dónde va ' + g.nombre + '?', [{ k: 'potrero', n: 'Lugar', t: 'sel', op: todos('potrero').map(p => [p.id, p.nombre]), v: g.potrero }]); if (r && r.potrero !== (g.potrero || '')) { const an = ver('potrero', g.potrero); poner(['grupo', Object.assign({}, g, { potrero: r.potrero, desde: r.potrero ? hoy() : '' })], ['potmov', { grupo: g.id, potrero: g.potrero || '', desde: g.desde || '', hasta: hoy() }], ...(an ? [['potrero', Object.assign({}, an, { libre: hoy() })]] : [])); } }
  },
  async mover() { const ids = await elegirVarios('¿Cuáles animales se mueven?', activos()); if (ids) await moverA(ids); }, moverUno: v => moverA([v]),
  async nuevoPotrero(v) { const p = v ? ver('potrero', v) : {}, r = await formulario(v ? 'Editar' : 'Lugar nuevo', [{ k: 'nombre', n: 'Nombre', req: 1, v: p.nombre }, { k: 'area', n: 'Tamaño', t: 'num', v: p.area }, { k: 'unidad', n: 'Medida', t: 'sel', op: ['tareas', 'hectáreas', 'acres', 'metros cuadrados'], v: p.unidad || 'tareas', req: 1 }, { k: 'capacidad', n: 'Cuántos animales caben', t: 'num', ent: 1, v: p.capacidad }, { k: 'notas', n: 'Notas', t: 'area', v: p.notas }]); if (r) pon1('potrero', Object.assign({}, p, r)); },
  async potrero(v) { const p = ver('potrero', v), oc = todos('grupo').some(g => g.potrero === v), i = await opciones(p.nombre, p.notas, ['Editar', ...(oc ? [] : ['Borrar'])]); if (i === 0) await ACC.nuevoPotrero(v); if (i === 1) pon1('potrero', Object.assign({}, p, { del: 1 })); },
  /* inventario y dinero */
  async nuevoItem(v) { const p = v ? ver('item', v) : {}, r = await formulario(v ? 'Editar artículo' : 'Artículo nuevo', [{ k: 'nombre', n: 'Nombre', req: 1, v: p.nombre }, { k: 'clase', n: 'Clase', t: 'sel', op: CLASES_ITEM, req: 1, v: p.clase || 'Alimento' }, { k: 'unidad', n: 'Se mide en', t: 'sel', op: ['libras', 'kilos', 'sacos', 'litros', 'frascos', 'dosis', 'pacas', 'unidades'], req: 1, v: p.unidad || 'libras' }, { k: 'minimo', n: 'Avisar cuando queden', t: 'num', v: p.minimo }], { revisar: async r => todos('item').some(i => i.id !== p.id && sinTilde(i.nombre) === sinTilde(r.nombre)) ? 'Ya existe un artículo con ese nombre.' : '' }); return r ? pon1('item', Object.assign({}, p, r)) : null; },
  async item(v) { const p = ver('item', v), i = await opciones(p.nombre, f1(existencia(p)) + ' ' + p.unidad, ['Compra', 'Consumo', 'Corregir la existencia', 'Editar']); if (i === 3) return ACC.nuevoItem(v); if (i === 2) { const r = await formulario('Corregir la existencia', [{ k: 'q', n: 'Cantidad real (' + p.unidad + ')', t: 'num', req: 1 }]); if (r) { const d = red(r.q - existencia(p), 3); if (d) poner(['inv', { item: v, tipo: 'Ajuste', cant: d, fecha: hoy(), grupo: '' }], anotar('Corrigió la existencia de ' + p.nombre)); } return; } if (i != null) await ACC.inv(['Compra', 'Consumo'][i], v); },
  async inv(t, id) {
    if (!todos('item').length && !(await ACC.nuevoItem())) return; const c = t === 'Compra', gs = opGrupos().concat(todos('lote').filter(l => !l.cerrado).map(l => [l.id, l.nombre]));
    const r = await formulario(t, [{ k: 'item', n: 'Artículo', t: 'sel', op: todos('item').map(i => [i.id, i.nombre + ' (' + i.unidad + ')']), req: 1, v: id }, { k: 'cant', n: 'Cantidad', t: 'num', req: 1, pos: 1 }, hoyC(), ...(c ? [{ k: 'costo', n: 'Costo total', t: 'num', ayuda: 'Se anota como gasto.' }] : [{ k: 'grupo', n: 'Para cuál grupo', t: 'sel', op: gs }])], { revisar: async r => !c && r.cant > existencia(ver('item', r.item)) + 1e-6 ? 'Solo quedan ' + f1(existencia(ver('item', r.item))) + '. Si hay más, corrige la existencia.' : '' }); if (!r) return;
    const ref = nuevoId(), it = ver('item', r.item); poner(['inv', Object.assign({ tipo: t, ref, grupo: '' }, r)], ...(r.costo ? [['dinero', { esp: '', tipo: 'Gasto', cat: it.clase === 'Medicina' ? 'Medicinas' : it.clase === 'Otro' ? 'Otro gasto' : 'Alimento', monto: r.costo, fecha: r.fecha, desc: f1(r.cant) + ' ' + it.unidad + ' de ' + it.nombre, ref }]] : [])); nota(t + ' guardad' + (c ? 'a' : 'o'));
  },
  async dinero(t) { const r = await formulario(t, [{ k: 'cat', n: 'Categoría', t: 'sel', op: t === 'Gasto' ? CAT_GASTO : CAT_INGRESO, req: 1 }, { k: 'monto', n: 'Monto en ' + C.moneda, t: 'num', req: 1, pos: 1 }, hoyC(), { k: 'desc', n: 'Descripción' }]); if (r) { pon1('dinero', Object.assign({ tipo: t, esp: E }, r)); nota(t + ' guardado'); } },
  /* salidas y reportes */
  nuevaSalida: t => salidaDe(t), async salidaDe(v) { const i = await opciones('Dar salida', rotulo(ver('animal', v)), SALIDAS); if (i != null) await salidaDe(SALIDAS[i], [v]); },
  verSalida: v => { const s = ver('salida', v); return verReporte(Object.assign(repSalida(s), { esp: s.esp })); }, async anular(v) { const s = ver('salida', v); if (await pedirClave('Anular salida', nAnim(s.lista.length) + (s.lista.length === 1 ? ' vuelve' : ' vuelven') + ' a la finca y se borra el ingreso.')) { anularSalida(s); nota('Salida anulada'); } },
  rep: pedirReporte, async repPDF() { const f = await hacerPDF(st.rep); if (await si('Guardado en ' + f.ruta, 'PDF listo', 'Abrir') && A && !A.abrir(f.uri, f.mime)) await msg('No hay una aplicación para abrir PDF en esta tableta.'); }, async repExcel() { const f = hacerExcel(st.rep); await msg('Guardado en ' + f.ruta, 'Excel listo'); }, async repEnviar() { enviar(await hacerPDF(st.rep), st.rep.titulo); },
  /* lotes de aves */
  async nuevoLote() { const r = await formulario('Lote nuevo', [{ k: 'nombre', n: 'Nombre del lote', req: 1 }, { k: 'clase', n: 'Clase', t: 'sel', op: ESPECIES.aves.clases, req: 1 }, { k: 'cant', n: 'Cantidad de aves', t: 'num', ent: 1, req: 1, pos: 1 }, hoyC('Fecha de entrada'), { k: 'costo', n: 'Costo total', t: 'num', ayuda: 'Se anota como gasto.' }]); if (!r) return; const id = nuevoId(); poner(['lote', { id, nombre: r.nombre, clase: r.clase, cant: r.cant, fecha: r.fecha }], ...(r.costo ? [['dinero', { esp: 'aves', tipo: 'Gasto', cat: 'Compra de animales', monto: r.costo, fecha: r.fecha, desc: 'Lote ' + r.nombre, ref: id }]] : [])); ir('lote', id); },
  async lmov(t) {
    const l = ver('lote', X), q = { k: 'cant', n: t === 'Huevos' ? 'Cantidad de huevos' : 'Cantidad de aves', t: 'num', ent: 1, req: 1, pos: 1 };
    const r = await formulario({ Salud: 'Vacuna o tratamiento', Salida: 'Venta o salida', Peso: 'Peso promedio' }[t] || t, [hoyC(), t === 'Peso' ? { k: 'peso', n: 'Peso promedio en ' + Uni(), t: 'num', req: 1, pos: 1 } : t === 'Salud' ? { k: 'notas', n: 'Qué se aplicó', req: 1 } : q, ...(t === 'Salida' ? [{ k: 'monto', n: 'Precio total', t: 'num', ayuda: 'Se anota como ingreso.' }] : []), ...(t === 'Salud' ? [{ k: 'prox', n: 'Próxima vez', t: 'fecha', futuro: 1 }] : [{ k: 'notas', n: 'Notas', t: 'area' }])], { revisar: async r => r.fecha < l.fecha ? 'El lote entró el ' + fmt(l.fecha) + '.' : (t === 'Muertes' || t === 'Salida') && r.cant > avesVivas(l) ? 'Solo quedan ' + avesVivas(l) + ' vivas.' : '' }); if (!r) return;
    const { monto, prox, ...d } = r, ref = nuevoId(); poner(['lotemov', Object.assign({ lote: l.id, tipo: t, ref }, d)], ...(monto ? [['dinero', { esp: 'aves', tipo: 'Ingreso', cat: 'Venta de animales', monto, fecha: r.fecha, desc: r.cant + ' aves del lote ' + l.nombre, ref }]] : []), ...(prox ? [['tarea', { esp: 'aves', texto: r.notas + ': lote ' + l.nombre, fecha: prox }]] : [])); nota('Guardado');
  },
  async lcerrar(v) { const l = ver('lote', v); if (l.cerrado || await si('Quedan ' + avesVivas(l) + ' vivas. El lote se guarda y sale de la lista de activos.', '¿Cerrar el lote?')) pon1('lote', Object.assign({}, l, { cerrado: l.cerrado ? '' : hoy() })); },
  /* configuración */
  async confFinca() { const hp = todos('peso').length || todos('lotemov').some(m => m.tipo === 'Peso'), usa = k => ESPECIES[k].lotes ? todos('lote').length : todos('animal').some(a => a.esp === k), r = await formulario('Finca, operador y especies', [{ k: 'finca', n: 'Nombre de la finca', v: C.finca, req: 1 }, { k: 'operador', n: 'Operador', v: C.operador }, { k: 'correos', n: 'Correos para los reportes', v: C.correos, ayuda: 'Separados por punto y coma.' }, { k: 'moneda', n: 'Moneda', v: C.moneda, req: 1 }, ...(hp ? [] : [{ k: 'unidad', n: 'Peso en', t: 'sel', op: [['kg', 'Kilos'], ['lb', 'Libras']], req: 1, v: C.unidad }]), ...camposEsp(C.especies)], { revisar: async r => { const q = C.especies.find(k => r['e_' + k] !== 'Sí' && usa(k)); return q ? 'No puedes quitar ' + ESPECIES[q].nombre + ' porque tiene registros.' : revEsp(r); } }); if (!r) return; const es = espDe(r); conf({ finca: r.finca, operador: nombrePropio(r.operador), correos: r.correos, moneda: r.moneda, unidad: r.unidad || C.unidad, especies: es }); if (!es.includes(E)) E = es[0]; nota('Guardado'); },
  async respaldar() { const r = respaldar('Respaldo'); conf({ ultResp: hoy() }); await msg('Guardado en ' + r.ruta + '\n\nCópialo también fuera de la tableta, por si se daña o se pierde.', 'Respaldo listo'); },
  async restaurar() { if (C && !(await pedirClave('Restaurar un respaldo', 'Los datos de ahora se cambian por los del respaldo. Antes se guarda una copia de lo que hay.'))) return; if (!A) return msg('Solo funciona en la tableta.'); const e = await new Promise(k => { window.__restaurado = (ok, t) => k([ok, t]); A.restaurar(); }); if (!e[0]) { if (e[1]) await msg('No se cambió nada. ' + e[1], 'No se pudo restaurar'); return; } cargar(); E = C.especies[0]; st = {}; ir('inicio', '', 1); await msg('Respaldo restaurado.'); },
  async verFotos() { if (!(await pedirClave('Verificar fotos'))) return; let ok = 0; const mal = []; for (const a of todos('animal').filter(a => a.foto)) { const h = await huellaFoto(a.foto.n); if (h === a.foto.h) ok++; else mal.push((h ? 'Cambiada: ' : 'Falta: ') + rotulo(a)); } await msg('Correctas: ' + ok + '\nCon problema: ' + mal.length + (mal.length ? '\n\n' + mal.join('\n') : ''), 'Verificación de fotos'); },
  async cambiarClave() { if (!(await pedirClave('Cambiar la clave', 'Escribe la clave actual o el código de rescate.'))) return; const r = await formulario('Clave nueva', claveNueva, { revisar: async r => revClave(r) }); if (!r) return; const [k, rc] = await hacerClave(r.c); conf(k); poner(anotar('Cambió la clave del dueño')); await avisoRescate(rc); },
  async bitacora() { if (!(await pedirClave('Registro de movimientos'))) return; const l = todos('bitacora').sort((a, b) => b.mod - a.mod); await verReporte({ titulo: 'REGISTRO DE MOVIMIENTOS', com: 1, lineas: [], tablas: [{ cab: ['Fecha', 'Hora', 'Movimiento', 'Operador'], filas: l.map(x => [fmt(x.fecha), x.hora, x.texto, x.operador]) }] }); },
  async reiniciar() { if (!(await pedirClave('Borrar todo', 'Se borran todos los animales, registros y fotos de esta tableta. Antes se guarda un respaldo completo.'))) return; if (!(await si('Esto deja la app en blanco. ¿Seguro?', 'Último aviso', 'Borrar todo'))) return; const r = respaldar('Antes_de_borrar'); if (A) { const e = A.vaciar(); if (e) throw new Error(e); } else localStorage.removeItem('ganadero'); cargar(); E = 'vacuno'; V = 'inicio'; pila = []; await msg('La app quedó en blanco. El respaldo está en ' + r.ruta); }
};
async function moverA(ids) { if (!opGrupos().length) return msg('Primero agrega un grupo.'); const r = await formulario('Mover ' + nAnim(ids.length), [{ k: 'g', n: 'Al grupo', t: 'sel', op: opGrupos(), req: 1 }], { boton: 'Mover' }); if (r) { poner(...ids.map(i => ['animal', Object.assign({}, ver('animal', i), { grupo: r.g })])); nota('Movido a ' + ver('grupo', r.g).nombre); } }

let ocupado = false;
async function hacer(a, v) {
  if (ocupado) return; ocupado = true;
  try { await ACC[a](v); } catch (e) { console.error(e && e.stack || e); await msg((e && e.message) || String(e), 'No se pudo completar'); }
  finally { ocupado = false; if (a !== 'menu' && a !== 'atras') pintar(); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'), n = $('nav'); if (b) { e.preventDefault(); hacer(b.dataset.a, b.dataset.v); } else if (n && n.classList.contains('ver') && !n.contains(e.target)) n.classList.remove('ver'); });
/* Lector Bluetooth en cualquier pantalla: escribe muy rápido y termina en Enter. */
let lec = '', lt = 0;
document.addEventListener('keydown', e => {
  if (!C || cerrarVentana || ESPECIES[E].lotes || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) { lec = ''; return; }
  const t = Date.now(); if (t - lt > 250) lec = ''; lt = t;
  if (e.key === 'Enter') { if (lec.length >= 8) { e.preventDefault(); e.stopPropagation(); const c = lec; lec = ''; ACC.__chip = abrirChip; hacer('__chip', c); } lec = ''; } else if (e.key.length === 1) lec += e.key;
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && cerrarVentana) cerrarVentana(); });

/* Autoprueba para el emulador: solo corre con la app vacía y borra lo que crea. */
async function autoprueba() {
  const ok = (c, t) => { if (!c) throw new Error('Falló: ' + t); };
  try {
    ok(!C, 'la app debe estar vacía'); const [k] = await hacerClave('prueba'); conf(Object.assign({ id: 'finca', finca: 'Prueba', operador: 'Prueba', correos: '', unidad: 'kg', moneda: 'RD$', especies: ['vacuno', 'gallos'], disp: 'p', jor: {} }, k));
    ok(await claveBuena('prueba') && !(await claveBuena('otra')), 'clave');
    const v = pon1('animal', { esp: 'vacuno', p: '00074E52E1', s: '', arete: '1', nombre: 'Luna', sexo: 'Hembra', nac: mas(hoy(), -1500), estado: 'Activo' }), t = pon1('animal', { esp: 'vacuno', p: '956000012345678', s: '', arete: '2', nombre: 'Rey', sexo: 'Macho', nac: mas(hoy(), -1600), estado: 'Activo' });
    iniciarJornada(mas(hoy(), -30)); regPeso(v, 400, jor().fecha, true); iniciarJornada(hoy()); ok(regPeso(v, 430.5, hoy(), true).cambio === 30.5, 'peso'); ok(noDetectados().length === 1, 'no detectados');
    pon1('repro', { animal: v.id, tipo: 'Servicio', fecha: mas(hoy(), -283), toro: t.id }); ok(repro(v).prob === hoy(), 'parto probable'); const c = regParto(v, { fecha: hoy(), machos: 1, hembras: 1, muertos: 0, fichas: true }); ok(c.length === 2 && c[0].padre === t.id && hijos(v).length === 2, 'parto');
    pon1('salud', { animal: v.id, tipo: 'Tratamiento', producto: 'X', fecha: hoy(), rLeche: 3, proxima: mas(hoy(), 5) }); ok(retLeche(v) === mas(hoy(), 3), 'retiro'); ok(tareas().length === 1, 'tareas');
    const s = regSalida({ tipo: 'Venta', fecha: hoy(), animales: [{ id: t.id, precio: 1000 }] }); ok(ver('animal', t.id).estado === 'Vendido' && todos('dinero').length === 1, 'venta'); const px = await hacerPDF(repSalida(s)); hacerExcel(repSalida(s)); ok(px.ok, 'pdf'); anularSalida(s); ok(ver('animal', t.id).estado === 'Activo' && !todos('dinero').length, 'anular');
    const n = todos('animal').length; cargar(); ok(todos('animal').length === n && C.finca === 'Prueba', 'base de datos: ' + n + ' y ' + todos('animal').length); respaldar('Autoprueba'); for (const x of MENU()) { V = x; pintar(); }
    A.vaciar(); cargar(); V = 'inicio'; pintar(); ok(!C, 'vaciar'); A.selfTestDone('OK');
  } catch (e) { A.selfTestDone('FALLO ' + e.message); }
}
window.addEventListener('load', async () => {
  cargar(); if (A && A.isSelfTest()) { pintar(); return autoprueba(); }
  let g = ''; try { g = localStorage.getItem('especie'); } catch (e) { } if (C) E = C.especies.includes(g) ? g : C.especies[0];
  pintar();
  if (C && A && C.auto !== hoy()) { const r = JSON.parse(A.respaldoDiario('Automatico_' + sello() + '.zip')); if (r.ok) conf({ auto: hoy() }); }
});
