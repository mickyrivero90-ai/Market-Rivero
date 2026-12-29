// ───────────────────────── imágenes de productos y fotos ─────────────────────────
const IMG = { ready: new Map(), error: new Map() };          // clave → imagen lista para dibujar / clave → cuándo falló (se vuelve a probar)
const REINTENTO_MS = 60000;                                     // una foto que no cargó se vuelve a pedir al minuto (o al finalizar)

const enLaNube = () => typeof NUBE !== 'undefined' && NUBE.activo && !(typeof API !== 'undefined' && API.activo);
/** Dirección de una foto de la carpeta de productos: la del programa local o la de la nube (GitHub). */
const urlImagen = (ruta, v) => (enLaNube() ? NUBE.urlImagen(ruta, v) : '/api/imagen?ruta=' + encodeURIComponent(ruta) + (v ? '&v=' + encodeURIComponent(v) : ''));
const urlMiniatura = (ruta, v) => (enLaNube() ? NUBE.urlMiniatura(ruta, v) : '/api/miniatura?ruta=' + encodeURIComponent(ruta) + (v ? '&v=' + encodeURIComponent(v) : ''));
/** ¿Hay carpeta de productos? (programa local o nube) */
const servidorActivo = () => (typeof API !== 'undefined' && API.activo) || enLaNube();

/** De dónde sale la foto de un producto (o de una foto de colección): incrustada, o de la carpeta del programa. */
function srcDe(p) {
  if (!p) return null;
  if (p.img) return p.img;
  if (p.archivo && servidorActivo()) return urlImagen(p.archivo, p.mtime);
  return null;
}
function srcMini(p) {
  if (!p) return null;
  if (p.img) return p.img;
  if (p.archivo && servidorActivo()) return urlMiniatura(p.archivo, p.mtime);
  return null;
}
const claveImg = p => [p.id, p.imgV || 0, p.archivo || '', p.mtime || '', p.quitarFondo ? 1 : 0, p.tol || 40, p.img ? p.img.length : 0].join('|');
const getImg = p => (p && srcDe(p) ? IMG.ready.get(claveImg(p)) || null : null);
const faltaArchivo = p => !!(p && srcDe(p) && IMG.error.has(claveImg(p)));

/** Las fotos de otro sitio (las de la nube) se piden con permiso CORS: si no, el folleto no se podría exportar. */
const esDeOtroSitio = src => { try { return /^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin; } catch (e) { return false; } };
function cargarImagen(src) {
  return new Promise((res, rej) => { const im = new Image(); if (esDeOtroSitio(src)) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('No se pudo cargar la imagen')); im.src = src; });
}
function aCanvas(img, maxSide = 1000) {
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, sc = Math.min(1, maxSide / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * sc)); c.height = Math.max(1, Math.round(h0 * sc));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
function tieneAlfa(c) {
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 16) if (d[i] < 250) return true;
  return false;
}
function esquinasClaras(c) {
  const ctx = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, n = Math.max(2, Math.round(Math.min(w, h) * 0.02));
  let ok = 0;
  for (const [x, y] of [[0, 0], [w - n, 0], [0, h - n], [w - n, h - n]]) {
    const d = ctx.getImageData(x, y, n, n).data; let s = 0, m = d.length / 4;
    for (let i = 0; i < d.length; i += 4) s += Math.min(d[i], d[i + 1], d[i + 2]);
    if (s / m > 225) ok++;
  }
  return ok >= 3;
}

