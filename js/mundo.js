// La casa: ambientes, paredes, pisos, jardín, luz del día y cámara.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CUARTOS = {
  living: { n: 'Living', x0: -6, z0: 0, x1: 0, z1: 6 },
  cocina: { n: 'Cocina', x0: 0, z0: 0, x1: 6, z1: 6 },
  dormi: { n: 'Dormitorio', x0: -6, z0: -6, x1: 0, z1: 0 },
  banio: { n: 'Baño', x0: 0, z0: -6, x1: 6, z1: 0 },
  jardin: { n: 'Jardín', x0: -6, z0: 6, x1: 6, z1: 13, aire: 1 },
  // ampliaciones: se abren cuando la casa las compra. El piso de arriba vive aparte (z cerca de -40)
  patio: { n: 'Pileta', x0: 6, z0: 6, x1: 12.5, z1: 13, aire: 1, amp: 'pileta' },
  estudio: { n: 'Estudio', x0: -6, z0: -46, x1: 0, z1: -40, alto: 1, amp: 'piso' }, suite: { n: 'Cuarto de arriba', x0: 0, z0: -46, x1: 6, z1: -40, alto: 1, amp: 'piso' },
  balcon: { n: 'Balcón', x0: -6, z0: -40, x1: 6, z1: -36.5, aire: 1, alto: 1, amp: 'piso' },
};
export const amp = { piso: false, pileta: false };
export const abiertos = () => Object.keys(CUARTOS).filter(k => !CUARTOS[k].amp || amp[CUARTOS[k].amp]);
export const esAlto = z => z < -20;
export const cuartoEn = (x, z) => abiertos().find(k => { const c = CUARTOS[k]; return x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1; });
export const cuartoCerca = (x, z) => { let m, d = 1e9; for (const k of abiertos()) { const c = CUARTOS[k], q = Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)); if (q < d) { d = q; m = k; } } return m; };
// Muros: eje perpendicular, dónde está, desde/hasta y sus puertas
export const MUROS = [
  { e: 'x', en: -6, a: -6, b: 6, p: [] }, { e: 'x', en: 6, a: -6, b: 6, p: [] }, { e: 'z', en: -6, a: -6, b: 6, p: [] },
  { e: 'x', en: 0, a: -6, b: 6, p: [[2, 3.5], [-4, -2.5]] },
  { e: 'z', en: 0, a: -6, b: 6, p: [[-4, -2.5]] },
  { e: 'z', en: 6, a: -6, b: 6, p: [[-3.5, -2], [2, 3.5]] },
  { e: 'x', en: -6, a: -46, b: -40, p: [] }, { e: 'x', en: 6, a: -46, b: -40, p: [] }, { e: 'z', en: -46, a: -6, b: 6, p: [] }, { e: 'x', en: 0, a: -46, b: -40, p: [[-42.5, -41]] }, { e: 'z', en: -40, a: -6, b: 6, p: [[-3.5, -2], [2, 3.5]] },
];
const ALTO = 2.7, PUERTA = 2.1;

export const E = new T.Scene(), casa = new T.Group(), afuera = new T.Group();
E.add(casa, afuera);
export const cam = new T.PerspectiveCamera(28, 1, .5, 160);
export let ren;

