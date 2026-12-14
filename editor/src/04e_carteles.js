// ───────── carteles de góndola: 6 por hoja A4, en blanco y negro (como los que se imprimen en el local) ─────────
// La hoja vacía (recuadros, «¡OFERTA!», íconos y líneas de corte), los números y el «$» salen de los carteles impresos
// (assets/carteles); acá solo se escriben el nombre, la cantidad, el precio, la condición de pago y la fecha.
// Todas las medidas están en píxeles de la hoja a 300 ppp (2480 × 3508); el formato se dibuja a la mitad (1240 × 1754).
const CART = {
  ORIG: [[86, 86], [1256, 86], [86, 1208], [1256, 1208], [86, 2330], [1256, 2330]], CW: 1139, CH: 1091, CX: 570,
  TITULO_TOP: 266, TITULO_PASO: 103, TITULO_TAM: 85, TITULO_ANCHO: 1030, PILL_TAM: 44, PILL_ALTO: 75, PIE_TAM: 48.5,
  PRECIO_ABAJO: 866, PRECIO_MAX: 384, PRECIO_ANCHO: 1058,
  BILLETE: { x: 249, y: 935, w: 87, h: 52, gap: 24, cap: 942 },  // ícono del billete y su renglón («SOLO EN EFECTIVO»)
  CALEN: { x: 257, y: 1009, w: 52, h: 52, gap: 27, cap: 1018 },   // ícono del calendario y su renglón (la fecha)
};
const FA = s => `400 ${s}px "RM Archivo"`;

/** Carga las imágenes de los carteles (una sola vez). */
async function cargarRecursosCarteles() {
  const K = (typeof ASSETS !== 'undefined' && ASSETS.carteles) || null; if (!K || RES.cart) return;
  const im = {};
  await Promise.all(Object.entries(K.img).map(async ([k, u]) => { im[k] = await cargarImagen(u); }));
  RES.cart = im;
}

/** Texto con la parte de arriba de las mayúsculas en capTop. */
function cartTexto(ctx, txt, x, capTop, size, align = 'center') {
  ctx.font = FA(size); const cap = ctx.measureText('H').actualBoundingBoxAscent;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#000';
  ctx.fillText(txt, x, capTop + cap);
}
const cartAncho = (ctx, txt, size) => { ctx.font = FA(size); return ctx.measureText(txt).width; };

/** Nombre en 1, 2 o 3 renglones: entero si entra con la letra grande; si no, en 2 renglones lo más parejos posible;
 *  3 renglones solo para nombres muy largos, cuando en 2 la letra quedaría chica. */
function cartRenglones(ctx, nombre) {
  const pal = nombre.split(/\s+/).filter(Boolean), A = CART.TITULO_ANCHO, MAX = CART.TITULO_TAM;
  const ancho100 = l => cartAncho(ctx, l, 100) / 100;               // el ancho es proporcional al tamaño de la letra
  const opcion = lineas => { const w = Math.max(...lineas.map(ancho100)); return { lineas, w, tam: Math.min(MAX, Math.floor(A / w)) }; };
  const cortes = k => {                                            // todas las formas de cortar en k renglones; la de letra más grande
    let mejor = null;
    const prueba = (desde, quedan, acum) => {
      if (quedan === 1) { const o = opcion([...acum, pal.slice(desde).join(' ')]); if (!mejor || o.tam > mejor.tam || (o.tam === mejor.tam && o.w < mejor.w)) mejor = o; return; }   // a igual letra, los renglones más parejos
      for (let i = desde + 1; i <= pal.length - quedan + 1; i++) prueba(i, quedan - 1, [...acum, pal.slice(desde, i).join(' ')]);
    };
    if (pal.length >= k) prueba(0, k, []);
    return mejor;
  };
  const uno = opcion([pal.join(' ')]); if (uno.tam >= MAX) return uno;
  const dos = cortes(2) || uno, tres = cortes(3);
  const r = tres && dos.tam < 64 && tres.tam >= dos.tam + 8 ? tres : dos.tam >= uno.tam ? dos : uno;
  return { lineas: r.lineas, tam: Math.max(36, r.tam) };
}