/** Distancia (en pasos, hasta `max`) de cada píxel a la zona marcada en `zona`; se avanza solo por donde `pasa(p)`. */
function expandirZona(zona, w, h, max, pasa) {
  let frente = [];
  for (let p = 0; p < w * h; p++) if (zona[p]) { const x = p % w; if ((x > 0 && !zona[p - 1]) || (x < w - 1 && !zona[p + 1]) || (p >= w && !zona[p - w]) || (p < w * (h - 1) && !zona[p + w])) frente.push(p); }
  for (let n = 0; n < max && frente.length; n++) {
    const sig = [], ver = q => { if (!zona[q] && pasa(q)) { zona[q] = 1; sig.push(q); } };
    for (const p of frente) { const x = p % w; if (x > 0) ver(p - 1); if (x < w - 1) ver(p + 1); if (p >= w) ver(p - w); if (p < w * (h - 1)) ver(p + w); }
    frente = sig;
  }
}
/** Quita el fondo liso (blanco o casi) SIN comerse el producto, aunque sea blanco, plateado o de vidrio transparente.
 *  tol = sensibilidad (0–120; 40 es la normal). Cómo lo cuida:
 *  1) mide cuánto varía de verdad el fondo en los bordes de la foto y solo saca lo que es igual a eso (no «casi blanco»);
 *  2) el fondo avanza con un «pincel» gordo: no se mete por una rendija del contorno (el filo de una lata, el vidrio);
 *  3) lo que quedó con producto arriba, abajo, a la izquierda y a la derecha es producto, y vuelve a su lugar;
 *  4) la sombra suave de abajo se saca (si no, queda como una mancha gris): el folleto dibuja la suya. */
