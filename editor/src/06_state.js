// ───────────────────────── estado y datos de ejemplo ─────────────────────────
const ESTADO_VERSION = 11;
const LEGALES_VIEJO = 'Imágenes ilustrativas. Precios finales en pesos argentinos.';   // hasta la v3.0 (ahora «precios finales» ya va en la letra chica)

// `archivo` = ruta de la foto dentro de la carpeta "productos" (programa local); `img` = foto incrustada (página suelta).
const nuevoProducto = (o = {}) => ({ id: uid(), nombre: '', desc: '', regular: '', pct: '', final: '', cant: '', unidad: '', etiqueta: '', nota: '', pago: '', img: null, imgV: 0, archivo: null, mtime: null, demo: null, recordado: false, alfa: false, quitarFondo: false, tol: 40, zoom: 1, dx: 0, dy: 0, fotosExtra: [], ...o });   // fotosExtra: otras fotos en el mismo cuadro (Fernet + gaseosa). combo: true = el de Marketing
/** Combos de comida que ya arma Rivero Market (se cargan solos al elegir el fondo, mientras no los cambies). */
const COMBOS_COMIDA = {
  panchos: { cartel: '¡SÚPER OFERTA!', nombre: 'Combo Panchos', precio: '10.500', items: [['2', 'Pan de Viena Soraide x6'], ['2 paq.', 'Salchichas La Blanca'], ['1', 'Mayonesa Fiesta 237 g'], ['1', 'Ketchup Danica 220 g'], ['1', 'Mostaza Danica 220 g'], ['100 g', 'Papas pay sueltas']] },
  pizza: { cartel: '¡SÚPER OFERTA!', nombre: 'Combo Pizzas', precio: '12.700', items: [['1', 'Prepizza Soraide x3'], ['750 g', 'Cremoso Taurinos'], ['1', 'Salsa para pizza Noel 340 g'], ['200 g', 'Paleta especial'], ['100 g', 'Aceitunas descarozadas'], ['1', 'Ají en vaina']] },
  hamburguesa: { cartel: '¡SÚPER OFERTA!', nombre: 'Combo Burgers', precio: '8.000', items: [['1', 'Pan de hamburguesa Soraide x6'], ['3 paq.', 'Medallones Riccissima'], ['150 g', 'Queso cheddar La Serenísima'], ['1', 'Mayonesa Fiesta 237 g']] },
};
const comboComida = id => { const c = COMBOS_COMIDA[id] || COMBOS_COMIDA.panchos; return { cartel: c.cartel, nombre: c.nombre, precio: c.precio, antes: '', nota: '', opac: 0.82, estilo: 'flotante', tamTexto: 1.25, tamPrecio: 1, alinear: 'centro', auto: true, items: c.items.map(([cant, texto]) => ({ cant, texto })) }; };
const MAX_COMBO = 2;                                             // fotos extra por cuadro (el combo: 3 fotos en total)
const nuevaFoto = (o = {}) => ({ id: uid(), img: null, imgV: 0, archivo: null, mtime: null, demo: null, alfa: false, quitarFondo: false, tol: 40, titulo: '', ...o });

/** Los 8 productos del folleto original (precios del local), con botellas de muestra en vez de fotos reales, y 2 inventados para completar 10. */
function productosDemo() {
  const A = (typeof ASSETS !== 'undefined' && ASSETS.productos) || {};
  // precios de oferta (los del folleto anterior); el descuento de Mercado Pago se calcula aparte
  const d = [
    ['Fernet Branca 750 ml', 'Botella 750 ml', '18540', 'fernet'],
    ['Vino Colón Frutos Rojos 750 ml', 'Rosado · botella 750 ml', '6930', 'rosado_frutos'],
    ['SKY Infusions Cosmic 750 ml', 'Vodka saborizada', '10710', 'vodka_azul'],
    ['Vino Canciller', 'Tinto o blanco', '2520', 'tinto_blanco'],
    ['Gancia Americano', 'Aperitivo', '7470', 'aperitivo_verde'],
    ['Viñas de Balbo Clásico', 'Vino tinto', '2970', 'tinto_clasico'],
    ['Smirnoff Raspberry', 'Vodka sabor frambuesa', '10530', 'vodka_frambuesa'],
    ['Vino Dilema Rosado', 'Botella 750 ml', '3420', 'rosado_negro'],
    ['Espumante Brut 750 ml', 'Para brindar con mamá', '6120', 'espumante'],
    ['Cerveza rubia lata 473 ml', 'Bien fría', '1710', 'cerveza'],
  ];
  const normal = ['20.600', '7.700', '11.900', '2.800', '8.300', '3.300', '11.700', '3.800', '6.800', '1.900'];   // precio normal del folleto anterior
  return d.map(([nombre, desc, final, demo], i) => nuevoProducto({ nombre, desc, regular: normal[i], pct: '10', final: precioATexto(ofertaDesde(normal[i], '10')), img: A[demo] || null, demo }));
}

