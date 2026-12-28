// Lo que vive en la casa: muebles, perros y personas, siempre siguiendo los datos compartidos.
import * as T from 'three';
import * as W from './mundo.js';
import { MUEBLES, COLORES } from './muebles.js';
import { Perro, Persona, soltar, RAZAS } from './seres.js';
import { S, red, al, avisar, emitir, guardar, ahora, uid, verFoto } from './red.js';
import { halos, rayoSol, huella, hayNieve, moverClima } from './clima.js';
import { moverFiesta } from './fiestas.js';
import { valor, animo, perros as losPerros, perro as datoPerro, yo, cuidar, contar, anotar, sumar, jugador, visitantes, conTemas } from './cuidado.js';
import { suena, musica } from './sonido.js';
const { E, unir, matColor } = W, PI = Math.PI;
export const J = { modo: 'casa', perro: null, sel: null, lugar: '' };
export const muebles = new Map(), canes = new Map(), gente = new Map(), cacas = new Map(), capa = new T.Group(); E.add(capa);

/* ---------- muebles ---------- */
const geos = {}, matLuz = new T.MeshBasicMaterial({ vertexColors: true });
const cielo = new T.MeshBasicMaterial({ color: '#fff' }), agua = new T.MeshLambertMaterial({ color: '#8fdcf5', transparent: true, opacity: .32, depthWrite: false });
const tv = document.createElement('canvas'); tv.width = 160; tv.height = 88; const tvT = new T.CanvasTexture(tv); tvT.colorSpace = T.SRGBColorSpace; const tvM = new T.MeshBasicMaterial({ map: tvT }), negro = new T.MeshLambertMaterial({ color: '#15171f' });
const prende = d => d.lz || ['tele', 'fuego', 'disco'].includes(d.an);
export const prendido = (m, def) => m.on ?? (!!def.lz && def.an !== 'fuego');
export const sePrende = t => prende(MUEBLES[t]);
export function armarMueble(tipo, c) {
  const d = MUEBLES[tipo], k = tipo + c; if (!geos[k]) { const p = d.f(COLORES[c] || COLORES[0]); const a = p.filter(x => !x.luz), b = p.filter(x => x.luz); geos[k] = [a.length ? unir(a) : null, b.length ? unir(b) : null]; }
  const g = new T.Group(), [a, b] = geos[k], u = g.userData; if (a) { const m = new T.Mesh(a, matColor); m.castShadow = !d.plano; m.receiveShadow = true; g.add(m); } if (b) { u.luz = new T.Mesh(b, matLuz); g.add(u.luz); }
  if (d.an === 'cielo') { const m = new T.Mesh(new T.PlaneGeometry(1.12, 1.08), cielo); m.position.set(0, -.02, .022); g.add(m); u.sol = 1; }
  if (d.an === 'foto') { u.foto = new T.Mesh(new T.PlaneGeometry(.8, .58), new T.MeshLambertMaterial({ color: '#dfe9e8' })); u.foto.position.z = .068; u.foto.receiveShadow = true; g.add(u.foto); }
  if (d.an === 'tele') { u.tv = new T.Mesh(new T.PlaneGeometry(1.12, .61), negro); u.tv.position.set(0, .43, .027); g.add(u.tv); }
  if (d.an === 'reloj') u.ag = [[.1, .02], [.15, .013]].map(([l, w]) => { const h = new T.Group(); h.add(W.malla([W.Ca(w, l, .008, '#33343f', 0, 0, 0, { r: .003 })], false)); h.position.z = .085; g.add(h); return h; });
  if (d.an === 'disco') { u.disco = W.malla([W.Ci(.15, .15, .012, '#23232b'), W.Ci(.05, .05, .014, '#e8584a'), W.Ca(.02, .002, .1, '#666', .09, .012, 0, { r: .001 })]); u.disco.position.set(-.06, .112, 0); g.add(u.disco); }
  if (d.an === 'fuego') { u.fuego = [0, 1, 2, 3].map(i => { const m = new T.Mesh(new T.ConeGeometry(.08, .34, 7), new T.MeshBasicMaterial({ color: ['#ff7a2f', '#ffb02e', '#ffe070', '#ff9133'][i] })); m.position.set(-.18 + i * .12, (d.fy || .1) + .2, i % 2 * .06); g.add(m); return m; }); }
  if (d.an === 'peces') { const v = new T.Mesh(new T.BoxGeometry(.66, .4, .31), agua); v.position.y = .27; u.peces = [0, 1, 2].map(i => { const f = W.malla([W.Es(.035, ['#ff8a3d', '#f5cf5d', '#a98bd0'][i], 0, 0, 0, { s: [1.5, 1, .5] }), W.Ci(.001, .03, .05, ['#ff8a3d', '#f5cf5d', '#a98bd0'][i], -.08, -.025, 0, { s: [1, 1, .3], })], false); g.add(f); return f; }); g.add(v); }
  return g;
}
const dentro = (m, x, z) => { const d = MUEBLES[m.t], a = m.r % 2; return Math.abs(x - m.x) < (a ? d.d : d.w) / 2 && Math.abs(z - m.z) < (a ? d.w : d.d) / 2; };
export const apoyo = (m, sin) => { let y = 0; if (MUEBLES[m.t].mini) for (const [id, q] of muebles) if (id !== sin && q.def.top && !q.def.mini && dentro(q.d, m.x, m.z)) y = Math.max(y, q.def.top); return y; };
const cargarFoto = async (o, id) => { const src = await verFoto(id); if (!src || o.g.userData.foto.userData.fid === id) return; const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; const q = o.g.userData.foto; q.userData.fid = id; q.material.dispose(); q.material = new T.MeshLambertMaterial({ map: t }); }; i.src = src; };
export function ubicar(o, m = o.d) {
  const g = o.g, d = o.def;
  if (d.pared) { const mu = W.muroDe(m.k, m.l), [nx, nz, r] = W.LADOS[m.l], c = W.CUARTOS[m.k], en = m.l === 'n' ? c.z0 : m.l === 's' ? c.z1 : m.l === 'o' ? c.x0 : c.x1; g.position.set(nx ? en + nx * .085 : m.u, m.y, nx ? m.u : en + nz * .085); g.rotation.y = r; if (mu) { mu.deco ??= mu.g.add(new T.Group()).children.at(-1); mu.deco.add(g); } const u = g.userData; if (u.sol && u.solY !== m.y) { u.rayo?.removeFromParent(); u.solY = m.y; u.rayo = rayoSol(m.y); g.add(u.rayo); } if (u.foto && m.foto) cargarFoto(o, m.foto); }
  else { if (g.parent !== capa) capa.add(g); g.position.set(m.x, (d.plano ? .022 + ((m.x * 7 + m.z * 3) % 1 + 1) % 1 * .002 : .02) + apoyo(m, o.id), m.z); g.rotation.y = m.r * PI / 2; }
}
function ponerMueble(id, m) {
  let o = muebles.get(id); const def = m && MUEBLES[m.t];
  if (!def || (def.pared && !W.muroDe(m.k, m.l))) { if (o) { o.g.parent?.remove(o.g); muebles.delete(id); } return; }
  if (!o || o.d.t !== m.t || o.d.c !== m.c) { o?.g.parent?.remove(o.g); const g = armarMueble(m.t, m.c); g.traverse(q => q.userData.mueble = id); o = { id, g, def }; if (m.t === 'escalera') W.escalera.abajo = null; if (muebles.size > 5 || J.listo) o.nace = 0; muebles.set(id, o); }
  o.d = m; ubicar(o); const b = prendido(m, def), u = o.g.userData; if (u.luz) u.luz.material = b ? matLuz : matColor; if (u.tv) u.tv.material = b ? tvM : negro; if (u.fuego) u.fuego.forEach(f => f.visible = b);
}
let sucio = true; export const reocupar = () => sucio = true;
function terreno() {
  sucio = false; for (const o of muebles.values()) if (o.d.t === 'escalera') { const r = o.d.r * PI / 2; W.escalera.abajo = [o.d.x + Math.sin(r) * 1.5, o.d.z + Math.cos(r) * 1.5]; W.escalera.id = o.id; }
  W.ocupar([...muebles.values()].filter(o => !o.def.pared && !o.def.plano && !o.def.mini).map(o => ({ x: o.d.x, z: o.d.z, w: o.def.w - .2, d: o.def.d - .2, r: o.d.r * PI / 2 }))); for (const o of muebles.values()) if (o.def.mini) ubicar(o);
}
export const sed = m => MUEBLES[m.t].riego ? Math.min(1, Math.max(0, (ahora() - (m.agua || ahora())) / 36e5 - 20) / 28) : 0;
export function regar(id) {
  const m = S.datos['m:' + id], o = muebles.get(id), p = new T.Vector3(); o.g.getWorldPosition(p); suena('regar'); soltar('gota', p.x, p.y + 1.1, p.z, 9, { vy: -.9, d: .15, dura: .8, e: .13 });
  const falta = !m.agua || ahora() - m.agua > 4 * 36e5; guardar({ ['m:' + id]: { ...m, agua: ahora() }, ...(falta ? contar('regar') : {}) }, falta ? 4 : 0); return falta;
}
export function alternar(id) { const m = S.datos['m:' + id], b = !prendido(m, MUEBLES[m.t]); guardar({ ['m:' + id]: { ...m, on: b } }); suena('toque'); if (MUEBLES[m.t].an === 'disco') musica(b); return b; }