/** Las piezas del precio (cantidad, «$» y números) para una altura de números `cap`: { w, piezas: [{img, x, y, w, h}] }. */
function cartPiezasPrecio(precio, n, cap) {
  const M = ASSETS.carteles.medidas, I = RES.cart, piezas = []; let x = 0;
  if (n) {
    const ins = M.insignias[n];
    if (ins) {                                                     // 2x y 3x: las de los carteles impresos
      const s = cap / ins.cap, w = ins.w * s, h = ins.h * s;
      piezas.push({ img: I['insignia_' + n], x, y: cap / 2 - h / 2, w, h }); x += w + 27;
    } else {                                                       // 4x, 10x…: el aro con los números del precio y la «x» adentro
      const A = M.aro, s = cap / A.cap, w = A.w * s, h = A.h * s, y0 = cap / 2 - h / 2;
      piezas.push({ img: I.aro, x, y: y0, w, h });
      const dentro = [...String(n)].map(ch => { const g = M.glifos[ch], k = A.digAlto / g.h; return { img: I[g.archivo.replace('.png', '')], w: g.w * k, h: A.digAlto }; });
      dentro.push({ img: I.g_x, w: A.x.w, h: A.x.h });
      const total = dentro.reduce((t, d) => t + d.w, 0) + 4 * (dentro.length - 1), k = Math.min(1, (Math.min(A.w, A.h) / 2) * 1.45 / total);
      const base = A.base - (A.base - A.h / 2) * (1 - k); let dx = A.w / 2 - total * k / 2;
      dentro.forEach(d => { piezas.push({ img: d.img, x: x + dx * s, y: y0 + (base - d.h * k) * s, w: d.w * k * s, h: d.h * k * s }); dx += d.w * k + 4 * k; });
      x += w + 27;
    }
  }
  const P = M.pesos, ph = P.alto * cap, pw = P.w * ph / P.h;
  piezas.push({ img: I.g_pesos, x, y: P.top * cap, w: pw, h: ph }); x += pw + 0.058 * cap;
  const ent = String(precio.int || '0'), gap = M.gap * cap;
  [...ent].forEach((ch, i) => {
    const g = M.glifos[ch]; if (!g) return;
    const s = cap / g.cap, w = g.w * s;
    piezas.push({ img: I[g.archivo.replace('.png', '')], x, y: g.top * cap, w, h: g.h * s }); x += w + (i < ent.length - 1 ? gap : 0);
  });
  if (precio.dec) { const t = ',' + precio.dec, tam = cap * 0.62; piezas.push({ txt: t, x: x + gap, y: 0, tam }); x += gap + cap * 0.62 * 0.62 * t.length; }
  return { w: x, piezas };
}

const fechaCorta = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : ''; };
function cartFecha(V) {
  const a = fechaCorta(V && V.desde), b = fechaCorta(V && V.hasta);
  return a && b ? `${a} AL ${b}` : b ? `HASTA ${b}` : a ? `DESDE ${a}` : '';
}

/** Un renglón del pie con su ícono (copiado de la hoja vacía), centrado en el cartel. Sin texto no queda nada;
 *  sin ícono (otra forma de pago que no es efectivo) va solo el texto. */
function cartPie(ctx, R, txt, conIcono = true) {
  ctx.fillStyle = '#FFF'; ctx.fillRect(R.x - 2, R.y - 2, R.w + 4, R.h + 4);
  if (!txt) return;
  let tam = CART.PIE_TAM; const iw = conIcono ? R.w + R.gap : 0;
  while (tam > 30 && cartAncho(ctx, txt, tam) + iw > CART.CW - 80) tam -= 1;
  const x0 = CART.CX - (iw + cartAncho(ctx, txt, tam)) / 2;
  if (conIcono) ctx.drawImage(RES.cart.hoja, CART.ORIG[0][0] + R.x, CART.ORIG[0][1] + R.y, R.w, R.h, x0, R.y, R.w, R.h);
  cartTexto(ctx, txt, x0 + iw, R.cap + (CART.PIE_TAM - tam) * 0.36, tam, 'left');
}