/* ---------- geometrías con color, unidas en una sola malla ---------- */
const col = new T.Color();
/** p: lista de piezas {g, c}. Devuelve una geometría única con color por vértice. */
export function unir(p) {
  const gs = p.map(({ g, c }) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
    const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  });
  return mergeGeometries(gs);
}
export const matColor = new T.MeshLambertMaterial({ vertexColors: true });
/* estaciones: nieve sobre lo que mira al cielo, hojas naranjas en otoño, piso mojado con lluvia */
export const clima = { nieve: { value: 0 }, otono: { value: 0 }, lluvia: { value: 0 }, t: { value: 0 }, nublado: 0, adentro: false };
const estacional = (m, pasto = 1) => { m.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uNieve: clima.nieve, uOtono: clima.otono, uLluvia: clima.lluvia });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNo; varying vec3 vPo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNo = normalize(mat3(modelMatrix) * normal); vPo = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vNo; varying vec3 vPo; uniform float uNieve, uOtono, uLluvia;
    float hs(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); } float rd(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float verde = step(diffuseColor.r * 1.05, diffuseColor.g) * step(diffuseColor.b * 1.05, diffuseColor.g), bajo = step(vPo.y, .06), q = rd(vPo * 1.7);
      vec3 hoja = mix(vec3(.72, .13, .02), vec3(.95, .5, .06), q); diffuseColor.rgb = mix(diffuseColor.rgb, mix(hoja, vec3(.62, .5, .12), bajo), verde * uOtono * mix(.92, .5, bajo));
      diffuseColor.rgb *= 1. - uLluvia * .22 * smoothstep(.2, .8, vNo.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, 1.), uNieve * smoothstep(.15, .6, vNo.y + (q - .5) * .5)); }`); }; m.customProgramCacheKey = () => 'estacional'; return m; };
export const matAfuera = estacional(new T.MeshLambertMaterial({ vertexColors: true }));
export const pastoMat = estacional(new T.MeshLambertMaterial({ color: '#86c964' }));
/** Agua con reflejos que se mueven. */
export function matAgua(c = '#56c4e6', op = .88) { const m = new T.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op }); m.onBeforeCompile = s => { s.uniforms.uT = clima.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPo; uniform float uT; float ca(vec2 p) { float v = 0.; for (int i = 0; i < 3; i++) { float f = float(i); p = mat2(.8, .6, -.6, .8) * p + vec2(uT * .13, f * 2.1); v += abs(sin(p.x + sin(p.y * 1.3 + uT * .7 + f)) * cos(p.y + cos(p.x * 1.1 - uT * .5))); } return pow(1. - v / 3., 7.); }`).replace('#include <color_fragment>', '#include <color_fragment>\n float cb = ca(vPo.xz * 2.6); diffuseColor.rgb += cb * .55; diffuseColor.a = min(1., diffuseColor.a + cb * .3);'); }; m.customProgramCacheKey = () => 'agua'; return m; }
const poner = (g, x, y, z, o = {}) => {
  if (o.s) g.scale(...o.s); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
  return g.translate(x, y, z);
};
// caja, cilindro y cono se apoyan en y; esfera y aro van centrados
export const Ca = (w, h, d, c, x = 0, y = 0, z = 0, o = {}) => ({ c, luz: o.luz, g: poner(new RoundedBoxGeometry(w, h, d, 2, Math.min(o.r ?? .04, w / 2.01, h / 2.01, d / 2.01)), x, y + h / 2, z, o) });
export const Ci = (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => ({ c, luz: o.luz, g: poner(new T.CylinderGeometry(a, b, h, o.n || 20), x, y + h / 2, z, o) });
export const Es = (r, c, x = 0, y = 0, z = 0, o = {}) => ({ c, luz: o.luz, g: poner(new T.SphereGeometry(r, 18, 12), x, y, z, o) });
export const Ar = (r, t, c, x = 0, y = 0, z = 0, o = {}) => ({ c, luz: o.luz, g: poner(new T.TorusGeometry(r, t, 8, 24, o.arco || Math.PI * 2), x, y, z, o) });
export const Cp = (r, l, c, x = 0, y = 0, z = 0, o = {}) => ({ c, luz: o.luz, g: poner(new T.CapsuleGeometry(r, l, 5, 12), x, y, z, o) });
export const malla = (p, sombra = true) => { const m = new T.Mesh(unir(p), matColor); m.castShadow = m.receiveShadow = sombra; return m; };
export const tono = (c, k) => '#' + new T.Color(c).lerp(new T.Color(k > 0 ? '#fff' : '#1a1020'), Math.abs(k)).getHexString();

/* ---------- texturas dibujadas: pisos y paredes ---------- */
const lienzo = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; };
let semilla = 7; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const tablas = (a, b, n = 6) => (g, L) => {
  const h = L / n; for (let i = 0; i < n; i++) {
    const o = (i % 3) * L / 3; for (let j = 0; j < 2; j++) {
      const x = (o + j * L / 2) % L, c = tono(a, (az() - .5) * .16);
      for (const xx of [x, x - L]) { g.fillStyle = c; g.fillRect(xx, i * h, L / 2, h); g.fillStyle = b; g.fillRect(xx, i * h, 3, h); }
    }
    g.fillStyle = b; g.fillRect(0, i * h, L, 3);
    g.globalAlpha = .1; g.fillStyle = b; for (let k = 0; k < 5; k++) g.fillRect(az() * L, i * h + az() * h, 40 + az() * 60, 2); g.globalAlpha = 1;
  }
};
const cuadros = (a, b, j, n = 2) => (g, L) => { const h = L / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * h, y * h, h, h); if (j) { g.strokeStyle = j; g.lineWidth = 4; g.strokeRect(x * h, y * h, h, h); } } };
const liso = c => (g, L) => { g.fillStyle = c; g.fillRect(0, 0, L, L); };
const pelusa = (c, k = .12) => (g, L) => { liso(c)(g, L); for (let i = 0; i < 2600; i++) { g.fillStyle = tono(c, (az() - .5) * 2 * k); g.fillRect(az() * L, az() * L, 4, 4); } };
const sembrar = (fondo, n, f) => (g, L) => { liso(fondo)(g, L); const h = L / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.save(); g.translate((x + (y % 2 ? .75 : .25)) * h, (y + .5) * h); f(g, h, x + y); g.restore(); } };
const corazon = (g, r) => { g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.6, -r * .1, -r * .8, -r * 1.2, 0, -r * .4); g.bezierCurveTo(r * .8, -r * 1.2, r * 1.6, -r * .1, 0, r); g.fill(); };
const flor = (g, r, c, m) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.257) * r * .6, Math.sin(i * 1.257) * r * .6, r * .48, 0, 7); g.fill(); } g.fillStyle = m; g.beginPath(); g.arc(0, 0, r * .35, 0, 7); g.fill(); };
export const PISOS = {
  roble: { n: 'Roble', f: tablas('#d9a066', '#a9713f') }, nogal: { n: 'Nogal', f: tablas('#8f5b3a', '#5e3822') },
  claro: { n: 'Madera clara', f: tablas('#ecd2a8', '#c9a673') }, gris: { n: 'Madera gris', f: tablas('#b9b4ac', '#8b857d') },
  espiga: { n: 'Espigado', f: (g, L) => { liso('#b57a48')(g, L); const u = L / 4; for (let y = -2; y < 6; y++) for (let x = -1; x < 5; x++) { g.fillStyle = tono((x + y) % 2 ? '#c98d56' : '#b87b47', ((x * 3 + y * 5 + 20) % 4 - 1.5) * .05); g.strokeStyle = '#8d5a31'; g.lineWidth = 2; g.save(); g.beginPath(); const X = x * u, Y = y * u; x % 2 ? (g.moveTo(X, Y), g.lineTo(X + u, Y + u), g.lineTo(X + u, Y + u * 2), g.lineTo(X, Y + u)) : (g.moveTo(X, Y + u), g.lineTo(X + u, Y), g.lineTo(X + u, Y + u), g.lineTo(X, Y + u * 2)); g.closePath(); g.fill(); g.stroke(); g.restore(); } } },
  ajedrez: { n: 'Damero', f: cuadros('#2e3440', '#f4f1ea') }, menta: { n: 'Damero menta', f: cuadros('#9ed8c3', '#fbfaf3') },
  blanco: { n: 'Cerámica blanca', f: cuadros('#f6f7f5', '#eef1f0', '#cfd8d6', 4) }, celeste: { n: 'Cerámica celeste', f: cuadros('#a9d6e8', '#9accdf', '#e9f5f9', 4) },
  terracota: { n: 'Terracota', f: cuadros('#cf7a55', '#c46c48', '#e8b99d', 4) },
  calcareo: { n: 'Calcáreo', f: sembrar('#f4ead8', 2, (g, h) => { g.translate(0, 0); g.fillStyle = '#2f6f7e'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(h * .2, 0, h * .2, h * .09, 0, 0, 7); g.fill(); } g.fillStyle = '#e4a23c'; g.beginPath(); g.arc(0, 0, h * .09, 0, 7); g.fill(); g.strokeStyle = '#c65a46'; g.lineWidth = 5; g.strokeRect(-h / 2, -h / 2, h, h); }) },
  marmol: { n: 'Mármol', f: (g, L) => { cuadros('#f2f2f4', '#ebecef', '#d5d7dd', 2)(g, L); g.strokeStyle = '#c3c7d2'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); let x = az() * L, y = az() * L; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += 20 + az() * 20, y += (az() - .3) * 40); g.stroke(); } } },
  cemento: { n: 'Cemento alisado', f: pelusa('#a8adb0', .05) },
  crema: { n: 'Alfombra crema', f: pelusa('#eadfca') }, rosa: { n: 'Alfombra rosa', f: pelusa('#eeb0bd') }, azul: { n: 'Alfombra azul', f: pelusa('#5b7fae') },
};
export const PASTOS = {
  cesped: { n: 'Césped', f: pelusa('#7cc25b', .1) }, prado: { n: 'Pradera con flores', f: (g, L) => { pelusa('#86c95f', .1)(g, L); for (let i = 0; i < 16; i++) { g.save(); g.translate(20 + az() * (L - 40), 20 + az() * (L - 40)); flor(g, 9, ['#fff', '#ffd1dc', '#fff3a8'][i % 3], '#f2b233'); g.restore(); } } },
  deck: { n: 'Deck de madera', f: tablas('#c08a57', '#6f4526', 8) }, laja: { n: 'Lajas', f: cuadros('#c9c4b8', '#bdb7aa', '#7cb05b', 2) },
  arena: { n: 'Arena', f: pelusa('#ecd9a4', .07) }, nieve: { n: 'Nieve', f: pelusa('#f4f8fc', .05) },
};
export const PAREDES = {
  blanco: { n: 'Blanco', f: liso('#f7f4ec') }, manteca: { n: 'Manteca', f: liso('#fbe6a9') }, durazno: { n: 'Durazno', f: liso('#f8c4a4') },
  rosa: { n: 'Rosa', f: liso('#f3b9c6') }, salvia: { n: 'Salvia', f: liso('#b4ccae') }, petroleo: { n: 'Petróleo', f: liso('#2f6d78') },
  cielo: { n: 'Celeste', f: liso('#a9d5e8') }, lavanda: { n: 'Lavanda', f: liso('#c9bfe6') }, terracota: { n: 'Terracota', f: liso('#cf7f5f') }, noche: { n: 'Azul noche', f: liso('#34456e') },
  rayas: { n: 'Rayas', f: (g, L) => { liso('#fdf4ea')(g, L); g.fillStyle = '#f1a9a0'; for (let i = 0; i < 4; i++) g.fillRect(i * L / 4, 0, L / 8, L); } },
  marinera: { n: 'Marinera', f: (g, L) => { liso('#f6f8f8')(g, L); g.fillStyle = '#5c93b8'; for (let i = 0; i < 4; i++) g.fillRect(0, i * L / 4, L, L / 10); } },
  lunares: { n: 'Lunares', f: sembrar('#bfe3d6', 4, (g, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, h * .16, 0, 7); g.fill(); }) },
  corazones: { n: 'Corazones', f: sembrar('#fde3e6', 3, (g, h, i) => { g.fillStyle = i % 2 ? '#ec7d8d' : '#f5a9b4'; corazon(g, h * .16); }) },
  flores: { n: 'Flores', f: sembrar('#fdf3df', 3, (g, h, i) => { g.fillStyle = '#86b07c'; g.beginPath(); g.ellipse(h * .2, h * .2, h * .12, h * .05, .8, 0, 7); g.fill(); flor(g, h * .22, ['#f08a7b', '#f3b84f', '#7fa9d6'][i % 3], '#fff8e2'); }) },
  hojas: { n: 'Hojas', f: sembrar('#e9f0df', 3, (g, h, i) => { g.rotate(i * 1.1); g.fillStyle = i % 2 ? '#6fa573' : '#4d8a66'; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(s * h * .1, (k - 1) * h * .15, h * .13, h * .055, s * .6, 0, 7); g.fill(); } }) },
  nubes: { n: 'Nubes', f: sembrar('#9fd0ea', 2, (g, h) => { g.fillStyle = '#fff'; for (const [x, y, r] of [[-.16, 0, .11], [0, -.07, .15], [.16, 0, .12], [0, .03, .13]]) { g.beginPath(); g.arc(x * h, y * h, r * h, 0, 7); g.fill(); } }) },
  estrellas: { n: 'Estrellas', f: sembrar('#2c3a66', 4, (g, h, i) => { g.fillStyle = i % 3 ? '#f8e6a0' : '#fff'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? .06 : .14) * h, a = k * .628; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill(); }) },
  ladrillo: { n: 'Ladrillo', f: (g, L) => { liso('#e3cbb8')(g, L); const h = L / 8, w = L / 4; for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = tono('#c2694d', (az() - .5) * .2); g.fillRect(x * w + (y % 2 ? w / 2 : 0) + 3, y * h + 3, w - 6, h - 6); } } },
  azulejo: { n: 'Azulejos', f: (g, L) => { liso('#dfe9e8')(g, L); const h = L / 8, w = L / 4; for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = tono('#ffffff', -(az() * .04)); g.fillRect(x * w + (y % 2 ? w / 2 : 0) + 2, y * h + 2, w - 4, h - 4); } } },
  tablones: { n: 'Madera', f: (g, L) => { const w = L / 6; for (let i = 0; i < 6; i++) { g.fillStyle = tono('#d6a774', (az() - .5) * .14); g.fillRect(i * w, 0, w, L); g.fillStyle = '#a87643'; g.fillRect(i * w, 0, 3, L); } } },
  cuadrille: { n: 'Cuadrillé', f: (g, L) => { liso('#fbfbf4')(g, L); g.fillStyle = '#8bbf8f88'; for (let i = 0; i < 4; i++) { g.fillRect(i * L / 4, 0, L / 8, L); g.fillRect(0, i * L / 4, L, L / 8); } } },
};
const texCache = {};
function textura(tipo, dic, id) {
  const d = dic[id] || Object.values(dic)[0], k = tipo + id;
  if (!texCache[k]) {
    const t = new T.CanvasTexture(d.lienzo ??= lienzo(512, d.f)); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4; texCache[k] = tipo === 'j' ? estacional(new T.MeshLambertMaterial({ map: t })) : new T.MeshLambertMaterial({ map: t });
  }
  return texCache[k];
}
export const muestra = (dic, id) => (dic[id].lienzo ??= lienzo(512, dic[id].f));