/* ---------- perros ---------- */
export const suena3 = (n, id) => { const q = canes.get(id)?.q; suena(n, q ? 1.55 - q.e * .55 + (q.p < .2 ? .25 : 0) : 1); };
const buscar = (...t) => { for (const k of t) for (const o of muebles.values()) if (o.d.t === k) return o; };
const cabeza = p => { const v = new T.Vector3(); p.cabeza.getWorldPosition(v); return v; };
const plato = W.malla([W.Ci(.12, .16, .08, '#e8695c'), W.Ci(.105, .105, .02, '#9a6238', 0, .065)]); plato.visible = false; E.add(plato);
export const corazones = (p, n = 4) => { const c = cabeza(p); soltar('corazon', c.x, c.y + .15, c.z, n); };
async function servir(p, pose, son) {
  const o = buscar('platos'); let ok;
  if (o) { const r = o.d.r * PI / 2, lado = pose === 'come' ? -.15 : .15, bx = o.d.x + Math.cos(r) * lado, bz = o.d.z - Math.sin(r) * lado; let mj = null; for (const a of [0, PI, PI / 2, -PI / 2]) { const L = p.q.l / 2 + .52, x = bx + Math.sin(r + a) * L, z = bz + Math.cos(r + a) * L; if (W.estaLibre(x, z) && W.cuartoEn(x, z) === W.cuartoEn(o.d.x, o.d.z)) { mj = [x, z]; break; } } ok = await p.ir(...(mj || [bx, bz]), 2.6); if (ok) p.mirar(bx, bz); }
  else { const [x, z] = W.lugarLibre(W.cuartoEn(p.x, p.z) || 'cocina'); plato.position.set(x, .02, z); plato.visible = true; ok = await p.ir(x, z - p.q.l / 2 - .5, 2.6); p.mirar(x, z); }
  if (!ok) return false; await p.hacer('parado', .3); suena(son); const r = await p.hacer(pose, 3); plato.visible = false; return r;
}
/** Trepa a un sillón o una cama y se acomoda. */
async function subirA(p, id) { const o = muebles.get(id); if (!o) return false; const r = o.d.r * PI / 2, L = o.def.d / 2 + .3; if (!await p.ir(o.d.x + Math.sin(r) * L, o.d.z + Math.cos(r) * L, 1.6)) return false; const tk = p.tok; p.mirar(o.d.x, o.d.z); await p.hacer('dosPatas', .45); if (p.tok !== tk) return false; const w = Math.max(0, o.def.w / 2 - .5) * (p.id.charCodeAt(1) % 2 ? 1 : -1); p.ponerEn(o.d.x + Math.cos(r) * w + Math.sin(r) * .12, o.d.z - Math.sin(r) * w + Math.cos(r) * .12); p.quieto = r + .5; p.subir = o.def.seat; return true; }
export const camasDe = () => [...muebles.values()].filter(o => o.def.seat && o.def.seat > .3 && o.def.w >= .95 && !W.esAlto(o.d.z) && o.def.c !== 'jardin' && o.def.c !== 'raros');
const ACC = {
  async ir(p, { x, z, v, fin }) { if (await p.ir(x, z, v || 1.2) && fin) p.hacer(fin, 5 + p.q.e * 3); },
  async pose(p, { q, s }) { if (q === 'ladra') suena3('ladrido', p.id); p.hacer(q, s || 4); },
  async comer(p) { if (await servir(p, 'come', 'comer')) { corazones(p); p.hacer('sentado', 4); } },
  async beber(p) { if (await servir(p, 'come', 'beber')) { corazones(p, 2); p.hacer('sentado', 3); } },
  async mimo(p) { p.hacer('mimo', 2.6); corazones(p, 3); suena('mimo'); },
  async truco(p, { q }) { if (q === 'ladra') suena3('ladrido', p.id); await p.hacer(q, { rueda: 1.6, muerto: 3, ladra: 1.2 }[q] || 2.6); corazones(p, 3); },
  async sofa(p, { m, q, s }) { if (await subirA(p, m)) await p.hacer(q || 'echado', s || 12); },
  async nadar(p) { if (!await p.ir(6.5, 9.6, 2.6)) return; await p.hacer('juego', .6); const tk = p.tok; p.subir = -.13; for (let i = 0; i < 7; i++) { const a = i * .9 + PI, x = 9.3 + Math.sin(a) * 1.5, z = 9.6 + Math.cos(a) * 1.25; p.nado = { x, z }; if (!i) { suena('agua'); soltar('gota', 7.4, .3, 9.6, 14, { vy: 2, g: 5, d: .4, e: .14 }); } await p.hacer('nada', 1.1); if (p.tok !== tk) return p.nado = null; } p.nado = { x: 6.5, z: 9.6 }; await p.hacer('nada', 1); p.nado = null; if (p.tok !== tk) return; p.subir = 0; suena('sacudir'); soltar('gota', p.x, .6, p.z, 18, { vx: 4, vy: 1.4, g: 4, e: .12 }); await p.hacer('sacude', 1.1); corazones(p, 3); },
  async escarbar(p, { x, z }) { if (await p.ir(x, z, 3.2)) { suena('sacudir'); soltar('mosca', p.x, .2, p.z, 3, { e: .16 }); await p.hacer('escarba', 1.6); } },
  async dormir(p, { m } = {}) { if (m && muebles.has(m)) { if (await subirA(p, m) && datoPerro(p.id)?.dormido) p.hacer('duerme', 1e9); return; } const o = buscar('camita', 'alfombra', 'circular'); if (o) await p.ir(o.d.x, o.d.z, 1.3); if (datoPerro(p.id)?.dormido) p.hacer('duerme', 1e9); },
  async despertar(p) { p.hacer('sacude', .7); },
  async correr(p, { otro }) { const o = canes.get(otro); if (!o) return; p.hacer('juego', 1); suena3('ladrido', p.id); await o.hacer('juego', 1.1); const tk = ++p.tok; for (let i = 0; i < 3 && p.tok === tk; i++) { const [x, z] = W.lugarLibre(i ? 'jardin' : W.cuartoEn(p.x, p.z) || 'jardin', p.lugar); o.ir(x, z, 3.4); await new Promise(r => setTimeout(r, 260)); await p.ir(x, z, 3.4); } corazones(p, 2); },
  async saludar(p, { x, z }) { suena3('ladrido', p.id); if (await p.ir(x, z, 3.3)) { corazones(p, 5); await p.hacer('juego', 1.4); p.hacer('sentado', 3); } },
};
/** Hace una acción con un perro acá y en el otro dispositivo. */
export function accion(id, tipo, a = {}, propio = true) { const p = canes.get(id); if (!p || !ACC[tipo]) return; if (propio) emitir('acc', { id, tipo, a, x: p.x, z: p.z }); p.cortar(); p.libre = performance.now() / 1000 + 5 + Math.random() * 7; return ACC[tipo](p, a); }
function sincPerros() {
  const ds = losPerros(); for (const [id, p] of canes) if (!ds.some(d => d.id === id)) { E.remove(p.g); canes.delete(id); }
  for (const d of ds) { let p = canes.get(d.id); if (!p) { p = new Perro(d); const o = d.dormido && buscar('camita'), [x, z] = o ? [o.d.x, o.d.z] : W.lugarLibre('living'); p.ponerEn(x, z, Math.random() * 6); p.libre = performance.now() / 1000 + 3; const t = new T.Mesh(new T.SphereGeometry(.55, 8, 6)); t.position.y = .4; t.visible = false; t.userData.perro = p; p.g.add(t); E.add(p.g); canes.set(d.id, p); if (d.dormido) p.hacer('duerme', 1e9); }
    p.armar(d); if (d.dormido && !p.dorm) { p.dorm = 1; } if (!d.dormido && p.dorm) { p.dorm = 0; if (p.pose === 'duerme') accion(d.id, 'despertar', {}, false); } }
  for (const p of canes.values()) if (p.dorm == null) p.dorm = 0;
  if (!canes.has(J.perro)) J.perro = ds[0]?.id || null;
}
/* el dispositivo que manda decide los paseítos espontáneos */
export const anfitrion = () => { const m = yo(); return ![...gente.values()].some(p => p.pid !== m && p.pid < m && !visitantes[p.pid]); };
function pensar(t) {
  if (red.visita || !anfitrion() || !J.listo) return;
  for (const [id, p] of canes) {
    const d = datoPerro(id); if (!d) continue;
    if (d.dormido) { if (valor(d, 'energia') >= 100) cuidar(id, {}, { extra: { dormido: 0, s: { ...d.s, energia: [100, ahora()] } } }); else if (p.pose !== 'duerme' && !p.ruta.length && p.dura <= 0) accion(id, 'dormir', {}, false); continue; }
    if (valor(d, 'paseo') <= 0 && !p.ocupado && !p.lugar && !W.esAlto(p.z) && !p.nado) { guardar({ ['c:' + uid()]: { x: p.x - Math.sin(p.rumbo) * .5, z: p.z - Math.cos(p.rumbo) * .5, k: Math.random() < .5 ? 'pis' : 'caca' }, ['p:' + id]: { ...d, s: { ...d.s, paseo: [45, ahora()] } } }); }
    if (t < p.libre || p.ruta.length || p.ocupado) continue; p.libre = t + 6 + Math.random() * 9; const r = Math.random(), a = animo(d);
    if (p.lugar) { const [x, z] = W.lugarLibre(null, p.lugar), o = [...canes].find(([k, q]) => k !== id && q.lugar === p.lugar && !q.ocupado); r < .3 && o ? accion(id, 'correr', { otro: o[0] }) : accion(id, 'ir', { x, z, v: 2.6, fin: r > .7 ? 'juego' : null }); p.libre = t + 4 + Math.random() * 4; continue; }
    if (r < .1) { const cs = camasDe(), o = cs[Math.random() * cs.length | 0]; if (o) { accion(id, 'sofa', { m: o.id, q: Math.random() < .5 ? 'duerme' : 'echado', s: 14 }); p.libre = t + 26; continue; } }
    if (r < .16 && W.amp.pileta && !W.clima.lluvia.value && !hayNieve()) { accion(id, 'nadar', {}); p.libre = t + 20; continue; }
    if (r < .5) { const ks = W.abiertos().filter(k => !W.CUARTOS[k].alto || Math.random() < .35).filter(k => W.clima.lluvia.value < .5 || !W.CUARTOS[k].aire), [x, z] = W.lugarLibre(ks[Math.random() * ks.length | 0]); accion(id, 'ir', { x, z, v: a > .6 ? 1.5 : .9, fin: Math.random() < .5 ? 'sentado' : null }); }
    else if (r < .66) accion(id, 'pose', { q: 'sentado', s: 7 }); else if (r < .8) accion(id, 'pose', { q: 'echado', s: 9 }); else if (r < .86) accion(id, 'pose', { q: 'ladra', s: 1 });
    else if (canes.size > 1 && a > .4) { const o = [...canes.keys()].find(q => q !== id); if (!datoPerro(o).dormido && !canes.get(o).ocupado) accion(id, 'correr', { otro: o }); }
  }
}
function ponerCaca(k, d) { const o = cacas.get(k); if (!d) { if (o) { E.remove(o); cacas.delete(k); } return; } if (o) return; const g = d.k === 'pis' ? W.malla([W.Ci(.26, .28, .012, '#f3e07a', 0, 0, 0, { s: [1.2, 1, .9] }), W.Ci(.12, .13, .012, '#f3e07a', .3, 0, .12)]) : W.malla([W.Es(.11, '#7a4d2c', 0, .05, 0, { s: [1, .55, 1] }), W.Es(.08, '#865634', 0, .12, 0, { s: [1, .6, 1] }), W.Es(.045, '#8f5e3a', .01, .18, 0)]); g.position.set(d.x, .025, d.z); const t = new T.Mesh(new T.SphereGeometry(.4, 8, 6)); t.visible = false; g.add(t); g.traverse(m => m.userData.caca = k); E.add(g); cacas.set(k, g); }