const WA_CANAL = 'https://whatsapp.com/channel/0029VauDHnQHFxOtGnhaa53E';   // leído del QR del cartel del local

function estadoDemo() {
  const C = (typeof ASSETS !== 'undefined' && ASSETS.colecciones) || {};
  return {
    v: ESTADO_VERSION,
    formato: 'a4_10',
    tema: 'madre',
    titulo: 'Especial Día de la Madre',
    subtitulo: 'Regalale lo mejor',
    sello: { modo: 'auto', l1: '', l2: '', l3: '' },
    vigencia: { desde: '', hasta: '2026-10-18', agotar: true },
    promo: { tipo: 'mp', pct: '10', cuotas: '', texto: '', textoBarra: '', verBarra: true, etiqueta: '', logo: '', modo: 'incluido', verPrecio: true, barra: { tam: 1, letra: 'mont', alinear: 'centro', dy: 0 } },
    precio: { antes: 'antes', etiqueta: 'FINAL', ahorro: true, grande: true, insignia: 1.3, placa: 1, ahorroTam: 1, limpio: true, porUnidad: true, fraccion: '100g', colorPlaca: 'tema' },
    pagos: { ver: false, lista: ['efectivo', 'debito', 'credito', 'mp', 'transferencia'], textos: {} },
    mensaje: { kicker: '¡Aprovechá!', titulo: 'Descuento en todos los productos', grande: '', grande2: '', condicion: '', texto: 'Válido para todas tus compras en el local.' },
    destacado: { mensaje: 'OFERTA IMPERDIBLE', mensaje2: '' },
    legal: { banda: false, bandaTam: 1, letraChica: true, alcohol: 'auto', stock: '' },
    cabecera: { logo: 1.35, titulo: 0.85, pie: 0.75 },
    comida: comboComida('panchos'),                                  // folleto «Combo de comida» (lista + precio, foto de fondo)                // tamaños del logo, el título (cartel) y el pie
    cuadros: { sep: 1, margen: 1, foto: 1, estrella: 1, alinear: 'auto', dx: 0, dy: 0, nombre: 1, nombreDy: 0, filaLlena: 'abajo' },
    historia: { ver: true, cta: '' },
    urgencia: '',
    sellos: { cantidad: 10, premio: 'un producto de regalo', minimo: '', vence: '' },
    medir: { premio: '' },                                        // «Decí «CANAL» en la caja…» (Marketing → Textos)
    resultados: null,                                             // «¿Cómo te fue?» (Mis folletos)                                                 // sticker «¡Último día!» / «¡Quedan pocas!» / «Solo hoy»
    opciones: { pdf: true, destinos: ['a4', 'carteles', 'post', 'story'] },
    coleccion: {
      mensaje: 'Aquí tenemos todos los productos para tus recetas', kicker: 'Para reposteras y reposteros', ocasion: 'Especial Día de la Madre',
      pie: 'Imágenes ilustrativas. Consultá disponibilidad y precios en el local.', alcohol: false,
      fotos: [nuevaFoto({ img: C.reposteria_1 || null, demo: 'reposteria_1', alfa: true, titulo: 'Coberturas, decoración y esencias' }),
        nuevaFoto({ img: C.reposteria_2 || null, demo: 'reposteria_2', alfa: true, titulo: 'Lácteos, harinas y grasas' }), nuevaFoto()],
    },
    avisoEjemplo: true,
    archivoFolleto: '',                                           // su entrada en «Mis folletos» (cada folleto es una sola entrada que se actualiza)
    comercio: {
      nombre: 'Rivero Market',
      direccion: 'Barrio San José, Avenida Solís Pizarro 1430',
      facebook: 'Rivero Market',
      instagram: '@marketrivero',
      telefono: '',
      whatsapp: '',                                               // para pedidos: sale como QR «Pedí por WhatsApp» en el impreso
      horario: '',
      waCanal: WA_CANAL,
      qrUrl: '',
      consulta: 'Facebook: Rivero Market',
      razon: '', cuit: '',
      legales: 'Imágenes ilustrativas.',
    },
    productos: [...productosDemo(), ...Array.from({ length: MAX_SLOTS - 10 }, () => nuevoProducto())],
  };
}