/* ---------- construcción ---------- */
const suelos = {}, muros = []; // muros: {cuarto, lado, grupo, caras, nx, nz}
const plano = (w, h, m) => { // plano con UV en metros
  const g = new T.PlaneGeometry(w, h), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / m, p.getY(i) / m); return g;
};
export const LADOS = { n: [0, 1, 0], s: [0, -1, Math.PI], o: [1, 0, Math.PI / 2], e: [-1, 0, -Math.PI / 2] }; // normal hacia adentro + giro
function construir() {
  for (const k in CUARTOS) {
    const c = CUARTOS[k], w = c.x1 - c.x0, d = c.z1 - c.z0, m = new T.Mesh(plano(w, d, 2));
    m.rotation.x = -Math.PI / 2; m.position.set((c.x0 + c.x1) / 2, c.aire && !c.alto ? .012 : .02, (c.z0 + c.z1) / 2);
    m.receiveShadow = true; m.userData.suelo = k; suelos[k] = m; casa.add(m);
    if (c.aire) continue;
    for (const lado in LADOS) {
      const [nx, nz, giro] = LADOS[lado], eje = nx ? 'x' : 'z', en = lado === 'n' ? c.z0 : lado === 's' ? c.z1 : lado === 'o' ? c.x0 : c.x1;
      const a = nx ? c.z0 : c.x0, b = nx ? c.z1 : c.x1, g = new T.Group(), mu = MUROS.find(q => q.e === eje && q.en === en), caras = [], solidos = [], altos = [], dintel = new T.Group(); g.add(dintel);
      const tramo = (u0, u1, y0, y1) => { const arriba = y0 > 0;
        const l = u1 - u0, h = y1 - y0, u = (u0 + u1) / 2, esp = .08;
        (arriba ? altos : solidos).push(Ca(nx ? esp : l, h, nx ? l : esp, '#fbf8f1', nx ? en + nx * esp / 2 : u, y0, nx ? u : en + nz * esp / 2, { r: .001 }));
        const pg = plano(l, h, 2), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + u / 2, uv.getY(i) + (y0 + y1) / 4);
        const cara = new T.Mesh(pg); cara.rotation.y = giro; cara.position.set(nx ? en + nx * .083 : u, (y0 + y1) / 2, nx ? u : en + nz * .083);
        cara.receiveShadow = true; cara.userData.muro = { cuarto: k, lado }; caras.push(cara); (arriba ? dintel : g).add(cara);
        if (!y0) solidos.push(Ca(nx ? .03 : l, .14, nx ? l : .03, '#ffffff', nx ? en + nx * .095 : u, 0, nx ? u : en + nz * .095, { r: .004 }));
      };
      let u = a;
      for (const [p, q] of mu.p.filter(([p]) => p >= a && p < b).sort((x, y) => x[0] - y[0])) {
        tramo(u, p, 0, ALTO); tramo(p, q, PUERTA, ALTO); u = q;
        for (const t of [p, q]) altos.push(Ca(nx ? .12 : .1, PUERTA + .05, nx ? .1 : .12, '#ffffff', nx ? en + nx * .06 : t, 0, nx ? t : en + nz * .06, { r: .015 }));
        altos.push(Ca(nx ? .12 : q - p + .1, .1, nx ? q - p + .1 : .12, '#ffffff', nx ? en + nx * .06 : (p + q) / 2, PUERTA, nx ? (p + q) / 2 : en + nz * .06, { r: .015 }));
      }
      tramo(u, b, 0, ALTO); g.add(malla(solidos)); if (altos.length) dintel.add(malla(altos)); casa.add(g);
      const op = { n: 'z1', s: 'z0', o: 'x1', e: 'x0' }[lado], fuera = !Object.values(CUARTOS).some(q => q !== c && !q.aire && !q.alto === !c.alto && q[op] === en && (nx ? q.z0 < c.z1 && q.z1 > c.z0 : q.x0 < c.x1 && q.x1 > c.x0));
      muros.push({ cuarto: k, lado, g, dintel, caras, nx, nz, fuera, y: 0 });
    }
  }
  paisaje();
}
export const muroDe = (cuarto, lado) => muros.find(m => m.cuarto === cuarto && m.lado === lado);
export const esPasto = k => !!CUARTOS[k].aire && !CUARTOS[k].alto;
export function decorarCuarto(k, d = {}) {
  suelos[k].material = textura(esPasto(k) ? 'j' : 'p', esPasto(k) ? PASTOS : PISOS, d.piso || (k === 'patio' ? 'laja' : k === 'balcon' ? 'nogal' : undefined));
  muros.forEach(m => m.cuarto === k && m.caras.forEach(c => c.material = textura('w', PAREDES, d.pared)));
}
let nubes = [], hojasMov = []; const sinPatio = [], conPatio = [], pisoAlto = new T.Group();
export function ampliar(a) { Object.assign(amp, a); sinPatio.forEach(m => m.visible = !amp.pileta); conPatio.forEach(m => m.visible = amp.pileta); verPiso(v.alto); }
/** Muestra la planta baja o el piso de arriba. */
export function verPiso(alto) { v.alto = !!alto; for (const k in suelos) { const c = CUARTOS[k]; suelos[k].visible = !c.alto === !v.alto && (!c.amp || amp[c.amp]); } for (const m of muros) m.g.visible = !CUARTOS[m.cuarto].alto === !v.alto; conPatio.forEach(m => m.visible = amp.pileta && !v.alto); pisoAlto.visible = v.alto; afuera.position.set(0, v.alto ? -2.92 : 0, v.alto ? -40 : 0); iluminar(); }
function paisaje() {
  const suelo = new T.Mesh(new T.CircleGeometry(75, 48), pastoMat);
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; afuera.add(suelo);
  const p = [], blanco = '#fffaf0', ext = q => { const m = malla(q); m.material = matAfuera; return m; };
  // cerco del jardín, con entrada al frente
  const tabla = (x, z, ry) => p.push(Ca(.2, .72, .05, blanco, x, 0, z, { r: .02, ry }));
  for (let z = 6.35; z < 13.2; z += .34) tabla(-6.25, z, Math.PI / 2);
  for (let x = -6.1; x < 6.2; x += .34) if (Math.abs(x) > .9) tabla(x, 13.25, 0);
  for (const y of [.2, .48]) { p.push(Ca(.05, .08, 7, blanco, -6.29, y, 9.75)); for (const s of [-1, 1]) { p.push(Ca(5.3, .08, .05, blanco, s * 3.6, y, 13.29)); } }
  // vereda y calle
  p.push(Ca(1.5, .02, 4, '#e6ddc9', 0, 0, 15.2, { r: .005 }), Ca(70, .025, 1.6, '#dcd6c8', 0, 0, 17.6, { r: .005 }), Ca(70, .02, 4, '#6e7480', 0, 0, 20.5, { r: .005 }));
  for (let x = -32; x < 33; x += 2.4) p.push(Ca(1.1, .025, .12, '#f6e9b0', x, 0, 20.5, { r: .005 }));
  // buzón
  p.push(Ci(.05, .05, .9, '#8a5a3a', 1.35, 0, 13.7), Ca(.34, .28, .5, '#e8584a', 1.35, .85, 13.7, { r: .1 }), Ca(.04, .2, .06, '#ffd34e', 1.55, 1, 13.6));
  afuera.add(ext(p));
  const lado = (x, extra) => { const q = [...extra]; for (let z = 6.35; z < 13.2; z += .34) q.push(Ca(.2, .72, .05, blanco, x, 0, z, { r: .02, ry: Math.PI / 2 })); for (const y of [.2, .48]) q.push(Ca(.05, .08, 7, blanco, x + .04, y, 9.75)); const m = ext(q); afuera.add(m); return m; };
  sinPatio.push(lado(6.25, []));
  const f = []; for (let x = 6.35; x < 12.8; x += .34) f.push(Ca(.2, .72, .05, blanco, x, 0, 13.25, { r: .02 }), Ca(.2, .72, .05, blanco, x, 0, 5.8, { r: .02 })); for (const y of [.2, .48]) f.push(Ca(6.6, .08, .05, blanco, 9.5, y, 13.29), Ca(6.6, .08, .05, blanco, 9.5, y, 5.76)); conPatio.push(lado(12.75, f));
  // pileta grande
  const pil = malla([Ca(5, .16, .4, '#fbf6ea', 9.3, 0, 7.55), Ca(5, .16, .4, '#fbf6ea', 9.3, 0, 11.65), Ca(.4, .16, 4.5, '#fbf6ea', 7, 0, 9.6), Ca(.4, .16, 4.5, '#fbf6ea', 11.6, 0, 9.6), Ca(4.3, .03, 3.8, '#2f9cc4', 9.3, 0, 9.6), ...[0, .28].map(x => Ci(.03, .03, .75, '#d9dee4', 7.05, .1, 9.2 + x)), Ca(.5, .06, 1.2, '#ee5a47', 9.3, .3, 7.3), Ca(.4, .2, .4, '#fff', 9.3, .12, 7.1), Ar(.36, .12, '#ff8fa8', 10.4, .17, 10.6, { rx: Math.PI / 2 }), Es(.18, '#ffd45e', 8.2, .24, 10.4)]), ag = new T.Mesh(plano(4.25, 3.75, 1), matAgua('#49bfe6', .8)); ag.rotation.x = -Math.PI / 2; ag.position.set(9.3, .12, 9.6); ag.receiveShadow = true; pil.userData.pileta = ag.userData.pileta = 1; pil.add(ag); casa.add(pil); conPatio.push(pil);
  const arbol = (x, z, e, c) => {
    const g = ext([Ci(.14, .2, 1.3, '#8b5e3c', 0, 0, 0), Es(.95, c, 0, 1.9, 0), Es(.7, tono(c, .1), .5, 2.4, .2), Es(.65, tono(c, -.08), -.55, 2.2, -.1), Es(.55, tono(c, .18), 0, 2.85, .1)]);
    g.position.set(x, 0, z); g.scale.setScalar(e); afuera.add(g); hojasMov.push(g); if (x > 8 && z > 3 && z < 15) sinPatio.push(g);
  };
  [[-10, 9.5, 1.15, '#5fae57'], [-10.5, 2, 1.7, '#4f9f58'], [-9, -5, 1.4, '#72b953'], [-6, -11.5, 1.4, '#5fae57'], [1, -12, 1.6, '#4f9f58'], [7, -10, 1.5, '#7dbb4e'], [10.5, -4, 1.7, '#5fae57'], [9.5, 4, 1.35, '#f2a5b5'], [10, 10.5, 1.5, '#4f9f58'], [-14, -8, 2.1, '#4f9f58'], [15, -9, 2.2, '#5fae57'], [-15, 12, 1.7, '#7dbb4e'], [15.500, 14, 1.4, '#f2a5b5']].forEach(a => arbol(...a));
  const q = [], qp = [];
  [[-7.600, 7, .5], [-7.4, 11.5, .6], [7.5, 7.4, .55], [7.6, 12.6, .5], [-3, 14.3, .4], [3.6, 14.2, .45]].forEach(([x, z, r]) => {
    const q0 = q; { const q = x > 6 ? qp : q0; q.push(Es(r, '#6db65a', x, r * .55, z, { s: [1.2, .85, 1] }));
    for (let i = 0; i < 7; i++) q.push(Es(.07, ['#ff8f8a', '#fff', '#ffd45e'][i % 3], x + Math.cos(i * 2.4) * r * .9, r * .55 + Math.sin(i * 1.7) * r * .4 + .2, z + Math.sin(i * 2.4) * r * .8)); }
  });
  { const m = ext(qp); afuera.add(m); sinPatio.push(m); }
  // casitas de los vecinos
  [[-20, -4, '#f4b28c', '#b5523f', .5], [-19, 9, '#a8d3dd', '#46708a', 1.2], [21, 2, '#f7dc8b', '#a5583c', -1.2], [20, -12, '#d8c3ea', '#6d5794', -.7], [-8, 27, '#f3bfc6', '#9a4a5a', 3.14], [9, 28, '#bfe0b0', '#4c7d58', 3.14]].forEach(([x, z, c, t, ry]) => {
    const g = ext([Ca(5, 3, 4, c, 0, 0, 0, { r: .1 }), Ci(.01, 4, 2, t, 0, 3, 0, { n: 4, ry: .785, }), Ca(.9, 1.8, .1, t, 0, 0, 2.02), Ca(.9, .9, .1, '#fffbe6', -1.5, 1.2, 2.02), Ca(.9, .9, .1, '#fffbe6', 1.5, 1.2, 2.02), Ca(.5, 1.4, .5, t, 1.4, 3.6, -.5)]);
    g.position.set(x, 0, z); g.rotation.y = ry; afuera.add(g);
  });
  afuera.add(ext(q));
  // planta baja vista desde arriba: frente con puerta y ventanas, y el techo que queda delante del balcón
  const b = [Ca(12.3, 2.86, 12.3, '#f6e3b8', 0, -2.93, -40, { r: .04 }), Ca(12.7, .16, 2.9, '#ee5a47', 0, -.14, -35.2, { rx: .06 }), Ca(1.3, 2, .12, '#2f8f87', -2.7, -2.9, -33.82), Ca(1.3, 2, .12, '#2f8f87', 2.7, -2.9, -33.82)];
  for (const x of [-5, 0, 5]) b.push(Ca(1.2, 1.1, .12, '#fff', x, -2.1, -33.84), Ca(1, .9, .14, '#8fd3f0', x, -2, -33.84)); for (const s of [-1, 1]) for (const z of [-43, -37.5]) b.push(Ca(.12, 1.1, 1.3, '#fff', s * 6.14, -2.1, z), Ca(.14, .9, 1.1, '#8fd3f0', s * 6.14, -2, z));
  for (let x = -5.9; x <= 6; x += .42) b.push(Ca(.07, .8, .07, blanco, x, 0, -36.42)); b.push(Ca(12.1, .09, .14, '#b77b4b', 0, .8, -36.42)); for (const s of [-1, 1]) { for (let z = -39.8; z < -36.4; z += .42) b.push(Ca(.07, .8, .07, blanco, s * 5.95, 0, z)); b.push(Ca(.14, .09, 3.5, '#b77b4b', s * 5.95, .8, -38.2)); }
  // hueco de la escalera
  b.push(Ca(1.15, .03, 2.1, '#4a3427', -5.25, .02, -44.7), ...[0, 1, 2, 3, 4].map(i => Ca(1.05, .02, .3, '#c98f5c', -5.25, .036 - i * .001, -45.5 + i * .4)), ...[0, 1, 2, 3, 4, 5].map(i => Ca(.06, .8, .06, blanco, -4.62, 0, -45.7 + i * .4)), Ca(.1, .07, 2.15, '#b77b4b', -4.62, .8, -44.7));
  { const m = malla(b); m.userData.alto = 1; pisoAlto.add(m); } pisoAlto.visible = false; casa.add(pisoAlto);
  for (let i = 0; i < 6; i++) {
    const n = new T.Mesh(unir([Es(1.3, '#fff', 0, 0, 0, { s: [1.3, .6, 1] }), Es(1, '#fff', 1.4, -.1, .2, { s: [1.2, .55, 1] }), Es(.9, '#fff', -1.4, -.15, 0, { s: [1.2, .5, 1] })]), new T.MeshLambertMaterial({ color: '#fff', emissive: '#8899aa', emissiveIntensity: .35 }));
    n.position.set(-40 + i * 15, 9 + i % 3 * 2, -26 - i % 2 * 9); afuera.add(n); nubes.push(n);
  }
}