/* ---------- personas ---------- */
export const miPersona = () => gente.get(yo());
export function ponerPersona(pid, x = -2.7, z = 7.4) { const d = jugador(pid); if (!d) return; let p = gente.get(pid); if (!p) { p = new Persona(d.av || {}); p.pid = pid; p.ponerEn(x, z, PI); gente.set(pid, p); E.add(p.g); avisarGente(); } p.armar(d.av || {}); p.visto = performance.now(); return p; }
let avisarGente = () => {}; export const alCambiarGente = f => avisarGente = f;
export function moverme(x, z, o = {}) { const p = miPersona(); if (!p) return Promise.resolve(false); p.sentada = null; emitir('yo', { pid: yo(), x: p.x, z: p.z, l: J.lugar, a: [x, z], o }); return moverPersona(p, x, z, o); }
async function moverPersona(p, x, z, o) {
  p.cortar(); p.flota = 0; if (p.enAsiento) { p.enAsiento = 0; }
  if (!await p.ir(x, z, o.v || 2.1)) return false;
  const m = o.m && muebles.get(o.m); if (o.nada) { p.g.position.set(9.3, 0, 9.6); p.asiento = .3; p.enAsiento = 1; p.flota = 1; suena('agua'); soltar('gota', 9.3, .3, 9.6, 16, { vy: 2, g: 5, d: .6, e: .14 }); return p.hacer('sentado', 1e9); } if (o.asiento) { const [ax, az, ar, ay] = o.asiento; p.g.position.set(ax, 0, az); p.quieto = ar; p.asiento = ay; p.enAsiento = 1; p.hacer('sentado', 1e9); p.quieto = ar; return true; }
  if (m?.def.seat) { const w = Math.max(0, m.def.w / 2 - .45), r = m.d.r * PI / 2, u = Math.max(-w, Math.min(w, o.u || 0)); p.g.position.set(m.d.x + Math.cos(r) * u + Math.sin(r) * .12, 0, m.d.z - Math.sin(r) * u + Math.cos(r) * .12); p.quieto = r; p.asiento = m.def.seat; p.enAsiento = 1; p.hacer('sentado', 1e9); p.quieto = r; }
  if (o.mira) p.mirar(...o.mira); if (o.pose) p.hacer(o.pose, o.s || 2.5).then(() => {}), o.mira && p.mirar(...o.mira); return true;
}
export function gesto(q, seg = 2.6) { const p = miPersona(); if (!p) return; emitir('gesto', { pid: yo(), q, seg, x: p.x, z: p.z }); mostrarGesto(p, q, seg); }
function mostrarGesto(p, q, seg) { p.cortar(); p.enAsiento = 0; const { x, z } = p; if (q === 'corazon') { soltar('corazon', x, 1.5, z, 7, { vy: .9 }); suena('mimo'); return p.hacer('saluda', 1.4); } if (q === 'baila') soltar('nota', x, 1.4, z, 5); p.hacer(q, seg); }
export async function abrazar(pid) {
  const o = gente.get(pid), p = miPersona(); if (!o || !p) return; if (!await moverme(o.x + (p.x > o.x ? .75 : -.75), o.z)) return;
  emitir('abrazo', { a: yo(), b: pid }); hacerAbrazo(yo(), pid); guardar({ ...anotar(`abrazó a ${jugador(pid).n}`), ...sumar('abrazo') });
}
function hacerAbrazo(a, b) { const p = gente.get(a), o = gente.get(b); if (!p || !o) return; o.cortar(); const x = (p.x + o.x) / 2, z = (p.z + o.z) / 2, dx = p.x < o.x ? -1 : 1; p.ponerEn(x + dx * .23, z); o.ponerEn(x - dx * .23, z); p.hacer('abraza', 3.2); o.hacer('abraza', 3.2); p.mirar(o.x, o.z); o.mirar(p.x, p.z); soltar('corazon', x, 1.4, z, 14, { vy: .8, d: .4 }); suena('nivel'); }
export const latido = () => { const p = miPersona(); if (p && !document.hidden) emitir('yo', { pid: yo(), x: p.x, z: p.z, l: J.lugar, ps: misPerros() }); };
/* perros que saqué yo */
export const misPerros = () => J.lugar ? (J.van || []).filter(k => canes.get(k)?.lugar === J.lugar) : [];
export function llevar(p, lugar) { if ((p.lugar || '') === lugar) return; p.cortar(); p.lugar = lugar; p.nado = null; if (p.g.position.y) p.g.position.y = 0; p.subir = null; if (lugar) { const [x, z] = lugar === 'plaza' ? [1, 6] : [1, 4]; p.ponerEn(x + Math.random() * 2 - 1, z + Math.random(), PI); } else { const [x, z] = W.lugarLibre('jardin'); p.ponerEn(x, z, 0); } }