/** Folleto en blanco: conserva formato, tema, promo, datos del local y legales; vacía productos, fotos y fechas. */
function estadoNuevo(S) {
  const T = THEMES[S.tema] || THEMES.naranja;
  return normalizarEstado({
    ...S,
    titulo: T.titulo || 'Ofertas de la semana',
    subtitulo: T.grupo !== 'marca' && T.subtitulo ? T.subtitulo : 'Los precios más bajos del barrio',
    vigencia: { desde: '', hasta: '', agotar: !!(S.vigencia && S.vigencia.agotar) },
    productos: Array.from({ length: MAX_SLOTS }, () => nuevoProducto()),
    coleccion: { ...S.coleccion, fotos: [nuevaFoto(), nuevaFoto(), nuevaFoto()] },
    avisoEjemplo: false,
    archivoFolleto: '',
    resultados: null,
  });
}

/** Las fotos de muestra no se guardan en el archivo del estado (se recuperan solas): así queda liviano. */
function estadoParaGuardar(S) {
  const sinDemo = o => (o.demo && !o.archivo ? { ...o, img: null } : o);
  return { ...S, productos: S.productos.map(sinDemo), coleccion: { ...S.coleccion, fotos: S.coleccion.fotos.map(sinDemo) } };
}

/** Los datos del local son de todos los folletos: al abrir uno guardado se quedan los que se cambiaron último,
 *  así un folleto viejo no vuelve a poner la dirección o el teléfono de antes. Si en esta computadora nunca se
 *  tocaron (y no hay fechas para comparar), valen los del folleto que se abre. */
const CAMPOS_LOCAL = ['nombre', 'direccion', 'horario', 'facebook', 'instagram', 'telefono', 'whatsapp', 'waCanal', 'canalNombre', 'qrUrl', 'mapa', 'razon', 'cuit', 'legales', 'consulta'];
function comercioAlAbrir(abierto, actual) {
  if (!abierto) return actual; if (!actual) return abierto;
  const ta = +abierto.ts || 0, tc = +actual.ts || 0;
  if (ta || tc) return ta > tc ? abierto : actual;
  const fabrica = estadoDemo().comercio;
  return CAMPOS_LOCAL.every(k => String(actual[k] || '') === String(fabrica[k] || '')) ? abierto : actual;
}

