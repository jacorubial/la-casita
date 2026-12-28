// Fechas especiales: la casa se decora sola y hay un regalo para cada uno.
import * as T from 'three';
import * as W from './mundo.js';
import { S, guardar, ahora, al, avisar } from './red.js';
import { yo, perros } from './cuidado.js';
import { brillo } from './clima.js';
import { soltar } from './seres.js';
const { Ca, Ci, Es, Ar, Cp, malla } = W, PI = Math.PI, dm = d => (d.getMonth() + 1) * 100 + d.getDate();
export function fiesta() {
  const h = new Date(ahora()), n = dm(h), a = h.getFullYear(), F = (k, t, p, r, extra = {}) => ({ k, clave: k + '-' + a + (extra.mes ? '-' + h.getMonth() : ''), t, p, r, ...extra });
  const av = S.datos.fe?.aniv && new Date(S.datos.fe.aniv + 'T12:00'); if (av && dm(av) === n && a > av.getFullYear()) return F('aniv', `¡Feliz aniversario! ${a - av.getFullYear()} ${a - av.getFullYear() > 1 ? 'años' : 'año'} juntos`, 400, 'arcoCorazon');
  for (const d of perros()) { const c = new Date(d.nacio); if (dm(c) === n && a > c.getFullYear()) return F('cumple', `¡Hoy ${d.nombre} cumple ${a - c.getFullYear()}!`, 300, 'piniata', { de: d.id }); }
  if (n === 1231 || n === 101) return F('anio', '¡Feliz año nuevo!', 250, 'unicornio', { clave: 'anio-' + (n === 101 ? a : a + 1) });
  if (n >= 1208 || n <= 106) return F('navidad', '¡Feliz Navidad!', 300, 'globoNieve', { clave: 'navidad-' + (n <= 106 ? a - 1 : a) });
  if (n === 214) return F('amor', '¡Feliz San Valentín!', 214, 'arcoCorazon'); if (n === 1031) return F('brujas', '¡Feliz Halloween!', 200, 'calabaza');
  if (av && av.getDate() === h.getDate() && ahora() > +av + 20 * 864e5) { const m = (a - av.getFullYear()) * 12 + h.getMonth() - av.getMonth(); return F('aniv', `¡Hoy cumplen ${m} ${m > 1 ? 'meses' : 'mes'} juntos!`, 100, null, { mes: 1 }); }
  for (const d of perros()) { const c = new Date(d.nacio), m = (a - c.getFullYear()) * 12 + h.getMonth() - c.getMonth(); if (c.getDate() === h.getDate() && m > 0) return F('cumple', `¡${d.nombre} cumple ${m} ${m > 1 ? 'meses' : 'mes'} en casa!`, 100, null, { mes: 1, de: d.id }); }
  return null;
}
export const hayRegaloFiesta = () => { const f = fiesta(); return f && !S.datos['rf:' + yo()]?.includes(f.clave) ? f : null; };
export function abrirRegaloFiesta() { const f = hayRegaloFiesta(); if (!f) return; const inv = S.datos.inv || {}; guardar({ ['rf:' + yo()]: [...(S.datos['rf:' + yo()] || []), f.clave].slice(-12), ...(f.r ? { inv: { ...inv, [f.r]: (inv[f.r] || 0) + 1 } } : {}) }, f.p); return f; }