/* ---------- luz según la hora ---------- */
const sol = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#b98', 2); E.add(sol, sol.target, hemi);
sol.castShadow = true; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = 4;
Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 60 });
//        hora cielo     sol       int  hemi   int  altura
const HORAS = [[0, '#1f2b52', '#8fa8ff', .75, '#7f93d8', 1.15], [5.5, '#33406e', '#a7b2ff', .8, '#8f9ddb', 1.2], [7, '#ffd9b8', '#ffdcb4', 1.9, '#fff1e4', 1.65], [9.5, '#a5dcf2', '#fff4e0', 2.25, '#f6faff', 1.75],
  [17, '#a5dcf2', '#fff1d6', 2.25, '#f6faff', 1.75], [19, '#ffcf9e', '#ffd3a0', 2.15, '#fff0e0', 1.65], [20.5, '#6a5a94', '#c8a4e8', 1.2, '#b7a3dc', 1.4], [22, '#232f59', '#8fa8ff', .8, '#8396da', 1.15], [24, '#1f2b52', '#8fa8ff', .75, '#7f93d8', 1.15]];
export let noche = 0; let horaFija = null;
export const fijarHora = h => horaFija = h;
const a1 = new T.Color(), b1 = new T.Color(), mez = (o, x, y, t) => o.copy(a1.set(x)).lerp(b1.set(y), t);
E.background = new T.Color('#a5dcf2'); E.fog = new T.Fog('#a5dcf2', 45, 95);
function iluminar() {
  const f = new Date(), h = clima.adentro ? 12 : horaFija ?? f.getHours() + f.getMinutes() / 60, i = HORAS.findIndex(q => q[0] > h), [A, B] = [HORAS[i - 1], HORAS[i]], t = (h - A[0]) / (B[0] - A[0]);
  mez(E.background, A[1], B[1], t); E.fog.color.copy(E.background); mez(sol.color, A[2], B[2], t); sol.intensity = A[3] + (B[3] - A[3]) * t;
  mez(hemi.color, A[4], B[4], t); hemi.intensity = A[5] + (B[5] - A[5]) * t; hemi.groundColor.set('#cdb9a4');
  noche = Math.min(1, Math.max(0, h < 12 ? (7 - h) / 1.5 : (h - 18.7) / 1.5));
  const k = Math.max(-1, Math.min(1, (h - 13) / 7)), z = v.alto ? -40 : 0; sol.position.set(-9 + k * 3, 17, 11 - Math.abs(k) * 3 + z); sol.target.position.set(1.5, 0, z);
  const g = clima.adentro ? 0 : Math.max(clima.lluvia.value, clima.nublado); mez(E.background, '#' + E.background.getHexString(), noche > .5 ? '#1c2338' : '#8fa3b4', g * .75); E.fog.color.copy(E.background); sol.intensity *= 1 - g * .6; hemi.intensity *= 1 - g * .12;
}
// lámparas: cantidad fija de luces reales, se reparten entre las que están prendidas
const focos = Array.from({ length: 5 }, () => { const l = new T.PointLight('#ffd39a', 0, 7, 1.6); E.add(l); return l; });
export function repartirLuces(ls) { // ls: [{x,y,z,c,f}]
  const o = v.o; ls = ls.map(l => ({ ...l, d: (l.x - o.x) ** 2 + (l.z - o.z) ** 2 })).sort((a, b) => a.d - b.d);
  focos.forEach((f, i) => { const l = ls[i]; if (l) { f.position.set(l.x, l.y, l.z); f.color.set(l.c); f.intensity = l.f * (3 + noche * 9); } else f.intensity = 0; });
}