function quitarFondo(src, tol = 40) {
  const w = src.width, h = src.height, N = w * h, out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true }); ctx.drawImage(src, 0, 0);
  if (w < 8 || h < 8) return out;
  const im = ctx.getImageData(0, 0, w, h), d = im.data;
  // fondo: el color más repetido del borde y cuánto varía ahí
  const borde = []; for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) borde.push(y * w, y * w + w - 1);
  const med = v => v.sort((a, b) => a - b)[v.length >> 1], corner = [0, w - 1, (h - 1) * w, N - 1];
  const esq = [0, 1, 2].map(c => corner.map(p => d[p * 4 + c]).sort((a, b) => a - b)[2]);
  const cerca = borde.filter(p => Math.max(...[0, 1, 2].map(c => Math.abs(d[p * 4 + c] - esq[c]))) <= 45);
  const bg = [0, 1, 2].map(c => med(cerca.map(p => d[p * 4 + c])));
  const D = new Uint8Array(N); for (let p = 0, i = 0; p < N; p++, i += 4) D[p] = Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]));
  const ruido = cerca.map(p => D[p]).sort((a, b) => a - b)[Math.floor(cerca.length * 0.95)] || 0;
  const k = tol / 40, T = tol <= 40 ? Math.max(2, (Math.min(ruido, 28) + 4) * k) : Math.min(ruido, 28) + 4 + (tol - 40) * 0.8;
  const lado = Math.max(w, h), R = Math.max(1, Math.round(lado * 0.004));
  // 1-2) avance con pincel: solo entra donde cabe un cuadrado de lado 2R+1 de puro fondo
  const W1 = w + 1, S = new Int32Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let f = 0; for (let x = 0; x < w; x++) { if (D[y * w + x] > T) f++; S[(y + 1) * W1 + x + 1] = S[y * W1 + x + 1] + f; } }
  const cabe = p => { const x = p % w, y = (p / w) | 0, x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(w, x + R + 1), y1 = Math.min(h, y + R + 1);
    return S[y1 * W1 + x1] - S[y0 * W1 + x1] - S[y1 * W1 + x0] + S[y0 * W1 + x0] === 0; };
  const fondo = new Uint8Array(N), pila = new Int32Array(N); let sp = 0;
  const push = p => { if (!fondo[p] && D[p] <= T && cabe(p)) { fondo[p] = 1; pila[sp++] = p; } };
  borde.forEach(push);
  while (sp) { const p = pila[--sp], x = p % w; if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < N - w) push(p + w); }
  expandirZona(fondo, w, h, R * 3, p => D[p] <= T);                       // llega hasta el contorno
  expandirZona(fondo, w, h, Math.max(R + 1, Math.min(8, Math.round(lado * 0.025))), p => D[p] <= Math.max(T, 20 * k));     // y saca el halo claro que deja el JPG
  // manchitas sueltas en el fondo (polvo, ruido): no son producto
  const vista = new Uint8Array(N), minimo = Math.max(12, N * 0.00025);
  for (let q = 0; q < N; q++) {
    if (fondo[q] || vista[q]) continue;
    let n = 0, m = 0; sp = 0; pila[sp++] = q; vista[q] = 1;
    while (n < sp) { const p = pila[n++], x = p % w; if (D[p] > m) m = D[p];
      for (const r of [x > 0 ? p - 1 : p, x < w - 1 ? p + 1 : p, p >= w ? p - w : p, p < N - w ? p + w : p]) if (!fondo[r] && !vista[r]) { vista[r] = 1; pila[sp++] = r; } }
    if (sp < minimo && m < 60) for (let j = 0; j < sp; j++) fondo[pila[j]] = 1;
  }
  // 3) rodeado de producto por los cuatro lados = producto (con la sensibilidad muy alta se respeta lo que pidió el usuario)
  if (tol < 75) {
    const F = p => !fondo[p], izq = new Int32Array(h).fill(w), der = new Int32Array(h).fill(-1), arr = new Int32Array(w).fill(h), aba = new Int32Array(w).fill(-1);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) if (F(p)) { if (x < izq[y]) izq[y] = x; if (x > der[y]) der[y] = x; if (y < arr[x]) arr[x] = y; if (y > aba[x]) aba[x] = y; }
    // un tramo corto sin contorno (el vidrio que se pierde contra el blanco) se completa con el de arriba y el de abajo
    const pasar = (v, L, f) => v.map((_, y) => { let m = v[y]; for (let j = Math.max(0, y - L); j <= Math.min(v.length - 1, y + L); j++) m = f(m, v[j]); return m; });
    const L = Math.max(1, Math.round(h * 0.035)), I = pasar(pasar(izq, L, Math.min), L, Math.max), E = pasar(pasar(der, L, Math.max), L, Math.min);
    const firme = (y, x, s) => { for (let j = 0; j < 5; j++) { const X = x + j * s; if (X >= 0 && X < w && D[y * w + X] > 90) return true; } return false; };
    for (let y = 0; y < h; y++) if (der[y] >= 0) { if (firme(y, izq[y], 1)) I[y] = izq[y]; if (firme(y, der[y], -1)) E[y] = der[y]; }   // ahí el contorno se ve bien (el cuello de un frasco): no se rellena
    // muescas finitas en la tapa o la base (un brillo blanco que toca el borde)
    const Lx = Math.max(1, Math.round(w * 0.012)), A = pasar(pasar(arr, Lx, Math.min), Lx, Math.max), B = pasar(pasar(aba, Lx, Math.max), Lx, Math.min), hondo = h * 0.035;
    for (let x = 0; x < w; x++) if (aba[x] >= 0) {
      if (arr[x] - A[x] <= hondo) for (let y = A[x]; y < arr[x]; y++) fondo[y * w + x] = 0;
      if (B[x] - aba[x] <= hondo) for (let y = aba[x] + 1; y <= B[x]; y++) fondo[y * w + x] = 0;
    }
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) if (fondo[p] && x >= I[y] && x <= E[y] && y > arr[x] && y < aba[x]) fondo[p] = 0;
  }
  // 4) sombra suave: gris parejo, apenas más oscuro que el fondo, en la parte de abajo y pegado al fondo
  let y0 = h, y1 = -1; for (let p = 0; p < N; p++) if (!fondo[p]) { const y = (p / w) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const sombra = fondo.slice(), desde = (y0 + (y1 - y0) * 0.82) * w;
  const gris = (p, tinte = 14) => { const i = p * 4, a = bg[0] - d[i], b = bg[1] - d[i + 1], c = bg[2] - d[i + 2]; return Math.min(a, b, c) >= -2 && Math.max(a, b, c) - Math.min(a, b, c) <= tinte; };
  const M = p => { const x = p % w; return x < 2 || x > w - 3 || p < 2 * w || p >= N - 2 * w ? D[p] : (D[p] * 2 + D[p - 1] + D[p + 1] + D[p - w] + D[p + w] + D[p - 2] + D[p + 2]) / 8; };   // sin el granito del JPG
  const suave = p => (p % w === 0 || Math.abs(M(p) - M(p - 1)) <= 3) && (p < w || Math.abs(M(p) - M(p - w)) <= 3);
  expandirZona(sombra, w, h, Math.round(lado * 0.2), p => p >= desde && D[p] <= 80 * k && gris(p) && suave(p));
  // una sombra es finita; si la mancha es alta es la parte blanca del producto (una caja, una bolsa) y no se toca
  const altoMax = Math.max(4, (y1 - y0) * 0.07), altas = []; let nS = 0, nA = 0;
  for (let x = 0; x < w; x++) { let n = 0; for (let p = N - w + x; p >= desde; p -= w) if (sombra[p] && !fondo[p]) n++; nS += n; if (n > altoMax) { nA += n; altas.push(x); } }
  if (nA > nS * 0.25) sombra.set(fondo);
  else for (const x of altas) for (let p = x; p < N; p += w) sombra[p] = fondo[p];
  // sombra tirada a un costado: gris que sobresale bastante del ancho del cuerpo del producto
  let bx0 = w, bx1 = -1; for (let y = Math.round(y0 + (y1 - y0) * 0.4); y < y0 + (y1 - y0) * 0.8; y++) for (let x = 0, p = y * w; x < w; x++, p++) if (!fondo[p]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; }
  if (bx1 > bx0) { const m = (bx1 - bx0) * 0.06; expandirZona(sombra, w, h, Math.round(lado * 0.4), p => { const x = p % w; return p >= desde && (x < bx0 - m || x > bx1 + m) && D[p] <= 120 && gris(p, 30); }); }
  // islitas grises que quedaron en medio de la sombra: también son sombra
  vista.fill(0);
  for (let q = 0; q < N; q++) {
    if (sombra[q] || vista[q]) continue;
    let n = 0, g = 0, toca = 0; sp = 0; pila[sp++] = q; vista[q] = 1;
    while (n < sp) { const p = pila[n++], x = p % w; if (D[p] <= 90 && gris(p)) g++;
      for (const t of [x > 0 ? p - 1 : p, x < w - 1 ? p + 1 : p, p >= w ? p - w : p, p < N - w ? p + w : p]) { if (sombra[t]) { if (!fondo[t]) toca++; } else if (!vista[t]) { vista[t] = 1; pila[sp++] = t; } } }
    if (toca && sp < N * 0.012 && g > sp * 0.6 && pila[0] >= desde) for (let j = 0; j < sp; j++) sombra[pila[j]] = 1;
  }
  // borde suave: el píxel mezclado con el fondo toma el color de adentro y queda a medias transparente
  const orig = d.slice(), pasos = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    const i = p * 4;
    if (sombra[p]) { d[i + 3] = 0; continue; }          // el fondo y la sombra
    if (x < 3 || y < 3 || x > w - 4 || y > h - 4) continue;
    let gx = 0, gy = 0, n = 0;
    for (const s of pasos) if (sombra[p + s]) { n++; const X = ((p + s) % w) - x, Y = ((p + s - x - X) / w) - y; gx -= X; gy -= Y; }
    if (!n) continue;
    const L = Math.hypot(gx, gy) || 1, q = p + Math.round(gx / L * 3) + Math.round(gy / L * 3) * w;     // 3 píxeles hacia adentro
    if (q < 0 || q >= N || sombra[q]) { d[i + 3] = n > 5 ? 110 : 200; continue; }
    if (D[q] < 45) { d[i + 3] = n >= 5 ? 130 : 220; continue; }          // producto claro: borde firme, apenas suavizado
    const a = clamp(D[p] / D[q], 0.12, 1);
    if (a < 0.97) { d[i + 3] = Math.round(a * 255); for (let c = 0; c < 3; c++) d[i + c] = clamp(bg[c] + (orig[i + c] - bg[c]) / Math.max(a, 0.3), 0, 255); }
  }
  ctx.putImageData(im, 0, 0);
  return out;
}