/* ---------- decoración ---------- */
let G = null, ya = '', luces = [], globos = [], fu = 0; const COL = ['#ff5a5a', '#ffd34e', '#4fc3f7', '#7be07b', '#ff8fd0'];
const corazon = (e, c, x, y, z) => { const s = new T.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.7, .1, -.9, 1.2, 0, .45); s.bezierCurveTo(.9, 1.2, 1.7, .1, 0, -.9); return { c, g: new T.ExtrudeGeometry(s, { depth: .22, bevelSize: .12, bevelThickness: .12, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -.11).scale(e, e, e).translate(x, y, z) }; };
const regalo = (x, z, e, c, m) => [Ca(e, e * .8, e, c, x, 0, z, { r: .03 }), Ca(e * 1.02, e * .81, e * .18, m, x, 0, z, { r: .01 }), Ca(e * .18, e * .81, e * 1.02, m, x, 0, z, { r: .01 }), Ar(e * .16, e * .05, m, x - e * .14, e * .92, z, { rz: .5 }), Ar(e * .16, e * .05, m, x + e * .14, e * .92, z, { rz: -.5 })];
function cartel(t, c) { const q = document.createElement('canvas'); q.width = 1024; q.height = 150; const g = q.getContext('2d'); g.fillStyle = c; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(512, 44, 1024, 8); g.lineTo(1024, 120); g.quadraticCurveTo(512, 156, 0, 120); g.fill(); g.fillStyle = '#fff'; g.font = '800 62px Grandstander,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 82, 960); const x = new T.CanvasTexture(q); x.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(4.6, .67), new T.MeshBasicMaterial({ map: x, transparent: true, side: T.DoubleSide })); m.raycast = () => {}; return m; }
const guirnalda = (x0, z0, x1, z1, n, y = .95) => { for (let i = 0; i <= n; i++) { const k = i / n, s = brillo(COL[i % 5], .34), b = malla([Es(.05, COL[i % 5])], false); s.position.set(x0 + (x1 - x0) * k, y - Math.abs(Math.sin(k * PI * n / 5)) * .2, z0 + (z1 - z0) * k); b.position.copy(s.position); s.i = i; luces.push(s); G.add(s, b); } };
const globo = (x, z, c, h = 1.7) => { const g = new T.Group(); g.add(malla([Es(.26, c, 0, h, 0, { s: [1, 1.18, 1] }), Ci(.05, .001, .06, c, 0, h - .34), Ci(.006, .006, h - .3, '#ffffff', 0, 0)])); g.position.set(x, 0, z); g.i = globos.length; globos.push(g); G.add(g); };
export function decorarFiesta() {
  const f = fiesta(), k = f ? f.clave + f.t : ''; if (k === ya) return; ya = k; if (G) { G.removeFromParent(); G = null; } luces = []; globos = []; if (!f) return; G = new T.Group(); W.afuera.add(G); const p = [], q = f.k;
  if (q === 'navidad' || q === 'anio') {
    guirnalda(-6, 13.32, -1, 13.32, 15); guirnalda(1, 13.32, 6, 13.32, 15); guirnalda(-6.3, 6.4, -6.3, 13.2, 20);
    const X = -4.2, Z = 15.4; p.push(Ci(.16, .2, .5, '#7a4a2e', X, 0, Z)); for (let i = 0; i < 5; i++) p.push(Ci(.02 + (4 - i) * .1, 1.35 - i * .22, .95, i % 2 ? '#2f8a4e' : '#38995a', X, .4 + i * .58, Z, { n: 14 })); for (let i = 0; i < 34; i++) { const y = .6 + i * .083, r = 1.28 * (1 - i / 38), a = i * 2.4; p.push(Es(.085, COL[i % 5], X + Math.sin(a) * r, y, Z + Math.cos(a) * r)); if (i % 2) { const s = brillo('#ffe9a0', .4); s.position.set(X + Math.sin(a + 1) * r, y + .1, Z + Math.cos(a + 1) * r); s.i = i; luces.push(s); G.add(s); } }
    p.push(Es(.17, '#ffd34e', X, 3.72, Z), ...[0, 1, 2, 3, 4].map(i => Ci(.001, .07, .26, '#ffd34e', X + Math.sin(i * 1.257) * .16, 3.6 + Math.cos(i * 1.257) * .16, Z, { rz: -i * 1.257 })), ...regalo(-5.6, 15.7, .5, '#e8483f', '#fff'), ...regalo(-5.1, 16.3, .38, '#4fa3d8', '#ffd34e'), ...regalo(-3, 16.1, .55, '#38995a', '#e8483f'));
  }
  if (q === 'cumple' || q === 'anio') { [-5.8, -4.4, -2.6, 2.6, 4.4, 5.8].forEach((x, i) => { globo(x, 13.45, COL[i % 5]); globo(x + .3, 13.5, COL[(i + 2) % 5], 1.35); }); }
  if (q === 'cumple') { const X = 3.8, Z = 15.2; p.push(Ci(.7, .7, .06, '#fff', X, .7, Z), Ci(.06, .3, .7, '#fff', X, 0, Z), Ci(.42, .42, .26, '#f7b9c8', X, .76, Z), Ci(.43, .43, .06, '#fff', X, .98, Z), Ci(.27, .27, .22, '#fff3d6', X, 1.02, Z), ...[0, 1, 2, 3, 4].map(i => Ci(.02, .02, .16, COL[i], X + Math.sin(i * 1.257) * .16, 1.24, Z + Math.cos(i * 1.257) * .16))); [0, 1, 2, 3, 4].forEach(i => { const s = brillo('#ffcf6a', .3); s.position.set(X + Math.sin(i * 1.257) * .16, 1.46, Z + Math.cos(i * 1.257) * .16); s.i = i; luces.push(s); G.add(s); }); p.push(...regalo(5, 15.6, .5, '#a98bd0', '#ffd34e')); }
  if (q === 'aniv' || q === 'amor') { for (let i = 0; i < 13; i++) { const a = PI * i / 12; p.push(Es(.2, ['#ff6f86', '#ffb3c1', '#fff'][i % 3], Math.cos(a) * 1.35, Math.sin(a) * 2.5 + .1, 13.6)); } p.push(corazon(.42, '#ee3f5c', 0, 3.05, 13.65)); [-5.6, -3.6, 3.6, 5.6].forEach((x, i) => { const g = new T.Group(); g.add(malla([corazon(.26, i % 2 ? '#ff8fa8' : '#ee3f5c', 0, 1.7, 0), Ci(.006, .006, 1.45, '#fff')])); g.position.set(x, 0, 13.5); g.i = i; globos.push(g); G.add(g); }); guirnalda(-6, 13.32, -1.3, 13.32, 14); guirnalda(1.3, 13.32, 6, 13.32, 14); }
  if (q === 'brujas') for (const [x, z, e] of [[-1.3, 14, 1], [1.3, 14.1, .8], [-4.4, 14.4, 1.3], [4.6, 14.3, 1.1]]) { p.push(...[0, 1, 2, 3, 4, 5].map(i => Es(.24 * e, i % 2 ? '#ff8a2b' : '#f07818', x + Math.sin(i * 1.047) * .13 * e, .25 * e, z + Math.cos(i * 1.047) * .13 * e, { s: [1, 1.05, 1] })), Ci(.03, .05, .16 * e, '#4f7a3a', x, .46 * e, z)); const s = brillo('#ffb03a', 1.1 * e); s.position.set(x, .28 * e, z + .32 * e); s.i = x; luces.push(s); G.add(s, Object.assign(malla([-1, 1].map(a => Ci(.001, .055 * e, .08 * e, '#fff0a0', x + a * .11 * e, .27 * e, z + .36 * e, { n: 3 })).concat(Cp(.022 * e, .16 * e, '#fff0a0', x, .16 * e, z + .37 * e, { rz: PI / 2 })), false), {})); }
  if (p.length) G.add(malla(p)); if (q !== 'navidad') { const c = cartel(f.t, { cumple: '#4a76d8', brujas: '#5b3a86' }[q] || '#e0486a'); c.position.set(0, q === 'aniv' || q === 'amor' ? 1.35 : 2.15, q === 'aniv' || q === 'amor' ? 13.5 : 13.7); if (q !== 'aniv' && q !== 'amor') G.add(malla([-2.35, 2.35].map(x => Ci(.045, .055, 2.6, '#fffaf0', x, 0, 13.7)))); else c.scale.setScalar(.56); G.add(c); }
}
const artificio = (x, y, z) => { for (let i = 0; i < 2; i++) soltar('estrella', x, y, z, 16, { d: .1, vx: 7, vy: .6, g: 1.5, e: .4, dura: 1.6 }); };
let lt = 0; export function moverFiesta(dt, t) {
  if ((lt += dt) > 20 || !lt || ya === '') { if (lt > 20) lt = .001; decorarFiesta(); } if (!G) return; luces.forEach(s => s.material.opacity = (.25 + W.noche * .75) * (.55 + .45 * Math.sin(t * 2.4 + s.i * 1.9))); globos.forEach(g => { g.rotation.z = Math.sin(t * .9 + g.i) * .09; g.rotation.x = Math.cos(t * .7 + g.i * 2) * .06; });
  const f = fiesta(); if (f && /anio|aniv|cumple/.test(f.k) && W.noche > .5 && !W.v.alto && !W.fuera.lugar && (fu -= dt) < 0) { fu = 1.3 + Math.random() * 2; artificio(Math.random() * 20 - 10, 6 + Math.random() * 3, -8 - Math.random() * 6); }
}
al('cambio', ks => { if (ks.some(k => k === 'fe' || k.startsWith('p:'))) decorarFiesta(); });
