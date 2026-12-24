'use strict';
/* Todo lo que cambia de una especie a otra vive aquí. Las pantallas son las mismas. */
const ESPECIES = {
  vacuno: { nombre: 'Vacas', uno: 'vacuno', gestacion: 283, revisar: 45, secar: 60, leche: true, madre: 'Vaca', padre: 'Toro', adulto: 24,
    etapas: { hj: 'Ternera', hm: 'Novilla', ha: 'Vaca', mj: 'Ternero', mm: 'Torete', ma: 'Toro', mc: 'Novillo' }, joven: 12,
    razas: ['Brahman', 'Holstein', 'Pardo Suizo', 'Jersey', 'Gyr', 'Girolando', 'Romana Roja', 'Criollo', 'Senepol', 'Charolais', 'Limousin', 'Simmental', 'Angus', 'Cruce'] },
  caprino: { nombre: 'Cabras', uno: 'caprino', gestacion: 150, revisar: 45, secar: 60, leche: true, madre: 'Cabra', padre: 'Chivo', adulto: 12,
    etapas: { hj: 'Cabrita', hm: 'Cabra joven', ha: 'Cabra', mj: 'Cabrito', mm: 'Chivo joven', ma: 'Chivo', mc: 'Chivo castrado' }, joven: 6,
    razas: ['Boer', 'Nubia', 'Saanen', 'Alpina', 'Toggenburg', 'Criolla', 'Cruce'] },
  ovino: { nombre: 'Ovejas', uno: 'ovino', gestacion: 147, revisar: 45, secar: 60, leche: true, madre: 'Oveja', padre: 'Carnero', adulto: 12,
    etapas: { hj: 'Cordera', hm: 'Borrega', ha: 'Oveja', mj: 'Cordero', mm: 'Borrego', ma: 'Carnero', mc: 'Capón' }, joven: 6,
    razas: ['Pelibuey', 'Katahdin', 'Dorper', 'Barbados Barriga Negra', 'Criolla', 'Cruce'] },
  porcino: { nombre: 'Cerdos', uno: 'porcino', gestacion: 114, revisar: 28, secar: 0, leche: false, madre: 'Cerda', padre: 'Verraco', adulto: 8,
    etapas: { hj: 'Lechona', hm: 'Cerda joven', ha: 'Cerda', mj: 'Lechón', mm: 'Cerdo joven', ma: 'Verraco', mc: 'Cerdo castrado' }, joven: 3,
    razas: ['Yorkshire', 'Landrace', 'Duroc', 'Hampshire', 'Pietrain', 'Criollo', 'Cruce'] },
  gallos: { nombre: 'Gallos de lidia', uno: 'ave', gestacion: 21, revisar: 10, secar: 0, leche: false, huevo: true, dec: 2, madre: 'Gallina', padre: 'Gallo', adulto: 8,
    etapas: { hj: 'Pollita', hm: 'Polla', ha: 'Gallina', mj: 'Pollito', mm: 'Pollo', ma: 'Gallo', mc: 'Gallo capón' }, joven: 3, raza: 'Casta o línea', color: 'Plumaje', arete: 'Placa o anillo',
    colores: ['Colorado', 'Giro', 'Negro', 'Blanco', 'Cenizo', 'Pinto', 'Canelo', 'Gallino', 'Otro'], razas: [] },
  aves: { nombre: 'Aves de producción', uno: 'ave', lotes: true, clases: ['Ponedoras', 'Pollos de engorde', 'Gallinas criollas', 'Pavos', 'Patos', 'Codornices', 'Guineas', 'Otra'] }
};
const COLORES = ['Negro', 'Blanco', 'Rojo', 'Marrón', 'Gris', 'Pinto', 'Cenizo', 'Otro'];
const SALUD = ['Vacuna', 'Desparasitación', 'Tratamiento', 'Enfermedad o lesión', 'Examen', 'Vitaminas', 'Otro'];
const CAT_GASTO = ['Alimento', 'Medicinas', 'Veterinario', 'Compra de animales', 'Mano de obra', 'Combustible', 'Equipos', 'Mantenimiento', 'Transporte', 'Otro gasto'];
const CAT_INGRESO = ['Venta de leche', 'Venta de animales', 'Matadero', 'Venta de huevos', 'Otro ingreso'];
const CLASES_ITEM = ['Alimento', 'Medicina', 'Mineral o sal', 'Semilla o abono', 'Otro'];
const SALIDAS = ['Venta', 'Matadero', 'Muerte', 'Robo o pérdida'];
const IC = {
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', animales: '<path d="M4 4c0 4 2 5 4 5h8c2 0 4-1 4-5M7 9c0 7 2 11 5 11s5-4 5-11M10 16h.01M14 16h.01"/>',
  peso: '<path d="M4 20h16l-2-12H6zM12 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 16l3-4"/>', leche: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>',
  repro: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>', salud: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  grupos: '<path d="M3 21V8M9 21V8M15 21V8M21 21V8M2 12h20M2 17h20"/>', inventario: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>',
  dinero: '<path d="M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6 9h.01M18 15h.01"/>', salida: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8zM6 20a2 2 0 100-4 2 2 0 000 4zM18 20a2 2 0 100-4 2 2 0 000 4z"/>',
  reportes: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>', tareas: '<path d="M4 6l2 2 3-4M4 14l2 2 3-4M12 7h8M12 15h8"/>', config: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 100-4 2 2 0 000 4zM8 19a2 2 0 100-4 2 2 0 000 4z"/>',
  lotes: '<path d="M12 3c4 0 7 6 7 11a7 7 0 01-14 0c0-5 3-11 7-11z"/>', chip: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', atras: '<path d="M15 5l-7 7 7 7"/>', mas: '<path d="M12 5v14M5 12h14"/>', foto: '<path d="M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z"/>'
};
const ico = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>';
