// Recorrido automático: node pruebas/prueba.js [carpeta de capturas]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '../app/src/main/assets/www'), sal = process.argv[2] || '/tmp/capturas'; fs.mkdirSync(sal, { recursive: true });
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
let n = 0; const ok = (c, t) => { if (!c) throw new Error('FALLÓ: ' + t); n++; };
(async () => {
  await new Promise(k => srv.listen(8123, k));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1180, height: 800 } }), errs = [];
  p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errs.push(m.text()); });
  const ev = f => p.evaluate(f), cap = t => p.screenshot({ path: sal + '/' + t + '.png' });
  const lleno = async o => { for (const [k, v] of Object.entries(o)) { const e = p.locator('#modal [data-k="' + k + '"]'); (await e.evaluate(x => x.tagName)) === 'SELECT' ? await e.selectOption({ label: v }) : await e.fill(String(v)); } };
  const bt = t => p.locator('#modal button', { hasText: new RegExp('^' + t.replace(/[()]/g, '\\$&') + '$') }).first();
  const guarda = async (o, t = 'Guardar') => { await lleno(o); await bt(t).click(); };
  const cierra = async () => { await p.waitForFunction(() => !cerrarVentana && !ocupado); };
  const toca = async (a, v) => { await p.locator('main [data-a="' + a + '"]' + (v ? '[data-v="' + v + '"]' : '')).first().click(); };
  const nav = async v => { await cierra(); await p.locator('nav [data-v="' + v + '"]').click(); await p.waitForFunction(x => V === x, v); };
  const cambia = async k => { await p.click('[data-a=especie]'); if (k === 'gallos') await cap('14_especies'); await p.click('.especies [data-k=' + k + ']'); await p.waitForFunction(k => E === k, k); };
  const err = () => p.locator('#modal .error').textContent();
  const hoy = await (await p.goto('http://localhost:8123/'), ev(() => fmt(hoy())));
  await cap('00_primera');
  // finca
  await p.click('[data-a=crear]'); await lleno({ finca: 'Finca La Esperanza', operador: 'juan PEREZ', e_gallos: 'Sí', e_porcino: 'Sí', e_aves: 'Sí', c: '1234', c2: '9999' }); await bt('Empezar').click(); ok(/no son iguales/.test(await err()), 'clave distinta'); await guarda({ c2: '1234' }, 'Empezar'); await bt('Aceptar').click(); await cierra();
  ok(await ev(() => C.operador === 'Juan Perez' && C.especies.length === 4), 'finca');
  // animales
  const alta = async (o, foto) => { await nav('animales'); await toca('nuevoAnimal'); await guarda(o); await bt('No').click(); await cierra(); };
  await alta({ p: '00074E52E1', arete: '101', nombre: 'Luna', sexo: 'Hembra', nac: '10/03/2021', raza: 'Holstein', color: 'Pinto', peso: '430' });
  await alta({ p: '956 000012345678', arete: '102', nombre: 'Rey', sexo: 'Macho', nac: '01/02/2020', raza: 'Brahman', peso: '610,5' });
  await alta({ arete: '103', nombre: 'Estrella', sexo: 'Hembra', nac: '05/05/2022', madre: '101', peso: '350' }).catch(() => 0);
  if (await ev(() => !!cerrarVentana)) { ok(false, 'alta Estrella: ' + await err()); }
  await nav('animales'); await toca('nuevoAnimal'); await lleno({ p: '00074E52E1', sexo: 'Macho' }); await bt('Guardar').click(); ok(/ya pertenece a Luna/.test(await err()), 'chip repetido'); await lleno({ p: '12345' }); await bt('Guardar').click(); ok(/no es válido/.test(await err()), 'chip malo'); await bt('Cancelar').click(); await cierra();
  ok(await ev(() => porChip('956000012345678').nombre === 'Rey' && ultPeso(porChip('956000012345678')).peso === 610.5), 'datos Rey');
  const id = await ev(() => Object.fromEntries(todos('animal').map(a => [a.nombre, a.id])));
  // lector en cualquier pantalla
  await nav('inicio'); await ev(() => document.activeElement.blur()); await p.keyboard.type('00074E52E1'); await p.keyboard.press('Enter'); await p.waitForFunction(() => V === 'ficha'); ok(await ev(() => ver('animal', X).nombre === 'Luna'), 'lector global');
  // foto
  const png = Buffer.from(await ev(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#9b7653'; x.fillRect(0, 0, 1600, 1200); x.fillStyle = '#fff'; x.beginPath(); x.arc(800, 600, 300, 0, 7); x.fill(); return c.toDataURL().split(',')[1]; }), 'base64');
  const fc = p.waitForEvent('filechooser'); await toca('foto'); await (await fc).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: png }); await p.waitForFunction(i => ver('animal', i).foto && !ocupado, id.Luna); await cap('01_ficha');
  // peso: jornadas
  await ev(() => { todos('animal').forEach(a => pesos(a).forEach(x => pon1('peso', Object.assign({}, x, { fecha: mas(hoy(), -40) })))); });
  await nav('peso'); await toca('jornada'); await guarda({ fecha: await ev(() => fmt(mas(hoy(), -20))) }, 'Iniciar'); await cierra();
  const c = async (a, w) => { await p.fill('#cap', a); await p.press('#cap', 'Enter'); await p.waitForFunction(() => st.pa && !ocupado); await p.fill('#cap', String(w)); await p.press('#cap', 'Enter'); };
  await c('00074E52E1', 445); await cierra(); await c('102', 600.5); await cierra(); ok(/perdió 10\.0/.test(await p.textContent('.cambio')), 'aviso de pérdida');
  await ev(() => { st = {}; pintar(); }); await toca('jornada'); await guarda({ fecha: hoy }, 'Iniciar'); await cierra(); await c('101', 45); await bt('No').click(); await cierra(); await p.fill('#cap', '460.5'); await p.press('#cap', 'Enter'); await cierra(); ok(await ev(() => jor().n === 2 && noDetectados().length === 2), 'jornada 2'); await cap('02_peso');
  await p.fill('#cap', 'ZZZ'); await p.press('#cap', 'Enter'); await cierra(); ok(await ev(() => todos('norec').length === 1), 'no reconocido');
  // reproducción
  const evento = async (a, nom, o) => { await p.evaluate(x => { st = { p: 'repro' }; ir('ficha', x, 1); }, a); await toca('nuevoRepro'); await bt(nom).click(); await guarda(o); };
  const F = d => p.evaluate(d => fmt(mas(hoy(), d)), d);
  await evento(id.Luna, 'Servicio (monta o inseminación)', { fecha: await F(-280), toro: '102' }); await cierra(); await evento(id.Luna, 'Revisión de preñez', { fecha: await F(-230) }); await cierra(); ok(await p.evaluate(i => repro(ver('animal', i)).est === 'Preñada' && repro(ver('animal', i)).prob === mas(hoy(), 3), id.Luna), 'preñez');
  await nav('inicio'); await cap('03_inicio'); await evento(id.Luna, 'Parto', { hembras: 1 }); await p.waitForFunction(() => V === 'ficha' && !ocupado); ok(await p.evaluate(i => { const h = ver('animal', X); return h.madre === i[0] && h.padre === i[1] && etapa(h) === 'Ternera'; }, [id.Luna, id.Rey]), 'cría'); await p.click('[data-v=familia]'); await cap('04_familia');
  await evento(id.Estrella, 'Servicio (monta o inseminación)', { toro: '102' }); await cierra();
  // parentesco: Rey con su hija
  const hija = await ev(() => todos('animal').find(a => a.padre).id); ok(await p.evaluate(i => parentesco(ver('animal', i[0]), ver('animal', i[1])) === 'su padre', [hija, id.Rey]), 'parentesco');
  // familia imposible
  await p.evaluate(x => { st = { p: 'familia' }; ir('ficha', x, 1); }, id.Luna); await toca('padres'); await lleno({ madre: '103' }); await bt('Guardar').click(); ok(/descendiente/.test(await err()), 'ciclo familiar'); await bt('Cancelar').click(); await cierra();
  // salud
  await nav('salud'); await toca('nuevaSalud'); await guarda({ a: '101', tipo: 'Tratamiento', producto: 'Oxitetraciclina', dosis: '20 ml', rLeche: 4, rCarne: 28, costo: 500 }); await cierra(); await toca('saludGrupo'); await bt('Todos los animales').click(); await p.locator('#modal [data-ok]').click(); await p.waitForSelector('#modal [data-k=producto]'); await guarda({ producto: 'Aftosa', costo: '1,000', proxima: await F(20) }); await cierra(); ok(await ev(() => todos('salud').length === 5 && suma(todos('dinero'), x => x.monto) === 1500), 'salud y costo');
  // leche
  await nav('leche'); await p.fill('#cap', '101'); await p.press('#cap', 'Enter'); await p.waitForFunction(() => st.la && !ocupado); ok(/retiro/.test(await p.textContent('main')), 'aviso de leche'); await p.fill('#cap', '12.5'); await p.press('#cap', 'Enter'); await cierra(); await p.fill('#cap', '102'); await p.press('#cap', 'Enter'); await cierra(); ok(/es macho/.test(await p.textContent('.captura .error')), 'macho no da leche'); await cap('05_leche');
  // potreros, grupos
  await nav('grupos'); await toca('nuevoPotrero'); await guarda({ nombre: 'Potrero Norte', area: 40, capacidad: 1 }); await cierra(); await toca('nuevoGrupo'); await guarda({ nombre: 'Ordeño', potrero: 'Potrero Norte' }); await cierra(); await toca('mover'); await p.check('#mt'); await p.locator('#modal [data-ok]').click(); await p.waitForSelector('#modal [data-k=g]'); await guarda({ g: 'Ordeño' }, 'Mover'); await cierra(); ok(/Pasa de su capacidad/.test(await p.textContent('main')), 'capacidad'); await cap('06_grupos');
  // inventario
  await nav('inventario'); await toca('nuevoItem'); await guarda({ nombre: 'Concentrado', minimo: 20 }); await cierra(); await toca('inv', 'Compra'); await guarda({ cant: 100, costo: 2500 }); await cierra(); await toca('inv', 'Consumo'); await lleno({ cant: 500 }); await bt('Guardar').click(); ok(/Solo quedan 100/.test(await err()), 'consumo excesivo'); await guarda({ cant: 85, grupo: 'Ordeño' }); await cierra(); ok(await ev(() => itemsBajos().length === 1), 'aviso de poco');
  await nav('dinero'); await toca('dinero', 'Ingreso'); await guarda({ cat: 'Venta de leche', monto: 8000 }); await cierra(); await cap('07_dinero');
  // salida
  await nav('salida'); await toca('nuevaSalida', 'Matadero'); await p.fill('#mk', '00074E52E1'); await p.press('#mk', 'Enter'); await p.locator('#modal [data-ok]').click(); ok(/retiro de carne/.test(await p.textContent('.caja')), 'aviso de carne'); await bt('No').click(); await cierra();
  await toca('nuevaSalida', 'Venta'); await p.fill('#mk', '102'); await p.press('#mk', 'Enter'); await p.locator('#modal [data-ok]').click(); await p.waitForSelector('#modal [data-k=quien]'); await lleno({ total: 45000, quien: 'PEDRO gomez', c: 'mala' }); await bt('Registrar salida').click(); await p.waitForFunction(() => /incorrecta/.test(document.querySelector('#modal .error').textContent)); await guarda({ c: '1234' }, 'Registrar salida'); await p.waitForFunction(() => V === 'reporte' && !ocupado); ok(await ev(() => todos('salida')[0].quien === 'Pedro Gomez' && todos('dinero').some(d => d.monto === 45000)), 'venta'); await cap('08_venta');
  // reportes: todos a PDF y Excel
  for (const e of await ev(() => C.especies)) { const l = await p.evaluate(async e => { E = e; const r = []; for (const k in REP) { const R = REP[k]; if (!(R.com || !!R.lote === !!ESPECIES[E].lotes) || (R.si && !R.si(ESPECIES[E]))) continue; let v = { d: mas(hoy(), -60), h: hoy(), a: '1', b: '2' }; if (['comp', 'hoy'].includes(k) && jor().n < 2) continue; const x = R.gen(v); await hacerPDF(x); hacerExcel(x); r.push(k); } return r; }, e); ok(l.length > 2, 'reportes ' + e); }
  await p.evaluate(async i => { E = 'vacuno'; const f = await hacerPDF(repFicha(ver('animal', i))); window.__ficha = f; }, id.Luna);
  for (const f of await ev(() => __archivos.filter(x => /pdf|xlsx/.test(x.nombre)).map(x => [x.nombre, x.b64]))) fs.writeFileSync(sal + '/' + f[0], Buffer.from(f[1], 'base64'));
  // cerrar ciclo
  await nav('peso'); await toca('cerrarCiclo'); await bt('Cerrar ciclo').click(); await bt('Aceptar').click({ timeout: 20000 }); await cierra(); ok(await ev(() => jor().ciclo === 2 && jor().n === 0 && activos().length === 3), 'ciclo 2');
  // gallos
  await cambia('gallos'); await cierra(); await alta({ p: '00074E52E2', arete: 'P-7', nombre: 'Colorao', sexo: 'Macho', raza: 'Línea 1', color: 'Colorado', peso: '2.15', nac: '01/01/2025' }); await alta({ arete: 'P-8', nombre: 'Canela', sexo: 'Hembra', nac: '01/01/2025' }); const g = await ev(() => Object.fromEntries(todos('animal').map(a => [a.nombre, a.id])));
  await evento(g.Canela, 'Huevos a incubar', { fecha: await F(-21), huevos: 10, toro: 'P-7' }); await cierra(); await evento(g.Canela, 'Huevos a incubar', { fecha: await F(-5), huevos: 8, toro: 'P-7' }); await cierra(); ok(await p.evaluate(i => nidAbiertas(ver('animal', i)).length === 2, g.Canela), 'dos nidadas');
  await toca('nuevoRepro'); await bt('Nacimiento de pollitos').click(); await p.locator('#modal [data-i="0"]').click(); await guarda({ machos: 3, hembras: 4 }); await cierra(); ok(await p.evaluate(i => nidAbiertas(ver('animal', i)).length === 1 && hijos(ver('animal', i)).length === 7, g.Canela), 'pollitos'); await p.click('[data-v=familia]'); await cap('09_gallos'); await nav('inicio'); await cap('15_inicio_gallos'); await nav('animales'); await cap('16_lista_gallos');
  // cerdos
  await cambia('porcino'); await cierra(); await alta({ arete: 'C1', sexo: 'Hembra', nac: '01/01/2025' }); await nav('reportes');
  // aves por lote
  await cambia('aves'); await cierra(); await nav('lotes'); await toca('nuevoLote'); await guarda({ nombre: 'Lote 1', clase: 'Ponedoras', cant: 100, fecha: await F(-30), costo: 20000 }); await cierra(); await toca('lmov', 'Huevos'); await guarda({ cant: 80 }); await cierra(); await toca('lmov', 'Muertes'); await lleno({ cant: 101 }); await bt('Guardar').click(); ok(/Solo quedan 100/.test(await err()), 'muertes de más'); await guarda({ cant: 2 }); await cierra(); ok(await ev(() => avesVivas(ver('lote', X)) === 98), 'lote'); await cap('10_lote');
  for (const v of await ev(() => MENU())) await nav(v);
  await cambia('vacuno'); await cierra(); for (const v of await ev(() => MENU())) { await nav(v); } await cap('11_config');
  ok(await ev(() => { const x = (e, d, s = 'Hembra') => etapa({ id: 'x', esp: e, sexo: s, nac: mas(hoy(), -d) }); return [x('caprino', 60), x('caprino', 250), x('caprino', 1100), x('ovino', 60), x('ovino', 60, 'Macho'), x('ovino', 250), x('ovino', 400), x('ovino', 400, 'Macho'), x('vacuno', 1100), x('porcino', 400)].join() === 'Cabrita,Cabra joven,Cabra,Cordera,Cordero,Borrega,Oveja,Carnero,Novilla,Cerda joven'; }), 'nombres por edad');
  // borrar con clave y dinero ligado; anular salida
  await nav('salida'); await toca('anular'); await guarda({ c: '1234' }, 'Continuar'); await cierra(); ok(await ev(() => activos().length === 4 && !todos('dinero').some(d => d.monto === 45000)), 'anular');
  // recarga: los datos siguen
  const antes = await ev(() => todos('animal').length); await p.reload(); await p.waitForFunction(() => C); ok(await ev(() => todos('animal').length) === antes, 'datos tras cerrar');
  // cambio de clave y código de rescate
  await nav('config'); await toca('cambiarClave'); await guarda({ c: '1234' }, 'Continuar'); await p.waitForSelector('#modal [data-k=c2]'); await guarda({ c: 'nueva1', c2: 'nueva1' }); await p.waitForFunction(() => /código/.test(document.querySelector('.caja').textContent)); const rc = (await p.textContent('.caja p')).match(/[A-Z0-9]{10}/)[0]; await bt('Aceptar').click(); await cierra(); ok(await p.evaluate(async r => await claveBuena(r) && await claveBuena('nueva1') && !(await claveBuena('1234')), rc), 'rescate');
  // teléfono
  await p.setViewportSize({ width: 390, height: 800 }); for (const v of ['inicio', 'animales', 'peso', 'grupos', 'dinero', 'config', 'tareas']) { await p.evaluate(v => ir(v, '', 1), v); ok(await ev(() => document.documentElement.scrollWidth <= 390 && document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth + 1), 'ancho ' + v); } await p.evaluate(() => ir('inicio', '', 1)); await cap('12_telefono'); await p.click('#menu'); await p.waitForTimeout(300); await cap('13_menu');
  ok(!errs.length, 'errores: ' + errs.join(' | ')); console.log('OK: ' + n + ' comprobaciones'); await b.close(); srv.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