/* ---------- mensajes del otro dispositivo ---------- */
al('msj', m => {
  if (m.t === 'yo' && m.pid !== yo()) { const lu = m.l === 'plaza' || m.l === 'playa' ? m.l : ''; const nuevo = !gente.has(m.pid), p = ponerPersona(m.pid, m.x, m.z); if (!p) return; if ((p.lugar || '') !== lu) { p.cortar(); p.lugar = lu; p.enAsiento = 0; p.ponerEn(m.x, m.z); avisar('mudanza', m.pid); } if (Array.isArray(m.ps) && !visitantes[m.pid]) { m.ps.forEach(id => { const q = canes.get(id); if (q && q.ocupado !== 'yo' && !(q.lugar && q.lugar === J.lugar)) llevar(q, lu); }); p.ps = m.ps; } if (nuevo) { latido(); if (anfitrion()) emitir('donde', { ps: [...canes].map(([id, q]) => [id, q.x, q.z]) }); } if (m.a) moverPersona(p, m.a[0], m.a[1], m.o || {}); else if (!p.ruta.length && !p.enAsiento && Math.hypot(p.x - m.x, p.z - m.z) > 1.5) p.ponerEn(m.x, m.z); }
  if (m.t === 'chau') irse(m.pid);
  if (m.t === 'acc') { const p = canes.get(m.id); if (p && p.ocupado !== 'yo') { if (Math.hypot(p.x - m.x, p.z - m.z) > .8) p.ponerEn(m.x, m.z); accion(m.id, m.tipo, m.a, false); } }
  if (m.t === 'donde') m.ps.forEach(([id, x, z]) => { const p = canes.get(id); if (p && !p.ruta.length && !p.ocupado) p.ponerEn(x, z); });
  if (m.t === 'gesto') { const p = gente.get(m.pid); if (p) mostrarGesto(p, m.q, m.seg); }
  if (m.t === 'abrazo') hacerAbrazo(m.a, m.b);
  if (m.t === 'ocupa') { const p = canes.get(m.id); if (p) { p.ocupado = m.b ? 'otro' : null; if (m.b) { p.cortar(); if (m.x != null) p.ponerEn(m.x, m.z); if (m.q) p.hacer(m.q, 1e9); } else p.hacer('sacude', .8); } }
});
/* perros sin nadie que los cuide afuera vuelven solos */
const volverSolos = () => { for (const p of canes.values()) if (p.lugar && p.ocupado !== 'yo' && ![...gente.values()].some(q => q.lugar === p.lugar && !visitantes[q.pid]) && J.lugar !== p.lugar) llevar(p, ''); };
export function irse(pid) { const p = gente.get(pid); if (p) { E.remove(p.g); gente.delete(pid); avisarGente(); } p?.perros?.forEach(q => { E.remove(q.g); invitados.delete(q); }); if (visitantes[pid]) delete visitantes[pid]; volverSolos(); }
/* ---------- visitas: gente de otra casa, con sus perros. Los datos se recortan porque vienen de afuera ---------- */
const invitados = new Set(), num = (v, a, b) => Math.max(a, Math.min(b, +v || 0)), tx = (v, n) => String(v ?? '').slice(0, n), colr = v => /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
al('visita', m => {
  if (!m || !/^v-[a-z0-9]{8,24}$/.test(m.pid) || (m.pid === yo() && !m.propia)) return; if (m.t === 'chau') return irse(m.pid); if (!visitantes[m.pid] && Object.keys(visitantes).length >= 6) return;
  const av = m.av || {}, nuevo = !visitantes[m.pid]; visitantes[m.pid] = { n: tx(m.n, 16) || 'Visita', av: { corte: tx(av.corte, 10), piel: colr(av.piel), pelo: colr(av.pelo), ropa: colr(av.ropa), pantalon: colr(av.pantalon), calz: colr(av.calz), acol: colr(av.acol), ...Object.fromEntries(['prenda', 'abajo', 'pies', 'cabeza', 'cara', 'extra'].map(k => [k, tx(av[k], 12)])) } }; const x = num(m.x, -20, 20), z = num(m.z, -50, 20), p = ponerPersona(m.pid, x, z); if (!p) return;
  if (nuevo) { if (!m.propia) avisar('aviso', `${visitantes[m.pid].n} vino de visita`); suena('nivel'); latido(); if (anfitrion() && !red.visita) emitir('donde', { ps: [...canes].map(([id, q]) => [id, q.x, q.z]) }); p.perros = (Array.isArray(m.ps) ? m.ps : []).slice(0, 2).map((d, i) => { const r = d?.ropa || {}, q = new Perro({ id: m.pid + i, raza: RAZAS[d?.raza] ? d.raza : 'callejero', nombre: tx(d?.nombre, 14), collar: colr(d?.collar), corte: tx(d?.corte, 12), tinte: colr(d?.tinte), xp: num(d?.xp, 0, 1e6), ropa: Object.fromEntries(['cuello', 'cabeza', 'ojos', 'lomo'].map(k => [k, tx(r[k], 12)])) }); q.feliz = .9; q.ensuciar(0); q.ponerEn(x + i - .5, z + .6, 0); q.libre = 0; E.add(q.g); invitados.add(q); q.ama = p; return q; }); }
  if (m.t === 'mimo' && canes.has(m.id) && !datoPerro(m.id)?.dormido && !canes.get(m.id).ocupado) return accion(m.id, 'mimo', {}, false);
  if (m.t === 'gesto' && /^(saluda|corazon|baila)$/.test(m.q)) return mostrarGesto(p, m.q, num(m.seg, 1, 6)); if (Array.isArray(m.a)) { const o = m.o || {}; moverPersona(p, num(m.a[0], -20, 20), num(m.a[1], -50, 20), { m: tx(o.m, 20), u: num(o.u, -3, 3), nada: !!o.nada }); } else if (!p.ruta.length && !p.enAsiento && Math.hypot(p.x - x, p.z - z) > 1.5) p.ponerEn(x, z);
});
al('cambio', ks => {
  let m = false, p = false; for (const k of ks) { const d = S.datos[k]; if (k.startsWith('m:')) { ponerMueble(k.slice(2), d); m = true; } else if (k.startsWith('p:')) p = true; else if (k.startsWith('w:')) W.decorarCuarto(k.slice(2), d); else if (k.startsWith('c:')) ponerCaca(k, d); else if (k === 'amp') W.ampliar({ piso: !!d?.piso, pileta: !!d?.pileta }), sucio = true, avisar('ampliada'); else if (k.startsWith('j:') && gente.has(k.slice(2))) d ? gente.get(k.slice(2)).armar(d.av || {}) : irse(k.slice(2)); }
  if (m) { sucio = true; terreno(); } if (p) sincPerros();
});