/** Saca los bordes vacíos de la foto de un producto (transparentes, o del fondo claro y liso) para que el producto
 *  se vea lo más grande posible en su cuadro. Si no hay bordes que sacar, devuelve la misma foto. */
function recortarBordes(c) {
  const w = c.width, h = c.height; if (w < 16 || h < 16) return c;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const esq = [0, w - 1, (h - 1) * w, h * w - 1].map(q => q * 4), transparente = esq.some(i => d[i + 3] < 250);
  let vacio;
  if (transparente) vacio = i => d[i + 3] < 24;
  else {
    const bg = [0, 1, 2].map(n => d[esq[0] + n]), dist = i => Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]));
    if (Math.min(...bg) < 200 || esq.some(i => dist(i) > 22)) return c;          // solo fondos claros y parejos en las 4 esquinas
    vacio = i => dist(i) <= 22;
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4; x < w; x++, i += 4) if (!vacio(i)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return c;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.015);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  if (cw >= w * 0.97 && ch >= h * 0.97) return c;
  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
  return out;
}

/** Lee un archivo (elegido, pegado o soltado) y devuelve {url, alfa, claro}. Para la página suelta, donde no hay carpeta. */
async function leerArchivoImagen(file) {
  const src = URL.createObjectURL(file);
  try {
    const img = await cargarImagen(src), c = aCanvas(img, 1000), alfa = tieneAlfa(c), claro = !alfa && esquinasClaras(c);
    const webp = c.toDataURL('image/webp', 0.9).startsWith('data:image/webp');
    const url = alfa ? (webp ? c.toDataURL('image/webp', 0.92) : c.toDataURL('image/png')) : c.toDataURL('image/jpeg', 0.92);
    return { url, alfa, claro };
  } finally { URL.revokeObjectURL(src); }
}

