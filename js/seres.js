// Perros y personas: modelos, animaciones y movimiento.
import * as T from 'three';
import { E, Es, Ci, Cp, Ar, Ca, malla, unir, camino, tono, matColor } from './mundo.js';
const N = '#2b2530', PI = Math.PI;

/* ---------- base: camina por la casa y hace poses en secuencia ---------- */
class Ser {
  constructor() { this.g = new T.Group(); this.ruta = []; this.rumbo = 0; this.vel = 0; this.tok = 0; this.pose = 'parado'; this.tp = 0; this.fase = Math.random() * 9; }
  get x() { return this.g.position.x; } get z() { return this.g.position.z; }
  cortar() { this.tok++; if (this.subir) this.subir = 0; this.fin?.(false); this.fin = null; this.ruta = []; this.dura = 0; this.quieto = null; }
  ponerEn(x, z, r) { this.g.position.set(x, this.g.position.y, z); if (r != null) this.rumbo = this.g.rotation.y = r; }
  /** Camina hasta el punto. Resuelve true al llegar o false si se interrumpe. */
  ir(x, z, vel = 1.5, exacto) {
    this.fin?.(false); this.dura = 0; this.quieto = null; this.pose = 'parado'; this.v0 = vel; if (this.g.position.y) this.subir = 0; this.ruta = camino(this.x, this.z, x, z, this.lugar); if (exacto) this.ruta.push([x, z]);
    if (!this.ruta.length) { this.fin = null; return Promise.resolve(true); }
    return new Promise(r => this.fin = r);
  }
  hacer(pose, seg) { this.fin?.(false); this.ruta = []; this.pose = pose; this.tp = 0; this.dura = seg; return new Promise(r => this.fin = r); }
  mirar(x, z) { this.quieto = Math.atan2(x - this.x, z - this.z); }
  avanzar(dt) {
    this.tp += dt; let v = 0;
    if (this.subir != null) { const p = this.g.position; p.y += (this.subir - p.y) * (1 - Math.exp(-dt * 12)); if (Math.abs(this.subir - p.y) < .004) { p.y = this.subir; if (!this.subir) this.subir = null; } }
    if (this.ruta[0]?.[2]) { const [x, z] = this.ruta.shift(); this.g.position.x = x; this.g.position.z = z; if (!this.ruta.length) { const f = this.fin; this.fin = null; f?.(true); } } // escalera
    if (this.ruta.length) {
      const [x, z] = this.ruta[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), p = this.v0 * dt;
      if (d <= p + (this.ruta.length > 1 ? .12 : 0)) { this.ruta.shift(); if (!this.ruta.length) { const f = this.fin; this.fin = null; f?.(true); } }
      else { this.g.position.x += dx / d * p; this.g.position.z += dz / d * p; this.rumbo = Math.atan2(dx, dz); }
      v = this.v0;
    } else if (this.dura > 0 && (this.dura -= dt) <= 0) { const f = this.fin; this.fin = null; f?.(true); }
    if (this.quieto != null && !this.ruta.length) this.rumbo = this.quieto;
    let g = this.rumbo - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * (1 - Math.exp(-dt * 10));
    this.vel += (v - this.vel) * (1 - Math.exp(-dt * 9)); this.fase += dt * this.vel * 5.2;
  }
}