/* ---------- por cuadro ---------- */
let tp = 0, tt = 0; const g2 = tv.getContext('2d');
function tele(t) { const g = g2, w = 160, h = 88, e = Math.floor(t / 9) % 3; g.fillStyle = ['#8fd3f0', '#f7b267', '#30406e'][e]; g.fillRect(0, 0, w, h); g.fillStyle = ['#7cc25b', '#d9764a', '#f4f6ff'][e]; g.fillRect(0, 66, w, 22); g.fillStyle = '#fff5c2'; g.beginPath(); g.arc(130, 20, 9, 0, 7); g.fill(); const x = (t * 46) % 210 - 30, y = 56 - Math.abs(Math.sin(t * 8)) * 7; g.fillStyle = ['#8a5a37', '#fff', '#c98d57'][e]; g.fillRect(x, y, 26, 11); g.beginPath(); g.arc(x + 28, y - 3, 8, 0, 7); g.fill(); g.fillRect(x + 2, y + 9, 4, 9); g.fillRect(x + 19, y + 9, 4, 9); g.fillRect(x - 5, y - 6, 4, 10); g.fillStyle = '#222'; g.fillRect(x + 30, y - 5, 2, 3); g.fillRect(x + 35, y - 2, 3, 3); g.fillStyle = '#e8584a'; g.beginPath(); g.arc(x + 58, 58 - Math.abs(Math.sin(t * 5)) * 22, 5, 0, 7); g.fill(); tvT.needsUpdate = true; }
export function mover(dt, t) {
  if (sucio) terreno(); const arr = !!W.v.alto, fuera = J.aparte ? 'aparte' : J.lugar; moverClima(dt, t, fuera); if (!fuera) moverFiesta(dt, t); cielo.color.copy(E.background).lerp(new T.Color('#fff'), .25 * (1 - W.noche)); tt += dt; tp += dt; if (tt > .12) { tt = 0; tele(t); } const f = new Date(), ls = [];
  for (const o of muebles.values()) {
    const u = o.g.userData, d = o.def, on = prendido(o.d, d); const aca = !fuera && (d.pared ? !!W.CUARTOS[o.d.k].alto : W.esAlto(o.d.z)) === arr; if (!d.pared) o.g.visible = aca; if (!aca) continue; if (d.an === 'gira') { o.g.children[0].rotation.y = t * .7; } if (d.an === 'nevando' && Math.random() < dt * 3) { const p = o.g.position; soltar('burbuja', p.x, p.y + .22, p.z, 1, { e: .025, d: .06, vy: -.08, vx: .05, dura: 1 }); } if (d.an === 'rocola' && on && Math.random() < dt * 1.4) soltar('nota', o.g.position.x, 1.5, o.g.position.z, 1, { e: .2 }); if (o.nace != null) { o.nace += dt * 3.2; const k = Math.min(1, o.nace); o.g.scale.setScalar(1 + Math.sin(k * PI) * .16 - (1 - k) * .5); if (k === 1) { o.nace = null; o.g.scale.setScalar(1); } }
    if (d.riego && o.nace == null) { const s = o.s ??= sed(o.d); o.g.scale.y = 1 - s * .22; o.g.rotation.x = 0; if (s > .3 && Math.random() < dt * .12) { const p = o.g.position; soltar('gota', p.x, p.y + 1, p.z, 1, { vy: .25, e: .2, dura: 2 }); } }
    if (d.lz && on) { const w = new T.Vector3(d.lz[2] || 0, d.lz[0], d.pared ? .35 : (d.lz[3] || 0)); o.g.localToWorld(w); if (!d.pared || W.muroDe(o.d.k, o.d.l).alta) ls.push({ x: w.x, y: w.y, z: w.z, c: d.an === 'fuego' ? '#ff9a4d' : d.lc ? COLORES[o.d.c] : '#ffd39a', f: d.lz[1] * (d.an === 'fuego' ? .85 + Math.sin(t * 13) * .1 : 1) }); }
    if (u.fuego && on) u.fuego.forEach((m, i) => { m.scale.set(1, .75 + Math.sin(t * 9 + i * 2) * .3, 1); m.rotation.z = Math.sin(t * 6 + i) * .15; }); if (u.disco && on) { u.disco.rotation.y -= dt * 3; if (Math.random() < dt * .9) soltar('nota', o.g.position.x, o.g.position.y + .4, o.g.position.z, 1, { e: .18 }); }
    if (u.ag) { u.ag[0].rotation.z = -(f.getHours() % 12 + f.getMinutes() / 60) * PI / 6; u.ag[1].rotation.z = -f.getMinutes() * PI / 30; } if (u.peces) u.peces.forEach((q, i) => { const a = t * (.6 + i * .2) + i * 2; q.position.set(Math.sin(a) * .22, .22 + i * .08 + Math.sin(t * 1.4 + i) * .02, Math.cos(a * 1.3) * .08); q.rotation.y = Math.cos(a) > 0 ? 0 : PI; });
  }
  W.repartirLuces(W.LUG[fuera]?.luces && W.noche > .1 ? W.LUG[fuera].luces.map(([x, z]) => ({ x, y: 2.7, z, c: '#ffd9a0', f: 1.7 * W.noche })) : ls); halos(ls); if (tp > 1.5) { tp = 0; pensar(t); for (const o of muebles.values()) if (o.def.riego) o.s = sed(o.d); for (const [pid, p] of gente) if (pid !== yo() && performance.now() - p.visto > 26000) irse(pid); volverSolos(); }
  for (const g of cacas.values()) g.visible = !fuera && !arr; const aqui = p => (p.lugar || '') === fuera && (!!fuera || W.esAlto(p.z) === arr);
  for (const [id, p] of canes) { const d = datoPerro(id); if (!d) continue; p.feliz = animo(d); if (p.nado) { const n = p.nado, a = Math.atan2(n.x - p.x, n.z - p.z), k = Math.min(1, dt * 1.6); p.g.position.x += (n.x - p.x) * k; p.g.position.z += (n.z - p.z) * k; p.quieto = a; if (Math.random() < dt * 5) soltar('gota', p.x, .25, p.z, 1, { vy: .9, g: 3, e: .09, dura: .6 }); } else if (!p.lugar && !W.esAlto(p.z) || p.lugar) { const af = p.lugar || W.cuartoEn(p.x, p.z) && W.CUARTOS[W.cuartoEn(p.x, p.z)].aire; if (p.vel > .5 && !p.g.position.y && (p.mugre > .25 || (af && hayNieve()))) huella(p, p.x, p.z, p.g.rotation.y, af && hayNieve() ? 'nieve' : 'barro'); } p.g.visible = aqui(p) && p.oculto !== 1; if (!p.g.visible) { p.avanzar(dt); continue; } const l = valor(d, 'limpieza'); if (J.modo !== 'bania') { const k = l < 60 ? (60 - l) / 60 : 0; if (Math.abs(k - p.mugre) > .03) p.ensuciar(k); } p.update(dt, t); if (l < 20 && Math.random() < dt * .8) soltar('mosca', p.x, .7, p.z, 1, { vy: .3, e: .25 }); if (p.pose === 'duerme' && !p.ruta.length && Math.random() < dt * .9) soltar('zzz', p.x, .55, p.z, 1, { vy: .35, e: .22, dura: 2.2, d: .1 }); }
  for (const p of gente.values()) { p.g.visible = aqui(p) && !p.oculto; p.update(dt, t); if (p.flota) p.raiz.position.y += Math.sin(t * 1.6) * .03; if (p.g.visible && p.vel > .5 && hayNieve() && (p.lugar || W.CUARTOS[W.cuartoEn(p.x, p.z)]?.aire)) huella(p, p.x, p.z, p.g.rotation.y, 'nieve'); }
  for (const q of invitados) { const a = q.ama; q.g.visible = a.g.visible; q.lugar = a.lugar; if (Math.hypot(q.x - a.x, q.z - a.z) > 2.4 && !q.ruta.length) q.ir(a.x + Math.random() - .5, a.z + .7, 3); else if (!q.ruta.length && q.dura <= 0 && Math.random() < dt * .2) q.hacer(Math.random() < .5 ? 'sentado' : 'juego', 4); q.update(dt, t); }
}