/** Dibuja un cartel en su lugar de la hoja (coordenadas de la hoja a 300 ppp). */
function cartelBN(ctx, ox, oy, p, S) {
  ctx.save(); ctx.translate(ox, oy);
  // pie: condición de pago (la del producto o la del folleto) y vigencia
  const tipo = p.pago || ((S.promo || {}).tipo !== 'ninguna' ? (S.promo || {}).tipo : '');
  const pago = PAGOS[tipo], leyenda = pago ? (tipo === 'texto' ? String((S.promo || {}).etiqueta || (S.promo || {}).texto || pago.leyenda) : pago.leyenda).toUpperCase() : '';
  cartPie(ctx, CART.BILLETE, leyenda, tipo === 'efectivo');
  cartPie(ctx, CART.CALEN, cartFecha(S.vigencia));
  // nombre
  const nombre = String(p.nombre || '').trim().toUpperCase() || 'PRODUCTO';
  const t = cartRenglones(ctx, nombre), paso = CART.TITULO_PASO * t.tam / CART.TITULO_TAM;
  t.lineas.forEach((l, i) => cartTexto(ctx, l, CART.CX, CART.TITULO_TOP + i * paso, t.tam));
  ctx.font = FA(t.tam); let abajo = CART.TITULO_TOP + (t.lineas.length - 1) * paso + ctx.measureText('H').actualBoundingBoxAscent;
  // recuadro chico: la unidad («X FARDO X 6») y la nota («A PARTIR DE LA 2° PIEZA $8.150»)
  const pill = [p.unidad, p.nota].map(v => String(v || '').trim().toUpperCase()).filter(Boolean).join(' · ');
  if (pill) {
    let tam = CART.PILL_TAM; while (tam > 26 && cartAncho(ctx, pill, tam) > CART.CW - 140) tam -= 1;
    const tw = cartAncho(ctx, pill, tam), h = CART.PILL_ALTO, w = tw + 64, top = abajo + 29;
    rrPath(ctx, CART.CX - w / 2, top, w, h, h / 2); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.font = FA(tam); cartTexto(ctx, pill, CART.CX, top + (h - ctx.measureText('H').actualBoundingBoxAscent) / 2, tam);
    abajo = top + h;
  }
  // precio: lo más grande que entre entre el nombre y la raya del pie, sin tocar los costados
  const precio = parsePrecio(p.final) || { int: '0', dec: '' }, n = cantDe(p);
  const arriba = abajo + 34;
  let cap = Math.min(CART.PRECIO_MAX, CART.PRECIO_ABAJO - arriba);
  let r = cartPiezasPrecio(precio, n, cap);
  for (let i = 0; i < 3 && r.w > CART.PRECIO_ANCHO; i++) { cap *= CART.PRECIO_ANCHO / r.w; r = cartPiezasPrecio(precio, n, cap); }
  const libre = CART.PRECIO_ABAJO - arriba - cap, ptop = arriba + Math.max(0, Math.min(libre, (830 - arriba - cap) / 2)), x0 = CART.CX - r.w / 2;
  r.piezas.forEach(q => { if (q.img) ctx.drawImage(q.img, x0 + q.x, ptop + q.y, q.w, q.h); else cartTexto(ctx, q.txt, x0 + q.x, ptop + q.y, q.tam, 'left'); });
  ctx.restore();
}

function layoutCartelesBN(ctx, S, T, env) {
  const W = 1240, H = 1754, Z = 0.5;
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  if (!RES.cart) { text(ctx, 'Cargando los carteles…', W / 2, H / 2, { font: FB(800, 40), fill: '#999', align: 'center' }); return; }
  ctx.save(); ctx.scale(Z, Z);
  ctx.drawImage(RES.cart.hoja, 0, 0, 2480, 3508);
  const vacios = [];
  for (let i = 0; i < 6; i++) {
    const p = prodAt(S, i), [ox, oy] = CART.ORIG[i];
    if (productoVacio(p)) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(ox - 3, oy - 3, CART.CW + 6, CART.CH + 6); vacios.push(i); continue; }
    cartelBN(ctx, ox, oy, p, S);
  }
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const [ox, oy] = CART.ORIG[i], r = { x: ox * Z, y: oy * Z, w: CART.CW * Z, h: CART.CH * Z };
    if (vacios.includes(i)) { if (env.preview) drawEmptyCard(ctx, r, T, env, 1); continue; }
    casillero(ctx, env, 'producto', i, r);
  }
}

Object.assign(LAYOUTS, {
  carteles_bn: { nombre: 'Carteles de góndola · 6 por hoja A4 (blanco y negro)', corto: 'Carteles · 6 por hoja', w: 1240, h: 1754, slots: 6, hero: false, pdf: 'A4', grupo: 'carteles', temas: TODOS_LOS_TEMAS, draw: (c, S, T, e) => layoutCartelesBN(c, S, T, e) },
});
