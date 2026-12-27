// Estaciones, clima, luz linda y huellas. Lo ven igual los dos: sale de la fecha o de lo que eligió la casa.
import * as T from 'three';
import * as W from './mundo.js';
import { S, al, ahora } from './red.js';
import { trueno, lluviaSuena } from './sonido.js';
const { E, clima } = W, PI = Math.PI;
export const ESTACIONES = { verano: 'Verano', otono: 'Otoño', invierno: 'Invierno', primavera: 'Primavera' }, TIEMPOS = { sol: 'Sol', nublado: 'Nublado', lluvia: 'Lluvia', nieve: 'Nieve' };
/* hemisferio sur */
const deFecha = () => { const d = new Date(ahora()), n = (d.getMonth() + 1) * 100 + d.getDate(); return n >= 1221 || n < 321 ? 'verano' : n < 621 ? 'otono' : n < 921 ? 'invierno' : 'primavera'; };
const PROB = { verano: ['sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'nublado', 'lluvia', 'lluvia'], otono: ['sol', 'sol', 'sol', 'sol', 'sol', 'nublado', 'nublado', 'lluvia', 'lluvia', 'lluvia'], invierno: ['sol', 'sol', 'sol', 'nublado', 'nublado', 'nieve', 'nieve', 'nieve', 'nieve', 'nieve'], primavera: ['sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'nublado', 'lluvia', 'lluvia'] };
export const estacion = () => ESTACIONES[S.datos.cl?.e] ? S.datos.cl.e : deFecha();
export const tiempo = () => { if (TIEMPOS[S.datos.cl?.t]) return S.datos.cl.t; let h = Math.floor(ahora() / 108e5) >>> 0; h = Math.imul(h ^ h >>> 7, 2654435761) >>> 0; h = Math.imul(h ^ h >>> 13, 1597334677) >>> 0; return PROB[estacion()][(h >>> 12) % 10]; };