/* ---------- fotitos para el catálogo ---------- */
let fr, fe, fc; const fotos = {};
export function retratar(clave, hacer, o = {}) {
  if (fotos[clave]) return fotos[clave];
  if (!fr) { fr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); fr.setSize(176, 176); fe = new T.Scene(); fe.add(new T.HemisphereLight('#fff', '#d9b9a0', 2.3)); const l = new T.DirectionalLight('#fff3df', 2.6); l.position.set(-2, 4, 4); fe.add(l); fc = new T.PerspectiveCamera(24, 1, .1, 50); }
  const h = hacer(), g = h.g || h; fe.add(g); g.updateMatrixWorld(true); const b = new T.Box3(); (h.sobre || g).traverse(m => m.isMesh && m.visible && b.expandByObject(m)); const c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2 * (o.zoom || 1), d = r / Math.sin(.2094) * .93, [a, e] = o.ang || [.55, .42];
  fc.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); fc.lookAt(c); fr.render(fe, fc); fe.remove(g); return fotos[clave] = fr.domElement.toDataURL();
}
export const fotoMueble = (t, c) => retratar(t + c, () => armarMueble(t, c), MUEBLES[t].pared ? { ang: [.35, .12] } : MUEBLES[t].plano ? { ang: [.5, .8] } : {});
export const fotoPerro = (d, cara) => retratar('p' + JSON.stringify([d.raza, d.collar, d.ropa, d.corte, d.tinte, cara, cara ? 0 : Math.round(Math.min(320, d.xp ?? 999) / 80)]), () => { const p = new Perro(d); p.feliz = .9; p.crecer(cara ? 1 : p.edad); p.ensuciar(0); p.pest = 9; p.t.hrx = .03; p.update(.001, .4); p.lengua.visible = true; return cara ? { g: p.g, sobre: p.cabeza } : p.g; }, cara ? { ang: [.42, .1], zoom: .92 } : { ang: [.75, .2] });
const ENCUADRE = { prenda: [.5, 1.04], abajo: [0, .62], pies: [0, .3], cabeza: [.9, 1.75], cara: [.98, 1.42], extra: [.38, 1.45] };
/** zona: acerca la foto a la parte que se está eligiendo */
export const fotoPersona = (av, zona) => retratar('h' + JSON.stringify([av, zona]), () => { const p = new Persona(av); p.update(.001, 0); if (!zona) return p.g; const [a, b] = ENCUADRE[zona], c = new T.Mesh(new T.BoxGeometry(.42, b - a, .3), new T.MeshBasicMaterial({ visible: false })); c.position.y = (a + b) / 2; p.g.add(c); return { g: p.g, sobre: c }; }, { ang: [zona === 'extra' && /mochila|capa|alas/.test(av.extra) ? 2.6 : zona === 'pies' ? .6 : .3, zona === 'pies' ? .35 : .1], zoom: .95 });
al('cambio', () => { const n = Object.keys(fotos); if (n.length > 400) n.slice(0, 200).forEach(k => delete fotos[k]); });

conTemas(k => new Set([...muebles.values()].filter(o => o.def.tema === k).map(o => o.d.t)).size);