/** Completa un estado viejo o parcial con los campos nuevos. */
function normalizarEstado(S, op = {}) {
  const base = estadoDemo(), A = (typeof ASSETS !== 'undefined' && ASSETS) || {};
  const out = { ...base, ...S };
  const recuperar = (o, tabla) => { if (o.demo && !o.img && !o.archivo) o.img = (tabla || {})[o.demo] || null; return o; };
  out.sello = { ...base.sello, ...(S.sello || {}) };
  out.vigencia = { ...base.vigencia, ...(S.vigencia || {}) };
  out.promo = { ...base.promo, ...(S.promo || {}) };
  out.promo.barra = { ...base.promo.barra, ...((S.promo || {}).barra || {}) };
  out.destacado = { ...base.destacado, ...(S.destacado || {}) };
  out.legal = { ...base.legal, ...(S.legal || {}) };
  out.cuadros = { ...base.cuadros, ...(S.cuadros || {}) };
  out.cabecera = { ...base.cabecera, ...(S.cabecera || {}) };
  out.comida = { ...base.comida, ...(S.comida || {}) }; out.comida.items = (Array.isArray(out.comida.items) ? out.comida.items : []).slice(0, 12).map(x => ({ cant: String((x || {}).cant || ''), texto: String((x || {}).texto || '') }));
  if (!(S.v >= 9)) out.cabecera.logo = base.cabecera.logo;           // v4.7: logo más grande de fábrica
  if (!(S.v >= 8)) out.legal.banda = false;                         // v4.6: la banda legal viene apagada (Miki no la quiere; se puede prender en «Pie del folleto»)
  if (!(S.v >= 6) && out.promo.modo === 'extra') out.promo.modo = 'incluido';   // v2.1: el % ya está en el precio final; nunca se suma otro descuento sin querer
  if (!(S.v >= 5)) { out.legal.alcohol = 'no'; if (S.coleccion) S.coleccion.alcohol = false; }   // v2.0: la leyenda de alcohol viene apagada (se puede volver a activar en Legales)
  out.opciones = { ...base.opciones, ...(S.opciones || {}) };
  if (!(S.v >= 11) && Array.isArray(out.opciones.destinos) && !out.opciones.destinos.includes('carteles')) out.opciones.destinos = [...out.opciones.destinos, 'carteles'];   // v6.11: los cartelitos de góndola salen junto con el folleto (se pueden destildar en «Finalizar»)
  out.precio = { ...base.precio, ...(S.precio || {}) };
  out.historia = { ...base.historia, ...(S.historia || {}) };
  out.pagos = { ...base.pagos, ...(S.pagos || {}), textos: { ...((S.pagos || {}).textos || {}) } };
  out.mensaje = { ...base.mensaje, ...(S.mensaje || {}) };
  out.coleccion = { ...base.coleccion, ...(S.coleccion || {}) };
  out.coleccion.fotos = ((S.coleccion && S.coleccion.fotos) || base.coleccion.fotos).map(f => recuperar(nuevaFoto(f), A.colecciones));
  while (out.coleccion.fotos.length < 3) out.coleccion.fotos.push(nuevaFoto());
  out.comercio = { ...base.comercio, ...(S.comercio || {}) };
  if (!(S.v >= 7) && out.comercio.legales === LEGALES_VIEJO) out.comercio.legales = base.comercio.legales;   // v3.1: sin repetir «precios finales» en la letra chica
  if (/facebook\.com\/search/.test(out.comercio.qrUrl || '')) out.comercio.qrUrl = '';   // era un marcador de posición
  if (!(S.v >= 10)) {                                                // v6.6: el negocio ahora se llama Rivero Market (antes «Fiambrería Rivero»)
    const viejo = /fiambrer[ií]a\s+rivero/gi;
    ['facebook', 'consulta', 'canalNombre'].forEach(k => { if (viejo.test(out.comercio[k] || '')) out.comercio[k] = String(out.comercio[k]).replace(viejo, 'Rivero Market'); viejo.lastIndex = 0; });
    if (out.comercio.instagram === undefined || out.comercio.instagram === '') out.comercio.instagram = base.comercio.instagram;
    if (out.legal.alcohol === 'no' || out.legal.alcohol === false) out.legal.alcohol = 'auto';   // Miki pidió la leyenda de alcohol (Ley 24.788): vuelve a «automática»
  }
  if (!out.comercio.waCanal) out.comercio.waCanal = WA_CANAL;
  if (out.formato === 'cartel_1') out.formato = 'destacado_a4';
  if (out.formato === 'a4_10_tema') out.formato = 'a4_10';             // el "temático" ahora es el mismo de 10: cualquier fondo sirve en cualquier formato
  if (!LAYOUTS[out.formato]) out.formato = 'a4_10';
  if (!THEMES[out.tema]) out.tema = 'naranja';
  out.avisoEjemplo = S.avisoEjemplo !== false;
  const prods = (S.productos || []).map(p => { const q = recuperar(nuevoProducto(p), A.productos); q.fotosExtra = (Array.isArray(q.fotosExtra) ? q.fotosExtra : []).slice(0, MAX_COMBO).map(f => nuevaFoto(f)); return q; });
  out.productos = op.compactar === false ? prods : [...prods.filter(p => !productoVacio(p)), ...prods.filter(p => productoVacio(p))];   // los casilleros vacíos van al final
  while (out.productos.length < MAX_SLOTS) out.productos.push(nuevoProducto());
  out.v = ESTADO_VERSION;
  return out;
}

/** Carga de recursos de marca y fuentes (antes del primer dibujo). */
async function cargarRecursos() {
  const specs = ['900 20px "RM Barlow"', 'italic 900 20px "RM Barlow"', '800 20px "RM Barlow"', 'italic 800 20px "RM Barlow"', '700 20px "RM Barlow"', 'italic 700 20px "RM Barlow"', '600 20px "RM Barlow"',
    '500 20px "RM Mont"', '600 20px "RM Mont"', '700 20px "RM Mont"', '800 20px "RM Mont"', '900 20px "RM Mont"', '400 20px "RM Archivo"'];
  await Promise.all(specs.map(f => document.fonts.load(f, 'ÁÉÍÓÚÑ$%0123456789')));
  await document.fonts.ready;
  RES.logoH = await cargarImagen(ASSETS.logos.horizontal);
  RES.logoV = await cargarImagen(ASSETS.logos.vertical);
  RES.insignia = await cargarImagen(ASSETS.logos.insignia);
  try { await cargarRecursosCarteles(); } catch (e) { /* sin las imágenes de los carteles: el resto del folleto anda igual */ }
  RES.fondos = {};
  await Promise.all(Object.entries(ASSETS.fondos || {}).map(async ([k, u]) => { try { RES.fondos[k] = await cargarImagen(u); } catch (e) { /* sin foto: queda el color del tema */ } }));
}