/** Mira una foto de la carpeta: ¿ya viene sin fondo?, ¿tiene fondo blanco liso (se quita sola)?, ¿tiene un fondo complicado? */
async function analizarFoto(src) {
  const im = await cargarImagen(src), c = aCanvas(im, 600), alfa = tieneAlfa(c);
  return { alfa, claro: !alfa && esquinasClaras(c), w: im.naturalWidth || im.width, h: im.naturalHeight || im.height };
}

/** Prepara (decodifica, reduce y, si hace falta, recorta el fondo) las imágenes que usa el estado. */
async function prepararImagenes(S, op = {}) {
  const vivos = new Set(), tareas = [];
  const items = [...(S.productos || []).flatMap(p => [[p, 1400, true], ...(p.fotosExtra || []).map(f => [f, 1400, true])]), ...((((S.coleccion || {}).fotos) || []).map(p => [p, 2000, false]))];
  for (const [p, maxLado, esProducto] of items) {
    const src = srcDe(p);
    if (!src) continue;
    const k = claveImg(p); vivos.add(k);
    if (IMG.ready.has(k) || (IMG.error.has(k) && !op.reintentar && Date.now() - IMG.error.get(k) < REINTENTO_MS)) continue;
    tareas.push(cargarImagen(src).then(im => { const c = aCanvas(im, maxLado), f = p.quitarFondo ? quitarFondo(c, p.tol || 40) : c; IMG.ready.set(k, esProducto ? recortarBordes(f) : f); IMG.error.delete(k); }).catch(() => { IMG.error.set(k, Date.now()); }));
  }
  await Promise.all(tareas);
  for (const k of [...IMG.ready.keys()]) if (!vivos.has(k)) IMG.ready.delete(k);
  for (const k of [...IMG.error.keys()]) if (!vivos.has(k)) IMG.error.delete(k);
  const lg = (S.promo && S.promo.logo) || '';                      // logo propio de la promo (p. ej. el oficial de Mercado Pago)
  if (!lg) { RES.promoLogo = null; RES._promoSrc = ''; }
  else if (RES._promoSrc !== lg) { try { RES.promoLogo = await cargarImagen(lg); RES._promoSrc = lg; } catch (e) { RES.promoLogo = null; } }
}