/* ---------- lo que cae: lluvia, nieve, hojas y pétalos. Todo se mueve en la placa de video ---------- */
const uni = { t: clima.t, casa: { value: 1 }, z0: { value: 0 } };
function caen(n, geo, { v, vaiven, color, giro = 0, alto = 13, op = 1 }) {
  const g = new T.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([Math.random() * 44 - 20, Math.random() * alto, Math.random() * 38 - 14, Math.random()], i * 4); g.setAttribute('dato', new T.InstancedBufferAttribute(a, 4));
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: uni.t, casa: uni.casa, z0: uni.z0, k: { value: 0 }, op: { value: op } },
    vertexShader: `attribute vec4 dato; uniform float t, casa, z0, k; varying float az, al; void main() { az = dato.w; float y = mod(dato.y - t * ${v.toFixed(2)} * (.8 + az * .4), ${alto.toFixed(1)}); vec3 q = vec3(dato.x, y, dato.z + z0); q.xz += vec2(sin(t * 1.3 + az * 40.), cos(t * 1.1 + az * 30.)) * ${vaiven.toFixed(2)};
      bool dentro = casa > .5 && abs(q.x) < 6.2 && q.z - z0 > -6.2 && q.z - z0 < (z0 < -1. ? 3.4 : 6.1); al = az < k && !dentro ? smoothstep(0., .6, y) * smoothstep(5., 11., distance(cameraPosition, q)) : 0.; vec3 p = position; float g = ${giro.toFixed(2)} * (t * (1. + az) + az * 50.); float c = cos(g), s = sin(g); p.yz = mat2(c, s, -s, c) * p.yz; p.xy = mat2(c, -s, s, c) * p.xy; gl_Position = al > 0. ? projectionMatrix * viewMatrix * vec4(q + p, 1.) : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float az, al; uniform float op; void main() { gl_FragColor = vec4(${color}, al * op);\n#include <colorspace_fragment>\n }` })); m.frustumCulled = false; m.visible = false; E.add(m); return m;
}
const hojita = () => { const g = new T.CircleGeometry(.09, 6); g.scale(1, .55, 1); return g; };
const llueve = caen(900, new T.PlaneGeometry(.022, .55), { v: 15, vaiven: .02, color: 'vec3(.62, .78, .92)', op: .55 }), nieva = caen(900, new T.CircleGeometry(.055, 7), { v: 1.1, vaiven: .5, color: 'vec3(1.)', op: .95 });
const hojas = caen(70, hojita(), { v: .8, vaiven: .8, giro: 1.7, color: 'mix(vec3(.7, .12, .02), vec3(.95, .5, .05), fract(az * 7.))' }), petalos = caen(60, hojita(), { v: .55, vaiven: .9, giro: 1.3, color: 'mix(vec3(1., .55, .66), vec3(1., .85, .9), fract(az * 7.))' });
// ondas de las gotas en el piso
const ondas = (() => { const n = 150, geo = new T.RingGeometry(.1, .13, 16).rotateX(-PI / 2), g = new T.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.instanceCount = n; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([Math.random() * 34 - 15, Math.random() * 28 - 8, Math.random()], i * 3); g.setAttribute('dato', new T.InstancedBufferAttribute(a, 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uni.t, casa: uni.casa, k: { value: 0 } }, vertexShader: 'attribute vec3 dato; uniform float t, casa, k; varying float al; void main() { float f = fract(t * 1.4 + dato.z * 9.); vec2 q = dato.xy + floor(t * 1.4 + dato.z * 9.) * vec2(3.7, 5.3); q = vec2(mod(q.x + 15., 34.) - 15., mod(q.y + 8., 28.) - 8.); al = (1. - f) * k; if (casa > .5 && abs(q.x) < 6.2 && abs(q.y) < 6.1) al = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(q.x + position.x * (.3 + f * 1.6), .05, q.y + position.z * (.3 + f * 1.6), 1.); }', fragmentShader: 'varying float al; void main() { gl_FragColor = vec4(.85, .93, 1., al * .7); }' })); m.frustumCulled = false; m.visible = false; E.add(m); return m; })();
// charcos y montoncitos
const charcos = new T.Group(), matCharco = W.matAgua('#6f93ab', .62); for (const [x, z, a, b] of [[-3.6, 9.6, 1.1, .7], [2.9, 11.4, .9, .6], [4.4, 7.7, .6, .45], [-8.2, 15.3, 1.3, .7], [3.4, 15.4, 1, .5], [-1.4, 20.2, 2, .7], [8, 20.8, 1.6, .6]]) { const s = new T.Shape(); for (let i = 0; i <= 22; i++) { const q = i / 22 * PI * 2, r = 1 + Math.sin(q * 3 + x) * .14 + Math.sin(q * 5 + z) * .08; s[i ? 'lineTo' : 'moveTo'](Math.cos(q) * a * r, Math.sin(q) * b * r); } const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-PI / 2), matCharco); m.position.set(x, .032, z); m.receiveShadow = true; charcos.add(m); } W.afuera.add(charcos);
const montones = W.malla([[-5.2, 12.4, 1], [5.3, 9.2, .8], [-7.6, 9.4, 1.2], [2.6, 14.4, .8], [-4, 14.6, 1]].flatMap(([x, z, k]) => Array.from({ length: 26 }, (_, i) => { const r = Math.sqrt(i / 26) * .75 * k; return W.Ci(.11, .11, .015, ['#d9541e', '#e8932c', '#b53a1a', '#f0b93a'][i % 4], x + Math.sin(i * 2.4) * r, .03 + (1 - i / 26) * .2 * k, z + Math.cos(i * 2.4) * r, { n: 5, rx: Math.sin(i) * .5, rz: Math.cos(i * 2) * .5, s: [1, 1, .6] }); }))); montones.visible = false; W.afuera.add(montones);
const mu = [-9.4, 0, 15.2], muneco = W.malla([W.Es(.62, '#fbfdff', mu[0], .5, mu[2]), W.Es(.44, '#fbfdff', mu[0], 1.32, mu[2]), W.Es(.32, '#fbfdff', mu[0], 1.95, mu[2]), W.Ci(.004, .05, .3, '#ff8a3d', mu[0], 1.8, mu[2] + .42, { }), ...[-1, 1].map(s => W.Es(.035, '#2b2530', mu[0] + s * .11, 2.02, mu[2] + .3)), W.Ar(.3, .06, '#e8483f', mu[0], 1.68, mu[2], { rx: PI / 2 }), W.Ci(.34, .34, .04, '#33343f', mu[0], 2.2, mu[2]), W.Ci(.2, .22, .3, '#33343f', mu[0], 2.22, mu[2]), ...[-1, 1].map(s => W.Cp(.02, .5, '#7a4a2e', mu[0] + s * .62, 1.45, mu[2], { rz: -s * 1.1 }))]); muneco.visible = false; W.afuera.add(muneco);