/* ---------- cámara ---------- */
export const v = { az: .62, el: .72, d: 34, o: new T.Vector3(0, 0, 3), cuarto: null, libre: true, corr: 0 };
const w = { az: .62 + .5, el: .5, d: 50, o: new T.Vector3(0, 0, 3) };
export function enfocar(k) {
  v.cuarto = k; const c = CUARTOS[k], alto = cam.aspect < 1; const va = !!c?.alto; if (va !== !!v.alto) { verPiso(va); w.o.z += va ? -40 : 40; }
  if (!c) { v.o.set(0, 0, alto ? 2 : 3); v.d = alto ? Math.min(66, 31 / cam.aspect + 4) : 33; v.el = .75; }
  else { v.o.set((c.x0 + c.x1) / 2, .6, (c.z0 + c.z1) / 2); v.d = alto ? Math.min(40, 15 / cam.aspect + 1) : 19.5; v.el = .62; if (c.aire && !alto) v.d = 21; if (k === 'balcon') { v.d += alto ? 4 : 0; v.o.z -= 1.6; } }
  v.d0 = v.d;
}
export const fuera = { lugar: null }; // en la plaza o la playa
const camLibre = fija => { if (fija) return; const c = Math.cos(w.el) * w.d; cam.position.set(w.o.x + Math.sin(w.az) * c, w.o.y + Math.sin(w.el) * w.d, w.o.z + Math.cos(w.az) * c); cam.lookAt(w.o); };
export const saltarCam = () => { for (const q of ['az', 'el', 'd']) w[q] = v[q]; w.o.copy(v.o); };
export function moverCam(dt, fija) {
  if (tapa !== tapaM) { tapa += (tapaM - tapa) * (1 - Math.exp(-dt * 9)); if (Math.abs(tapa - tapaM) < .5) tapa = tapaM; correrVista(); }
  const k = 1 - Math.exp(-dt * 6); for (const q of ['az', 'el', 'd']) w[q] += (v[q] - w[q]) * k; w.o.lerp(v.o, k); E.fog.near = w.d + 14; E.fog.far = w.d + 62; if (fuera.lugar) return camLibre(fija);
  if (!fija) {
    const c = Math.cos(w.el) * w.d; cam.position.set(w.o.x + Math.sin(w.az) * c, w.o.y + Math.sin(w.el) * w.d, w.o.z + Math.cos(w.az) * c); cam.lookAt(w.o);
  }
  const sx = Math.sin(w.az), sz = Math.cos(w.az);
  for (const m of muros) { // se bajan las paredes que tapan, como en los juegos de casitas
    const mira = m.nx * sx + m.nz * sz > .12, alta = mira && (m.fuera || v.cuarto === m.cuarto);
    const meta = alta ? 0 : mira && !m.fuera && !v.cuarto ? -ALTO + .95 : -ALTO + .16;
    m.y += (meta - m.y) * (1 - Math.exp(-dt * 7)); m.g.position.y = m.y; m.alta = m.y > -.5;
    m.dintel.visible = m.alta; if (m.deco) m.deco.visible = m.alta;
  }
}
/** Corre la imagen hacia arriba cuando un panel tapa la parte de abajo. */
let tapa = 0, tapaM = 0; const correrVista = () => { const W = innerWidth, H = innerHeight; tapa ? cam.setViewOffset(W, H, 0, tapa * .55, W, H) : cam.clearViewOffset(); cam.updateProjectionMatrix(); };
export function medir(tapado = 0, ya = false) {
  const W = innerWidth, H = innerHeight; const q = ren.getSize(new T.Vector2()); if (q.x !== W || q.y !== H) ren.setSize(W, H); cam.aspect = W / H;
  tapaM = tapado; if (ya) tapa = tapado; correrVista();
}
export function iniciarMundo(canvas) {
  ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  sol.shadow.mapSize.setScalar(innerWidth < 700 ? 1536 : 2048);
  construir(); for (const k in CUARTOS) decorarCuarto(k); ampliar({}); iluminar(); setInterval(iluminar, 20000);
}
export { iluminar };
export const luces = { sol, hemi };
export function moverMundo(t, dt) {
  clima.t.value = t; nubes.forEach((n, i) => { n.position.x += dt * (.25 + i * .04); if (n.position.x > 48) n.position.x = -48; });
  hojasMov.forEach((a, i) => { a.rotation.z = Math.sin(t * .8 + i) * .018; a.rotation.x = Math.cos(t * .6 + i * 2) * .012; });
}