/* ---------- razas ---------- */
// l: largo del cuerpo, p: patas, r: grosor, e: escala, h: hocico, o: orejas, k: cola
export const RAZAS = {
  callejero: { n: 'Callejero', a: 'Leal, pícaro y con mil historias.', c: '#c98d57', b: '#f4e3cb', o: 'media', k: 'arriba', l: .42, p: .3, r: .165, h: .13, e: 1, oc: '#8a5a37', man: 1 },
  golden: { n: 'Golden', a: 'Un abrazo con patas. Ama a todo el mundo.', c: '#e9b566', b: '#f8dea9', o: 'caida', k: 'peluda', l: .48, p: .32, r: .19, h: .15, e: 1.12, oc: '#d1974a' },
  salchicha: { n: 'Salchicha', a: 'Chiquito, largo y convencido de que manda.', c: '#8e4f2f', b: '#c98a56', o: 'larga', k: 'fina', l: .66, p: .15, r: .145, h: .17, e: .92, oc: '#70391f' },
  caniche: { n: 'Caniche', a: 'Elegante. Pide peluquería, pero ama el barro.', c: '#f6efe6', b: '#ffffff', o: 'rulo', k: 'pompon', l: .36, p: .3, r: .165, h: .12, e: .92, oc: '#eadfd2', rulos: 1 },
  frances: { n: 'Bulldog francés', a: 'Ronca fuerte y quiere más fuerte.', c: '#5d5f6e', b: '#f2ede8', o: 'murci', k: 'muñon', l: .34, p: .19, r: .19, h: .055, e: .95, oc: '#4d4e5c' },
  dalmata: { n: 'Dálmata', a: 'Energía infinita. Las manchas son de fábrica.', c: '#fbfaf7', b: '#ffffff', o: 'caida', k: 'fina', l: .46, p: .37, r: .165, h: .15, e: 1.1, oc: '#33313a', pintas: '#33313a' },
  husky: { n: 'Husky', a: 'Dramático profesional. Va a opinar de todo.', c: '#6b7890', b: '#ffffff', o: 'punta', k: 'rosca', l: .45, p: .33, r: .185, h: .14, e: 1.1, oc: '#566178', cara: 1, ojo: '#63b4e8' },
  beagle: { n: 'Beagle', a: 'Una nariz con un perro atrás. Siempre hay lugar para otro snack.', c: '#fbf6ec', b: '#ffffff', o: 'larga', k: 'arriba', l: .42, p: .25, r: .175, h: .13, e: .98, oc: '#a35f33', silla: '#3a3236', cabeza: '#b9703d' },
  collie: { n: 'Border collie', a: 'Te va a ordenar la casa y a vos también.', c: '#2f2d38', b: '#ffffff', o: 'media', k: 'peluda', l: .46, p: .32, r: .175, h: .15, e: 1.08, oc: '#2f2d38', cara: 1 },
};
/* ---------- pelaje: capas finitas alrededor de la malla, con pelitos recortados por ruido ---------- */
const CAPAS = 9, matsPelo = {};
const matPelo = (L, D) => matsPelo[L + '-' + D] ??= (() => {
  const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCp; varying vec3 vOb;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vCp = (float(gl_InstanceID) + 1.) / ${CAPAS}.; vOb = position; transformed += normal * ${L.toFixed(4)} * vCp; transformed.y -= vCp * vCp * ${(L * .55).toFixed(4)}; transformed.z -= vCp * vCp * ${(L * .5).toFixed(4)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCp; varying vec3 vOb; float hp(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vOb * ${D.toFixed(1)} + 40.; float h = hp(floor(q)), r = length(fract(q) - .5); if (h < vCp * .92 || r > .78 - vCp * .42) discard; diffuseColor.rgb *= .8 + .26 * vCp + (h - .5) * .12;`);
  }; m.customProgramCacheKey = () => 'pelo' + L + D; return m; })();
const unaMat = new T.Matrix4();
export function pelaje(piezas, L, D = 62) { const m = new T.InstancedMesh(unir(piezas), matPelo(L, D), CAPAS); for (let i = 0; i < CAPAS; i++) m.setMatrixAt(i, unaMat); m.raycast = () => {}; m.receiveShadow = true; return m; }
export const PELAJES = { natural: 'Natural', corto: 'Cortito', esponjoso: 'Esponjoso', leon: 'León', cresta: 'Cresta' };
/** 0 recién llegado, 1 adulto. Crece con el cuidado. */
export const XP_ADULTO = 320, edad = d => Math.min(1, (d.xp ?? 999) / XP_ADULTO), ETAPAS = ['Cachorro', 'Jovencito', 'Adulto'], etapa = d => edad(d) < .35 ? 0 : edad(d) < 1 ? 1 : 2;
export const ROPA = {
  panuelo: { n: 'Pañuelo rojo', p: 60, sitio: 'cuello' }, monio: { n: 'Moño', p: 70, sitio: 'cuello' }, bufanda: { n: 'Bufanda', p: 90, sitio: 'cuello' }, flores: { n: 'Collar de flores', p: 90, sitio: 'cuello' },
  gorro: { n: 'Gorro de lana', p: 80, sitio: 'cabeza' }, cumple: { n: 'Bonete de cumple', p: 60, sitio: 'cabeza' }, corona: { n: 'Corona', p: 200, sitio: 'cabeza' }, navidad: { n: 'Gorro navideño', p: 80, sitio: 'cabeza' }, boina: { n: 'Boina', p: 90, sitio: 'cabeza' },
  lentes: { n: 'Lentes de sol', p: 100, sitio: 'ojos' }, capa: { n: 'Capa de superhéroe', p: 150, sitio: 'lomo' }, remera: { n: 'Remera a rayas', p: 120, sitio: 'lomo' },
};
export class Perro extends Ser {
  constructor(d) {
    super(); this.id = d.id; this.t = Object.fromEntries(['by', 'brx', 'hrx', 'hry', 'hrz', 'pd', 'pt', 'roll', 'lz', 'hy'].map(k => [k, 0])); this.meneo = 1; this.pest = 2; this.mugre = 0; this.armar(d);
  }
  armar(d) {
    const firma = JSON.stringify([d.raza, d.collar, d.ropa, d.corte, d.tinte]); this.crecer(edad(d)); if (firma === this.firma) return; this.firma = firma;
    this.g.clear(); const q = this.q = RAZAS[d.raza] || RAZAS.callejero, { c, b, r, l, p } = q; this.d = d;
    const R = this.raiz = new T.Group(); this.g.add(R); const co = d.corte || 'natural', LP = { callejero: .026, golden: .036, salchicha: .012, caniche: .03, frances: .009, dalmata: .009, husky: .034, beagle: .014, collie: .036 }[d.raza] || .02, L1 = co === 'corto' ? .007 : co === 'esponjoso' ? LP + .022 : co === 'leon' ? .008 : LP, L2 = co === 'leon' ? LP + .035 : L1, pelo = (g, ps, l) => { ps = ps.filter(x => x.c !== N); if (l > .001) g.add(pelaje(ps, Math.round(l * 1000) / 1000, l > .03 ? 50 : 66)); };
    const cuerpo = this.cuerpo = new T.Group(); this.alto = p + r * .75; R.add(cuerpo);
    const cab = q.cabeza || c, piezas = [Cp(r, l, c, 0, 0, 0, { rx: PI / 2 }), Es(r * 1.1, c, 0, .01, l / 2, {}), Es(r * 1.03, c, 0, 0, -l / 2), Es(r * .9, b, 0, -r * .3, l / 2 + r * .32), Cp(r * .8, l * .8, b, 0, -r * .32, 0, { rx: PI / 2 }), Cp(r * .62, .1, q.man || q.cara ? b : cab, 0, r * .75, l / 2 + r * .42, { rx: .55 })];
    if (q.man) piezas.push(Es(r * .75, q.oc, r * .42, r * .42, -l * .3, { s: [.8, .8, 1.2] }), Es(r * .5, b, -r * .62, r * .2, l * .2));
    if (q.silla) piezas.push(Cp(r * 1.02, l * .55, q.silla, 0, r * .1, -.02, { rx: PI / 2 }));
    if (q.pintas) for (let i = 0; i < 20; i++) { const a = -1.1 + (i * 2.4) % 5.3, z = (i / 19 - .5) * (l + r); if (Math.cos(a) > -.5) piezas.push(Es(.02 + i % 3 * .008, q.pintas, Math.sin(a) * r * 1.03, Math.cos(a) * r * 1.03, z, { })); }
    if (q.rulos) for (let i = 0; i < 26; i++) { const a = i * 2.4, z = (i / 25 - .5) * (l + r * .8); piezas.push(Es(.06, i % 3 ? c : tono(c, -.05), Math.sin(a) * r * .95, Math.cos(a) * r * .95, z)); }
    if (q.k === 'peluda') piezas.push(Es(r * 1.05, tono(b, -.04), 0, -r * .2, l / 2 + r * .4, { s: [.85, 1.1, .75] }));
    if (co === 'cresta') for (let i = 0; i < 9; i++) piezas.push(Ci(.001, .028, .1 - Math.abs(i - 4) * .006, d.tinte || '#ff5fa2', 0, r * .92, l / 2 - i * l / 8, { rx: -.25, s: [.7, 1, 1] }));
    cuerpo.add(malla(piezas)); pelo(cuerpo, piezas, L1);
    if (co === 'leon') { const me = Array.from({ length: 16 }, (_, i) => Es(r * .5, i % 2 ? tono(c, -.12) : tono(c, .08), Math.sin(i * .3927) * r * .95, r * .55 + Math.cos(i * .3927) * r * .95, l / 2 + r * .3, { s: [1, 1, .8] })); cuerpo.add(malla(me)); pelo(cuerpo, me, L2); }
    // cabeza
    const H = this.cabeza = new T.Group(), hy = this.hy = r + .165; this.hz = l / 2 + r * .85; cuerpo.add(H); const S = .185, pc = [Es(S, cab, 0, .03, 0, { s: [1, .94, .95] }), Es(S * .72, q.cara || q.silla || q.man ? '#fffdf9' : tono(cab, .16), 0, -.045, S * .55 + q.h * .1, { s: [.92, .68, .75 + q.h * 2.6] })];
    const nz = S * .55 + q.h * .1 + S * .72 * (.75 + q.h * 2.6);
    pc.push(Es(.037, N, 0, -.005, nz - .012, { s: [1.25, .85, .8] }), Cp(.006, .05, N, 0, -.06, nz - .028, { rx: .3 }));
    if (q.cara) pc.push(Es(.1, '#fffdf9', -.07, .02, .1, { s: [.9, 1, .9] }), Es(.1, '#fffdf9', .07, .02, .1, { s: [.9, 1, .9] }), Es(.05, '#fffdf9', 0, .12, .125, { s: [.6, 1.3, .7] }));
    if (q.silla) pc.push(Es(.05, '#fffdf9', 0, .1, .135, { s: [.55, 1.7, .6] }));
    if (q.man) pc.push(Es(.075, q.oc, .08, .07, .115, { s: [1, 1.1, .7] }));
    if (q.pintas) [[.1, .15, .06], [-.13, .08, .09], [-.03, .19, .05], [.15, .02, .08]].forEach(([x, y, z]) => pc.push(Es(.024, q.pintas, x, y, z)));
    if (q.rulos) for (let i = 0; i < 12; i++) pc.push(Es(.07, c, Math.sin(i * 2.4) * .1, .17 + (i % 3) * .025, Math.cos(i * 2.4) * .09 - .02));
    if (co === 'cresta') for (let i = 0; i < 6; i++) pc.push(Ci(.001, .03, .13 - Math.abs(i - 2) * .012, d.tinte || '#ff5fa2', 0, .17 - Math.max(0, i - 2) * .018, .09 - i * .045, { rx: .25 - i * .28, s: [.7, 1, 1] }));
    H.add(malla(pc)); pelo(H, pc, Math.min(L1, .024) * .8);
    this.ojos = new T.Group(); const oj = []; for (const s of [-1, 1]) { oj.push(Es(.038, N, s * .078, 0, 0, { s: [.95, 1.15, .7] }), Es(.013, '#fff', s * .078 + .012, .017, .023)); if (q.ojo) oj.push(Es(.0385, q.ojo, s * .078, 0, .001, { s: [.95, 1.15, .7] }), Es(.02, N, s * .078, 0, .022, { s: [1, 1.2, .5] })); }
    this.ojos.add(malla(oj, false)); this.ojos.position.set(0, .055, S * .87); H.add(this.ojos);
    this.cejas = malla([-1, 1].map(s => Cp(.007, .028, tono(cab, -.5), s * .078, 0, 0, { rz: PI / 2 + s * .5 })), false); this.cejas.position.set(0, .125, S * .84); H.add(this.cejas);
    this.lengua = malla([Es(.035, '#f58a98', 0, -.02, 0, { s: [.8, 1.25, .35] })], false); this.lengua.position.set(0, -.1, nz - .05); H.add(this.lengua);
    this.pelota = malla([Es(.055, '#d8ec4a'), Ar(.054, .005, '#fff')]); this.pelota.position.set(0, -.06, nz + .015); this.pelota.visible = false; H.add(this.pelota);
    this.orejas = [-1, 1].map(s => {
      const o = new T.Group(), k = q.o; let m;
      if (k === 'punta') { o.position.set(s * .1, .17, -.01); m = [Ci(.004, .062, .15, q.oc, 0, -.01, 0, { rz: -s * .16, s: [1, 1, .6] }), Ci(.003, .038, .1, '#f3c3c0', 0, 0, .022, { rz: -s * .16, s: [1, 1, .5] })]; }
      else if (k === 'murci') { o.position.set(s * .1, .16, 0); m = [Es(.06, q.oc, s * .015, .07, 0, { s: [.85, 1.6, .35], rz: -s * .22 }), Es(.038, '#e9a9a9', s * .015, .07, .014, { s: [.85, 1.6, .3], rz: -s * .22 })]; }
      else if (k === 'media') { o.position.set(s * .115, .165, 0); m = [Es(.05, q.oc, s * .01, .025, 0, { s: [1, 1.2, .5], rz: -s * .4 }), Es(.05, q.oc, s * .045, .035, .03, { s: [.9, 1.1, .4], rx: .9, rz: -s * .5 })]; }
      else if (k === 'rulo') { o.position.set(s * .165, .09, 0); m = [0, 1, 2, 3].map(i => Es(.07 - i * .004, i % 2 ? c : q.oc, s * .02, -i * .05, 0)); }
      else { o.position.set(s * .145, .13, -.01); const L = k === 'larga' ? 2.05 : 1.55; m = [Es(.072, q.oc, s * .03, -.055 * L * .85, .005, { s: [.42, L, .85], rz: s * .16 })]; }
      o.add(malla(m)); if (!/punta|murci/.test(k)) pelo(o, m, L1 * .8); H.add(o); o.f = { x: 0, vx: 0, z: 0, vz: 0 }; return o;
    });
    // cola
    const K = this.cola = new T.Group(); K.position.set(0, r * .55, -l / 2 - r * .8); cuerpo.add(K);
    const cp = ({ fina: () => [Cp(.022, .26, c, 0, .1, -.1, { rx: -.8 })], arriba: () => [Cp(.03, .2, c, 0, .1, -.05, { rx: -.4 }), Es(.04, b, 0, .22, -.1, { s: [1, 1.3, 1] })], peluda: () => [Es(.075, c, 0, .08, -.13, { s: [.8, 2.2, .9], rx: -.95 }), Es(.06, b, 0, .16, -.25, { s: [.8, 1.3, .9], rx: -.8 })],
      pompon: () => [Cp(.02, .1, c, 0, .06, -.03, { rx: -.3 }), Es(.075, c, 0, .16, -.06)], 'muñon': () => [Es(.045, c, 0, .02, -.02)], rosca: () => [Ar(.09, .055, c, 0, .12, .0, { ry: PI / 2, arco: 4.4, }), Es(.06, b, 0, .06, .06)] }[q.k]()); K.add(malla(cp)); pelo(K, cp, L2);
    // patas: 0-1 adelante, 2-3 atrás
    this.patas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
      const o = new T.Group(), g = q.e > .95 ? .052 : .047; o.position.set(sx * r * .58, p + .03, sz * (l / 2 + r * .1));
      const pie = q.cara || q.man || q.silla ? '#fffdf9' : c, m = [Cp(g, Math.max(.02, p - g * 1.2), c, 0, -p / 2 + .01, 0), Es(g * 1.18, pie, 0, -p + .015, .02, { s: [1, .8, 1.3] })]; if (sz < 0) m.push(Es(g * 1.7, c, 0, .005, .0, { s: [.8, 1.25, 1.1] }));
      if (q.rulos) m.push(Es(g * 1.6, c, 0, -p + .08, 0)); if (q.pintas) m.push(Es(.02, q.pintas, sx * g * .8, -p * .45, .01));
      o.add(malla(m)); pelo(o, m, co === 'leon' ? .006 : L1 * .7); R.add(o); o.z0 = o.position.z; o.y0 = o.position.y; return o;
    });
    // collar y ropa
    const cu = new T.Group(); cu.position.set(0, r * .84, l / 2 + r * .52); cu.rotation.x = .52 + PI / 2; cuerpo.add(cu);
    cu.add(malla([Ar(r * .72, .021, d.collar || '#e8584a')]));
    const fy = r * .42, fz = l / 2 + r * 1.27; cuerpo.add(malla([Es(.032, '#f3c64f', 0, fy - .035, fz, { s: [1, 1, .4] })]));
    const ro = d.ropa || {}, Q = '#e8483f';
    if (ro.cuello === 'panuelo') { cu.add(malla([Ar(r * .74, .036, Q)])); cuerpo.add(malla([Ci(.13, .002, .2, Q, 0, fy - .2, fz - .005, { n: 24, s: [1, 1, .28] }), Es(.013, '#fff', -.045, fy - .05, fz + .024), Es(.013, '#fff', .04, fy - .055, fz + .024), Es(.013, '#fff', 0, fy - .11, fz + .012)])); }
    if (ro.cuello === 'monio') cuerpo.add(malla([Es(.03, '#3a5bb0', 0, fy, fz + .02), ...[-1, 1].map(s => Es(.06, '#4a76d8', s * .07, fy, fz + .01, { s: [1.1, .8, .5], rz: s * .2 }))]));
    if (ro.cuello === 'bufanda') { cu.add(malla([Ar(r * .72, .055, '#3f8f8a'), Ar(r * .73, .056, '#f5cf5d', 0, 0, 0, { arco: .7 })])); cuerpo.add(malla([Ca(.085, .2, .035, '#3f8f8a', .05, fy - .2, fz + .01), Ca(.087, .04, .037, '#f5cf5d', .05, fy - .17, fz + .01)])); }
    if (ro.cuello === 'flores') cu.add(malla(Array.from({ length: 12 }, (_, i) => Es(.045, ['#ff8fa8', '#ffd45e', '#fff', '#a98bd0'][i % 4], Math.sin(i * .5236) * r * .76, Math.cos(i * .5236) * r * .76, 0, { s: [1, 1, .7] }))));
    const P = { gorro: [Es(.17, '#3d5a94', 0, 0, 0, { s: [1, .8, 1] }), Ar(.155, .032, '#f0f3fa', 0, .0, 0, { rx: PI / 2 }), Es(.045, '#f0f3fa', 0, .155)], cumple: [Ci(.004, .09, .22, '#f0a3b5', 0, 0, 0), Ar(.07, .01, '#f5cf5d', 0, .05, 0, { rx: PI / 2 }), Ar(.045, .01, '#6aa9d8', 0, .11, 0, { rx: PI / 2 }), Es(.03, '#f5cf5d', 0, .23)],
      corona: [Ci(.1, .095, .06, '#f3c64f'), ...Array.from({ length: 6 }, (_, i) => Ci(.002, .035, .07, '#f3c64f', Math.sin(i * 1.047) * .085, .055, Math.cos(i * 1.047) * .085)), Es(.018, '#e8584a', 0, .035, .1)], navidad: [Ar(.13, .038, '#fff', 0, .01, 0, { rx: PI / 2 }), Ci(.02, .13, .22, '#d93c3c', 0, 0, 0), Es(.05, '#fff', .02, .24, 0)], boina: [Es(.17, '#6b4a3a', 0, .02, .02, { s: [1.1, .35, 1.1] }), Ci(.01, .01, .04, '#6b4a3a', 0, .07, .02)] }[ro.cabeza];
    if (P) { const m = malla(P); m.position.set(0, q.rulos ? .235 : .165, -.02); m.rotation.x = -.12; H.add(m); }
    if (ro.ojos === 'lentes') { const m = malla([...[-1, 1].map(s => Es(.058, '#1c1c26', s * .075, 0, 0, { s: [1.05, .85, .3] })), Ca(.06, .015, .015, '#1c1c26', 0, .005, .005), ...[-1, 1].map(s => Ca(.01, .012, .17, '#1c1c26', s * .14, 0, -.08, { ry: s * .22 }))]); m.position.set(0, .06, S * .98); H.add(m); }
    if (ro.lomo === 'capa') cuerpo.add(malla([Ca(r * 2.1, .025, l + .2, '#d93c3c', 0, r * 1.05, -.08, { r: .012, rx: -.1 }), ...[-1, 1].map(s => Ca(.02, r * 1.1, l + .12, '#d93c3c', s * r * 1.06, 0, -.1, { r: .01 })), Es(.05, '#f5cf5d', 0, r * 1.12, -.05, { s: [1, .4, 1] })]));
    if (ro.lomo === 'remera') cuerpo.add(malla([0, 1, 2, 3, 4, 5].map(i => Ci(r * 1.14, r * 1.14, l * .16, i % 2 ? '#fff' : '#3d6fb0', 0, 0, 0, { rx: PI / 2 })).map((a, i) => (a.g.translate(0, .005, -l * .22 + i * l * .15 + l * .02), a))));
    // manchas de barro (se ven cuando falta un baño) y espuma
    this.barro = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, en = i > 8, m = new T.Mesh(new T.SphereGeometry(.05 + i % 3 * .018, 10, 8), new T.MeshLambertMaterial({ color: '#6f4a2b', transparent: true })); en ? m.position.set((i - 9.5) * .2, .08, .1) : m.position.set(Math.sin(a) * r * .93, Math.cos(a) * r * .8, (i / 8 - .5) * l * 1.3); m.scale.y = .6; (en ? H : cuerpo).add(m); return m; });
    this.espuma = new T.Group(); cuerpo.add(this.espuma);
    R.traverse(m => m.userData.perro = this); this.ensuciar(this.mugre);
  }
  crecer(k) { this.edad = k; }
  ensuciar(k) { this.mugre = k; this.barro.forEach((m, i) => { m.visible = k > i / 14; m.material.opacity = Math.min(.95, k * 1.3); }); }
  parpado(t) { this.pest -= t; if (this.pest < 0) this.pest = 1.5 + Math.random() * 4; return this.pest < .13 ? .1 : 1; }
  update(dt, t) {
    this.avanzar(dt); const o = this.t, q = this.q, v = this.vel, s = Math.sin, p = this.pose, tp = this.tp, quieto = !this.ruta.length;
    // objetivo de cada articulación según la pose
    const m = { by: 0, brx: 0, hrx: 0, hry: 0, hrz: 0, pd: 0, pt: 0, roll: 0, lz: 0, hy: 0 }; let patita = 0, ojo = this.parpado(dt), lengua = this.feliz > .55 && ojo > .5;
    if (!quieto) { m.hrx = v > 2.2 ? .08 : 0; lengua = v > 2.2; }
    else if (p === 'parado') { m.hry = s(t * .37 + this.fase) * .4 * (s(t * .21) > 0 ? 1 : .2); m.hrz = s(t * .5 + this.fase) * .07; if (this.feliz < .3) { m.hrx = .3; m.hy = -.03; } }
    else if (p === 'sentado' || p === 'pata') { m.by = -q.p * .34; m.brx = -.55; m.pt = -1.25; m.hrx = .5 + s(t * 1.3) * .04; m.hrz = s(t * .6) * .12; if (p === 'pata') { patita = -1.35 + s(tp * 7) * .18; m.hrz = .16; } }
    else if (p === 'echado' || p === 'duerme') { m.by = -q.p * .93; m.pd = -1.45; m.pt = -1.4; m.hrx = p === 'duerme' ? .2 : -.05; if (p === 'duerme') { m.hy = -.17; ojo = .1; lengua = false; m.hrz = .14; } else m.hry = s(t * .4) * .4; }
    else if (p === 'come') { m.brx = .3; m.by = -.02; m.hrx = .85 + s(tp * 13) * .12; m.hy = -.2 - s(tp * 13) * .02; m.pd = .1; lengua = false; }
    else if (p === 'dosPatas') { m.brx = -1.05; m.by = .1; m.pd = 0; m.hrx = .95; lengua = true; }
    else if (p === 'juego') { m.brx = .38; m.by = -q.p * .3; m.pd = -.75; m.hrx = -.45; m.hry = s(tp * 5) * .15; lengua = true; }
    else if (p === 'rueda') { m.by = -q.p * .75; m.pd = -.5; m.pt = .5; m.roll = Math.min(1, tp / 1.5) * PI * 2; lengua = true; }
    else if (p === 'muerto') { m.by = -q.p * .82; m.roll = PI * .93; m.pd = .5; m.pt = -.5; ojo = .1; lengua = true; m.hrx = -.3; }
    else if (p === 'sacude') { m.hrz = s(tp * 34) * .5; lengua = false; ojo = .1; }
    else if (p === 'mimo') { m.by = -q.p * .34; m.brx = -.5; m.pt = -1.25; m.hrx = .25; m.hrz = s(t * 3) * .16; ojo = .1; lengua = true; }
    else if (p === 'bania') { m.hrz = s(t * 1.7) * .1; m.hrx = -.12; }
    else if (p === 'nada') { m.by = -.02; m.hrx = -.35; m.hry = s(t * .8) * .2; lengua = true; }
    else if (p === 'escarba') { m.brx = .42; m.by = -q.p * .18; m.hrx = .55; m.hry = s(tp * 9) * .1; m.pd = -.5; lengua = false; }
    else if (p === 'vuela') { m.brx = -.12; m.pd = -1.2; m.pt = 1.15; m.hrx = -.1; lengua = true; }
    else if (p === 'ladra') { m.hrx = -.3 - Math.max(0, s(tp * 12)) * .35; m.by = Math.max(0, s(tp * 12)) * .03; lengua = false; }
    const k = 1 - Math.exp(-dt * 9); for (const j in m) if (j === 'roll' && (p === 'rueda' && quieto)) o.roll = m.roll; else { if (j === 'roll' && o.roll > 6) o.roll = 0; o[j] += (m[j] - o[j]) * k; }
    const trote = Math.min(1, v / 1.1), br = Math.abs(s(this.fase * 1)) * .035 * trote;
    this.raiz.rotation.z = o.roll; this.raiz.position.y = s(o.roll / 2) * (q.p + q.r * 1.7) * q.e; if (p === 'sacude' && quieto) this.cuerpo.rotation.z = s(tp * 34) * .24; else this.cuerpo.rotation.z = s(this.fase) * .04 * trote;
    this.cuerpo.position.y = this.alto + o.by + br + s(t * (p === 'duerme' ? 1.6 : 2.6) + this.fase) * .005; this.cuerpo.rotation.x = o.brx + (v > 2.4 ? s(this.fase) * .1 : 0);
    this.cabeza.position.set(0, this.hy + o.hy, this.hz); this.cabeza.rotation.set(o.hrx, o.hry, o.hrz);
    this.ojos.scale.y += (ojo - this.ojos.scale.y) * .6; this.lengua.visible = lengua && !this.pelota.visible; this.lengua.scale.y = 1 + s(t * 11) * .16;
    this.cejas.rotation.x = 0; this.cejas.position.y = .125 + (this.feliz < .3 ? .006 : 0); this.cejas.visible = this.feliz < .4;
    const am = v > 2.4 ? .95 : .55;
    this.patas.forEach((a, i) => { const del = i < 2, f = s(this.fase + (v > 2.4 ? (del ? 0 : 2.2) + (i % 2) * .5 : (i === 0 || i === 3 ? 0 : PI))); a.rotation.x = f * am * trote + (del ? o.pd : o.pt) + (i === 1 ? patita : 0); a.position.y = a.y0 + (del ? (o.brx < -.8 ? (-o.brx - .5) * .5 : 0) : 0) + (o.by < -q.p * .5 ? o.by * .85 : !del && o.pt < -.6 ? o.by * 1.6 : 0); a.position.z = a.z0 + (!del && o.pt < -.6 && o.brx < -.2 ? .06 : 0); });
    if (quieto && (p === 'nada' || p === 'escarba')) this.patas.forEach((a, i) => { if (p === 'nada' || i < 2) a.rotation.x = (p === 'nada' ? -.3 : -.6) + s(t * (p === 'nada' ? 9 : 17) + i * PI) * .7; });
    const ek = this.edad ?? 1; this.raiz.scale.setScalar(q.e * 1.12 * (.6 + .4 * ek)); this.cabeza.scale.setScalar(1.26 - .26 * ek);
    if (o.brx < -.8) { this.patas[0].rotation.x = this.patas[1].rotation.x = -1.1 + s(t * 9) * .3; }
    const f = this.feliz, dor = p === 'duerme' && quieto; this.cola.rotation.y = dor ? 0 : s(t * (6 + f * 12)) * (.12 + f * .6) * this.meneo; this.cola.rotation.x = f < .3 || dor ? -.9 : 0;
    // orejas con resorte: se vuelan al correr, rebotan al frenar
    const bl = /larga|caida|rulo/.test(q.o) ? 1 : .28, cy = this.cuerpo.position.y + this.g.position.y, vy = this.cy0 == null ? 0 : (cy - this.cy0) / Math.max(dt, .008), av = (vy - (this.vy0 || 0)) / Math.max(dt, .008); this.cy0 = cy; this.vy0 = vy; const giro = o.hrz - (this.hz0 ?? o.hrz) + (p === 'sacude' ? s(tp * 34) * .25 : 0); this.hz0 = o.hrz;
    this.orejas.forEach((a, i) => { const e = a.f, L = i ? 1 : -1, tx = -Math.min(1, v * .22) * bl + (this.feliz < .3 && bl < 1 ? -.5 : 0), tz = Math.min(.7, v * .14) * bl + Math.max(0, s(t * .9 + i * 2) - .96) * 6 + (p === 'nada' ? .5 * bl : 0), d = Math.min(dt, .033); e.vx += ((tx - e.x) * 130 - e.vx * 8) * d; e.vz += ((tz - e.z) * 130 - e.vz * 8 - Math.max(-60, Math.min(60, av)) * bl * .9 + giro * L * 160) * d; e.x = Math.max(-1.3, Math.min(1.3, e.x + e.vx * d)); e.z = Math.max(-.4, Math.min(1.5, e.z + e.vz * d)); a.rotation.x = e.x; a.rotation.z = L * e.z; });
  }
}

/* ---------- personas ---------- */
export const PELOS = { corto: 'Corto', largo: 'Largo', rodete: 'Rodete', rulos: 'Rulos', colita: 'Colita', melena: 'Melena', gorra: 'Gorra' };
export const PIELES = ['#fde0c8', '#f3c6a0', '#dba377', '#b57a50', '#7f5236'];
export const CABELLOS = ['#2d2326', '#5b3a29', '#8d5a34', '#d9a953', '#c4553b', '#b9bcc4', '#e07a9c', '#4f7fc4'];
export class Persona extends Ser {
  constructor(d) { super(); this.t = { b: 0, bi: 0, y: 0, l: 0, incl: 0 }; this.armar(d); }
  armar(d) {
    const firma = JSON.stringify(d); if (firma === this.firma) return; this.firma = firma; this.d = d; this.g.clear();
    const piel = d.piel || PIELES[1], pelo = d.pelo || CABELLOS[1], ropa = d.ropa || '#6aa9d8', pan = d.pantalon || '#3d5a94', k = d.corte || 'corto';
    const R = this.raiz = new T.Group(); this.g.add(R); const C = this.cuerpo = new T.Group(); C.position.y = .5; R.add(C);
    C.add(malla([Cp(.17, .1, ropa, 0, .27, 0, { s: [1, 1, .8] }), Ci(.17, .184, .21, ropa, 0, .045, 0, { s: [1, 1, .82], n: 40 }), Ar(.176, .009, tono(ropa, -.08), 0, .05, 0, { rx: PI / 2, s: [1, .82, 1] }), Es(.158, pan, 0, .02, 0, { s: [1, .62, .8] }), Ci(.06, .07, .08, piel, 0, .43)]));
    const H = this.cabeza = new T.Group(); H.position.y = .7; C.add(H); const L = tono(pelo, .1);
    const p = [Es(.23, piel, 0, 0, 0, { s: [1, .98, .95] }), Es(.03, tono(piel, -.1), 0, -.025, .222), ...[-1, 1].flatMap(s => [Es(.045, piel, s * .225, -.01, 0), Es(.027, N, s * .085, .015, .205, { s: [1, 1.35, .6] }), Es(.009, '#fff', s * .085 + .009, .032, .222), Es(.035, '#f49a94', s * .135, -.055, .178, { s: [1.1, .65, .4] }), Cp(.007, .04, L, s * .085, .085, .203, { rz: PI / 2 + s * .15 })]), Ar(.045, .009, '#a5483f', 0, -.065, .2, { rz: PI, arco: PI })];
    p.push(Es(.247, pelo, 0, .05, -.04, { s: [1, .93, .95] }));
    if (k !== 'gorra') p.push(Es(.1, pelo, -.1, .17, .13, { s: [1.2, .7, .8] }), Es(.1, L, .06, .18, .13, { s: [1.3, .7, .8] }));
    if (k === 'corto') p.push(Es(.08, L, .0, .25, .06, { s: [1.5, .7, 1] }));
    if (k === 'largo' || k === 'melena') { const h = k === 'largo' ? 1 : .55; p.push(Es(.23, pelo, 0, -.1 - h * .13, -.1, { s: [1, .7 + h * .75, .55] }), ...[-1, 1].map(s => Es(.075, pelo, s * .2, -.07 - h * .1, .015, { s: [.8, 1.3 + h * 1.4, 1] }))); }
    if (k === 'rodete') p.push(Es(.11, L, 0, .3, -.05), Ar(.06, .02, ropa, 0, .23, -.04, { rx: PI / 2 }));
    if (k === 'rulos') for (let i = 0; i < 22; i++) { const a = i * 2.4, y = .22 - i * .017; p.push(Es(.085, i % 2 ? pelo : L, Math.sin(a) * .21, y, Math.cos(a) * .19 - .06)); }
    if (k === 'colita') p.push(Es(.05, ropa, 0, .12, -.26), Es(.09, pelo, 0, -.03, -.32, { s: [.9, 2.1, .9] }));
    if (k === 'gorra') p.push(Es(.255, ropa, 0, .085, -.02, { s: [1, .8, 1] }), Es(.17, tono(ropa, -.2), 0, .09, .2, { s: [1, .13, .95] }));
    H.add(malla(p)); H.scale.setScalar(1.08);
    this.brazos = [-1, 1].map(s => { const o = new T.Group(); o.position.set(s * .185, .34, 0); o.add(malla([Cp(.05, .1, ropa, s * .015, -.06, 0), Cp(.04, .16, piel, s * .02, -.17, 0), Es(.05, piel, s * .02, -.28, 0)])); C.add(o); return o; });
    this.piernas = [-1, 1].map(s => { const o = new T.Group(); o.position.set(s * .085, .5, 0); o.add(malla([Cp(.062, .28, pan, 0, -.2, 0), Es(.075, '#fff', 0, -.45, .03, { s: [1, .65, 1.45] })])); R.add(o); return o; });
    R.traverse(m => m.userData.persona = this);
  }
  update(dt, t) {
    this.avanzar(dt); const p = this.pose, q = !this.ruta.length, s = Math.sin, tr = Math.min(1, this.vel / 1.2), f = this.fase * .8, o = this.t, k = 1 - Math.exp(-dt * 9);
    const m = { b: 0, bi: 0, y: 0, l: 0, incl: 0 };
    if (q && p === 'saluda') m.b = -2.7; if (q && p === 'abraza') { m.b = m.bi = -1.45; m.incl = .12; } if (q && p === 'baila') { m.b = m.bi = -1.9; } if (q && p === 'sentado') { m.l = -1.45; m.y = this.asiento - .48; } if (q && p === 'agachado') { m.y = -.14; m.b = m.bi = -1; m.incl = .4; } if (q && p === 'tira') m.b = tpTiro(this.tp);
    for (const j in m) o[j] += (m[j] - o[j]) * k;
    const bai = q && p === 'baila';
    this.raiz.position.y = o.y + Math.abs(s(f)) * .03 * tr + (bai ? Math.abs(s(t * 6)) * .08 : 0); this.raiz.rotation.y = bai ? s(t * 3) * .5 : 0; this.raiz.rotation.z = bai ? s(t * 6) * .07 : 0;
    this.cuerpo.rotation.x = o.incl + this.vel * .035; this.cuerpo.scale.y = 1 + s(t * 2.2 + this.fase) * .006;
    this.piernas.forEach((a, i) => { a.rotation.x = s(f + i * PI) * .75 * tr + o.l + (o.y < -.1 && !o.l ? 0 : 0); });
    this.brazos.forEach((a, i) => { a.rotation.x = -s(f + i * PI) * .65 * tr + (i ? o.b : o.bi) + (bai ? s(t * 6 + i * PI) * .5 : 0); a.rotation.z = (i ? 1 : -1) * .12 + (i && p === 'saluda' && q ? s(t * 9) * .35 : 0); });
    this.cabeza.rotation.set(-o.incl * .6, q ? s(t * .4 + this.fase) * .16 : 0, bai ? s(t * 6) * .12 : 0);
  }
}
const tpTiro = t => t < .35 ? -2.8 : -.6;

/* ---------- partículas ---------- */
const figuras = {};
const figura = tipo => figuras[tipo] ??= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.lineWidth = 3;
  if (tipo === 'corazon') { g.fillStyle = '#ff5f74'; g.beginPath(); g.moveTo(0, 24); g.bezierCurveTo(-40, -4, -18, -30, 0, -10); g.bezierCurveTo(18, -30, 40, -4, 0, 24); g.fill(); g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(-12, -10, 5, 3, -.7, 0, 7); g.fill(); }
  if (tipo === 'zzz') { g.fillStyle = '#fff'; g.strokeStyle = '#4b5a8a'; g.font = '900 44px Grandstander,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeText('z', 0, 0); g.fillText('z', 0, 0); }
  if (tipo === 'burbuja') { g.fillStyle = '#e9f8ff88'; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-9, -9, 5, 0, 7); g.fill(); }
  if (tipo === 'gota') { g.fillStyle = '#7fd0f2'; g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(20, 4, 0, 22); g.quadraticCurveTo(-20, 4, 0, -24); g.fill(); }
  if (tipo === 'moneda') { g.fillStyle = '#ffcf4a'; g.strokeStyle = '#d18f1c'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#d18f1c'; g.beginPath(); g.ellipse(0, 6, 9, 7, 0, 0, 7); g.fill(); for (const x of [-10, 0, 10]) { g.beginPath(); g.arc(x, x ? -5 : -10, 4, 0, 7); g.fill(); } }
  if (tipo === 'estrella') { g.fillStyle = '#ffd84d'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26; g.lineTo(Math.sin(i * .628) * r, -Math.cos(i * .628) * r); } g.fill(); }
  if (tipo === 'nota') { g.fillStyle = '#3f8f8a'; g.beginPath(); g.ellipse(-8, 16, 10, 7, -.3, 0, 7); g.fill(); g.fillRect(-1, -22, 5, 38); g.fillRect(-1, -22, 18, 8); }
  if (tipo === 'mosca') { g.strokeStyle = '#7d8a4a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, 20); g.bezierCurveTo(-30, 4, 4, 0, -10, -22); g.moveTo(12, 20); g.bezierCurveTo(-4, 4, 30, 0, 14, -22); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
})();
const vivas = [];
export function soltar(tipo, x, y, z, n = 1, o = {}) {
  for (let i = 0; i < n && vivas.length < 140; i++) {
    const s = new T.Sprite(figura(tipo).clone()), e = o.e || .22, d = o.d ?? .25; s.position.set(x + (Math.random() - .5) * d * 2, y + Math.random() * d, z + (Math.random() - .5) * d * 2); s.scale.setScalar(e);
    s.u = { v: [(Math.random() - .5) * (o.vx ?? .5), (o.vy ?? .7) * (.7 + Math.random() * .6), (Math.random() - .5) * (o.vx ?? .5)], g: o.g || 0, t: 0, d: o.dura || 1.4, e }; (o.en || E).add(s); vivas.push(s);
  }
}
export function moverParticulas(dt) {
  for (let i = vivas.length; i--;) {
    const s = vivas[i], u = s.u; u.t += dt; if (u.t > u.d) { s.parent?.remove(s); s.material.dispose(); vivas.splice(i, 1); continue; }
    u.v[1] -= u.g * dt; s.position.x += u.v[0] * dt; s.position.y += u.v[1] * dt; s.position.z += u.v[2] * dt; s.material.opacity = Math.min(1, (1 - u.t / u.d) * 2.5); s.scale.setScalar(u.e * Math.min(1, u.t * 7 + .2));
  }
}