/* ---------- luciérnagas y halos de las lámparas ---------- */
const puntoLuz = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.22, '#ffffff88'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const brillo = (c, e) => { const s = new T.Sprite(new T.SpriteMaterial({ map: puntoLuz, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.setScalar(e); s.raycast = () => {}; return s; };
const bichos = Array.from({ length: 26 }, (_, i) => { const s = brillo('#d8ff6a', .32); s.u = [Math.random() * 13 - 6.5, .4 + Math.random() * 1.5, 7 + Math.random() * 7, Math.random() * 9]; s.visible = false; E.add(s); return s; });
const luz = Array.from({ length: 16 }, () => { const s = brillo('#fff', 1.6); s.visible = false; E.add(s); return s; });
export function halos(ls) { const k = .05 + W.noche * .55; luz.forEach((s, i) => { const l = ls[i]; if (s.visible = !!l) { s.position.set(l.x, l.y, l.z); s.material.color.set(l.c); s.material.opacity = k * Math.min(1, .45 + l.f * .4); s.scale.setScalar(1.1 + l.f * .9); } }); }

/* ---------- rayo de sol que entra por cada ventana ---------- */
const matRayo = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, opacity: 0 }), geosR = {};
export function rayoSol(y) {
  const g = geosR[y] ??= (() => { const p = [], c = [], f = .034 - y, A = [[-.54, .5], [.54, .5], [.54, -.5], [-.54, -.5]].map(([x, h]) => [[x, h, .06], [x + .75, f, .06 + (h - f) * 1.05]]);
    const v = (q, k) => { p.push(...q); c.push(k, k * .86, k * .55); }; for (let i = 0; i < 4; i++) { const [a, b] = A[i], [d, e] = A[(i + 1) % 4]; v(a, .16); v(b, .02); v(d, .16); v(d, .16); v(b, .02); v(e, .02); }
    const b = A.map(a => a[1]), me = (u, w) => b[0].map((_, i) => (b[0][i] * (1 - u) + b[1][i] * u) * (1 - w) + (b[3][i] * (1 - u) + b[2][i] * u) * w); for (const u of [0, .52]) for (const w of [0, .52]) { const q = [me(u, w), me(u + .48, w), me(u + .48, w + .48), me(u, w + .48)]; for (const i of [0, 1, 2, 0, 2, 3]) v(q[i], .45); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })();
  const m = new T.Mesh(g, matRayo); m.raycast = () => {}; m.renderOrder = 3; return m;
}

/* ---------- huellitas: de barro si está sucio, hundidas si hay nieve ---------- */
const HU = 110, hg = new T.CircleGeometry(.055, 9).rotateX(-PI / 2), huellas = new T.InstancedMesh(hg, new T.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }), HU), hd = Array.from({ length: HU }, () => ({ t: 1e9 })), hm = new T.Matrix4(), hq = new T.Quaternion(), hs = new T.Vector3(), hp = new T.Vector3(), ey = new T.Vector3(0, 1, 0); let hi = 0; huellas.raycast = () => {}; huellas.frustumCulled = false; for (let i = 0; i < HU; i++) huellas.setColorAt(i, new T.Color('#6f4a2b')); E.add(huellas); hm.makeScale(0, 0, 0); for (let i = 0; i < HU; i++) huellas.setMatrixAt(i, hm);
export function huella(q, x, z, r, tipo) { // q: quién camina
  if (q.piX != null && Math.hypot(x - q.piX, z - q.piZ) < .2) return; q.piX = x; q.piZ = z; q.piL = -(q.piL || 1); const h = hd[hi]; h.t = 0; h.x = x + Math.cos(r) * .09 * q.piL; h.z = z - Math.sin(r) * .09 * q.piL; h.r = r; h.v = tipo === 'nieve' ? 26 : 16; h.e = tipo === 'nieve' ? 1.5 : 1; huellas.setColorAt(hi, new T.Color(tipo === 'nieve' ? '#9db4cf' : '#6f4a2b')); huellas.instanceColor.needsUpdate = true; hi = (hi + 1) % HU;
}
export const hayNieve = () => clima.nieve.value > .4;