/* ---------- caminar: grilla de medio metro, una por piso ---------- */
const PL = [{ x0: -6, z0: -6, X: 37, Z: 38 }, { x0: -6, z0: -46, X: 24, Z: 19 }]; for (const p of PL) p.o = new Uint8Array(p.X * p.Z);
const cel = (p, x, z) => [Math.floor((x - p.x0) * 2), Math.floor((z - p.z0) * 2)], centro = (p, i, j) => [i / 2 + p.x0 + .25, j / 2 + p.z0 + .25];
export const escalera = { abajo: null, arriba: [-3.9, -44.3] };
export function ocupar(rects) { // rects: [{x,z,w,d,r}]
  const fijos = [{ x: 9.3, z: 9.6, w: 5, d: 4.6, r: 0 }, { x: -5.2, z: -44.7, w: 1.3, d: 2.3, r: 0 }];
  for (const p of PL) for (let j = 0; j < p.Z; j++) for (let i = 0; i < p.X; i++) {
    const [x, z] = centro(p, i, j); p.o[j * p.X + i] = !cuartoEn(x, z) || [...rects, ...fijos].some(q => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.r), s = Math.sin(q.r); return Math.abs(dx * c - dz * s) < q.w / 2 + .08 && Math.abs(dx * s + dz * c) < q.d / 2 + .08; }) ? 1 : 0;
  }
}
const cruza = (P, i, j, a, b) => { // ¿hay muro entre dos celdas vecinas?
  const [x, z] = centro(P, i, j), [X, Z] = centro(P, a, b);
  return MUROS.some(m => { const [p, q, u] = m.e === 'x' ? [x, X, z] : [z, Z, x]; return (p - m.en) * (q - m.en) < 0 && u > m.a && u < m.b && !m.p.some(([c, d]) => u > c && u < d); });
};
const libre = (p, i, j) => i >= 0 && j >= 0 && i < p.X && j < p.Z && !p.o[j * p.X + i];
const paso = (p, i, j, a, b) => a >= 0 && b >= 0 && a < p.X && b < p.Z && (!p.o[b * p.X + a] || p.o[j * p.X + i]) && !cruza(p, i, j, a, b);
const piso = z => PL[esAlto(z) ? 1 : 0];
/** Lista de puntos para llegar. Un punto con tercer valor es la escalera (se pasa de piso). */
export function camino(x0, z0, x1, z1, lugar) {
  if (lugar) return rodear(lugar, x0, z0, x1, z1);
  if (esAlto(z0) !== esAlto(z1)) { const [a, b] = esAlto(z0) ? [escalera.arriba, escalera.abajo || [-3, 3]] : [escalera.abajo || [-3, 3], escalera.arriba]; return [...camino(x0, z0, ...a), [...b, 1], ...camino(...b, x1, z1)]; }
  const p = piso(z0), G = p.X, lim = (q, m) => Math.max(0, Math.min(m - 1, q)); let [i0, j0] = cel(p, x0, z0), [i1, j1] = cel(p, x1, z1); i0 = lim(i0, G); j0 = lim(j0, p.Z); i1 = lim(i1, G); j1 = lim(j1, p.Z);
  const ini = j0 * G + i0, dist = new Map([[ini, 0]]), de = new Map(), cola = [[0, ini]]; let mejor = ini, md = 1e9;
  while (cola.length) {
    let k = 0; for (let q = 1; q < cola.length; q++) if (cola[q][0] < cola[k][0]) k = q;
    const [, n] = cola.splice(k, 1)[0], i = n % G, j = (n / G) | 0, h = Math.hypot(i - i1, j - j1);
    if (h < md && (libre(p, i, j) || n === ini)) { md = h; mejor = n; } if (!h) break;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) {
      const I = i + a, J = j + b; if (a && b ? !(paso(p, i, j, I, j) && paso(p, i, j, i, J) && paso(p, I, j, I, J) && paso(p, i, J, I, J)) : !paso(p, i, j, I, J)) continue;
      const m = J * G + I, c = dist.get(n) + (a && b ? 1.414 : 1); if (c < (dist.get(m) ?? 1e9)) { dist.set(m, c); de.set(m, n); cola.push([c + Math.hypot(I - i1, J - j1), m]); }
    }
  }
  const r = []; for (let n = mejor; n !== ini; n = de.get(n)) r.unshift(centro(p, n % G, (n / G) | 0));
  if (md === 0 && r.length) r[r.length - 1] = [x1, z1];
  return r;
}
/* en la plaza y la playa se camina derecho, rodeando los obstáculos redondos */
export const LUG = {}; // nombre: {x, z: medio tamaño, obs: [[x,z,r]]}
function rodear(l, x0, z0, x1, z1) {
  const L = LUG[l] || { x: 9, z: 7, obs: [] }; x1 = Math.max(-L.x, Math.min(L.x, x1)); z1 = Math.max(-L.z, Math.min(L.z, z1)); const r = [];
  for (const [x, z, q] of L.obs) { const d = Math.hypot(x1 - x, z1 - z); if (d < q + .3) { const k = (q + .35) / (d || 1); x1 = x + (d ? x1 - x : 1) * k; z1 = z + (z1 - z) * k; } }
  const dx = x1 - x0, dz = z1 - z0, D = dx * dx + dz * dz || 1; for (const [x, z, q] of L.obs) { const t = ((x - x0) * dx + (z - z0) * dz) / D; if (t <= .02 || t >= .98) continue; const px = x0 + dx * t - x, pz = z0 + dz * t - z, d = Math.hypot(px, pz); if (d < q + .25) { const k = q + .5, n = Math.sqrt(D), ux = d > .05 ? px / d : -dz / n, uz = d > .05 ? pz / d : dx / n; r.push([x + ux * k, z + uz * k, 0, t]); } }
  return [...r.sort((a, b) => a[3] - b[3]).map(q => [q[0], q[1]]), [x1, z1]];
}
export function lugarLibre(k, lugar) {
  if (lugar) { const L = LUG[lugar]; for (let q = 0; q < 30; q++) { const x = (Math.random() * 2 - 1) * L.x * .8, z = (Math.random() * 2 - 1) * L.z * .8; if (!L.obs.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + .4)) return [x, z]; } return [0, 3]; }
  const c = CUARTOS[k]; for (let q = 0; q < 60; q++) { const x = c.x0 + .4 + Math.random() * (c.x1 - c.x0 - .8), z = c.z0 + .4 + Math.random() * (c.z1 - c.z0 - .8); if (estaLibre(x, z)) return [x, z]; }
  return [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2];
}
export const estaLibre = (x, z) => { const p = piso(z); return libre(p, ...cel(p, x, z)); };