/* ---------- por cuadro ---------- */
let ant = '', rel = 3, flash = 0, son = -1, lu = 0; const amb = { otono: 0, primavera: 0 };
const acerca = (a, b, p) => a < b ? Math.min(b, a + p) : Math.max(b, a - p);
export function moverClima(dt, t, lugar) {
  const e = estacion(), q = tiempo(), ya = ant === '' || dt === 0, p = ya ? 9 : dt * .22; ant = e + q;
  const a0 = clima.lluvia.value + clima.nublado + clima.nieve.value; clima.lluvia.value = acerca(clima.lluvia.value, q === 'lluvia' ? 1 : 0, p); clima.nublado = acerca(clima.nublado, { nublado: .55, nieve: .38 }[q] || 0, p); clima.nieve.value = acerca(clima.nieve.value, q === 'nieve' && lugar !== 'playa' ? 1 : 0, p * .5); clima.otono.value = acerca(clima.otono.value, e === 'otono' ? 1 : 0, p);
  if (Math.abs(a0 - clima.lluvia.value - clima.nublado - clima.nieve.value) > 1e-4) W.iluminar();
  const den = clima.adentro;
  uni.casa.value = lugar ? 0 : 1; const z = uni.z0.value = W.v.alto && !lugar ? -40 : 0, bajo = W.v.alto && !lugar ? -3 : 0; const L = clima.lluvia.value;
  for (const [m, k] of [[llueve, L], [nieva, q === 'nieve' ? 1 : Math.max(0, clima.nieve.value * 2 - 1.2)], [hojas, clima.otono.value * (1 - L)], [petalos, e === 'primavera' && !L ? 1 : 0]]) { m.material.uniforms.k.value = k; m.visible = k > .01 && !den; }
  ondas.material.uniforms.k.value = L; ondas.visible = L > .05 && !z && !den; charcos.visible = L > .02; charcos.scale.y = 1; matCharco.opacity = .62 * L; montones.visible = e === 'otono'; muneco.visible = clima.nieve.value > .5;
  // relámpagos
  if (L > .8 && (rel -= dt) < 0) { rel = 14 + Math.random() * 26; flash = 1; setTimeout(trueno, 500 + Math.random() * 1200); } if (flash > 0) { flash -= dt * 2.6; const h = W.luces.hemi; h.userData.b ??= h.intensity; h.intensity = h.userData.b + Math.max(0, Math.sin(flash * 14)) * flash * 2.4; if (flash <= 0) { h.intensity = h.userData.b; delete h.userData.b; } }
  if (Math.abs(L - son) > .1 || (L === 0 && son > 0)) { son = L; lluviaSuena(L); }
  const lb = W.noche > .6 && (e === 'verano' || e === 'primavera') && L < .2 && lugar !== 'playa' && !den; bichos.forEach((s, i) => { if (!(s.visible = lb)) return; const [x, y, zz, f] = s.u; s.position.set(x + Math.sin(t * .4 + f) * 1.3, y + bajo + Math.sin(t * .9 + f * 2) * .35, zz + z + Math.cos(t * .33 + f) * 1.1); s.material.opacity = Math.max(0, Math.sin(t * 1.7 + f * 5)) ** 2; });
  matRayo.opacity = Math.max(0, 1 - W.noche * 1.6) * (1 - Math.max(L, clima.nublado * 1.5) * .95) * (.85 + Math.sin(t * .5) * .08);
  if ((lu += dt) > .05) { hd.forEach((h, i) => { if (h.t > 90) return; h.t += lu; const k = Math.min(1, (h.v - h.t) / 4); if (k <= 0) { h.t = 1e9; hm.makeScale(0, 0, 0); } else hm.compose(hp.set(h.x, .036, h.z), hq.setFromAxisAngle(ey, h.r), hs.set(h.e * k, 1, h.e * 1.25 * k)); huellas.setMatrixAt(i, hm); }); huellas.instanceMatrix.needsUpdate = true; lu = 0; }
}
al('cambio', ks => { if (ks.includes('cl')) W.iluminar(); });
