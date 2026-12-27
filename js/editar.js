// Modo decorar: elegir, mover, girar, pintar y devolver muebles.
import * as T from 'three';
import * as W from './mundo.js';
import { MUEBLES } from './muebles.js';
import { J, muebles, ubicar, apoyo, reocupar } from './juego.js';
import { S, guardar, uid, avisar } from './red.js';
import { contar, anotar } from './cuidado.js';
import { suena } from './sonido.js';
import { enPiso } from './juegos.js';
const rayo = new T.Raycaster(), marca = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#35c28b', transparent: true, opacity: .45, depthWrite: false })); marca.visible = false; W.E.add(marca);
const pasado = [];
const grabar = (id, m, monedas = 0, extra = {}) => { pasado.push({ id, m: S.datos['m:' + id] ?? null, monedas, inv: extra.inv ? S.datos.inv || {} : null }); if (pasado.length > 40) pasado.shift(); guardar({ ['m:' + id]: m, ...extra }, monedas); avisar('edicion'); };
export const hayPasado = () => pasado.length > 0;
export function deshacer() { const p = pasado.pop(); if (!p) return; elegir(null); if (p.monedas > 0 && S.monedas < p.monedas) return suena('no'); guardar({ ['m:' + p.id]: p.m, ...(p.inv ? { inv: p.inv } : {}) }, -p.monedas); suena('toque'); avisar('edicion'); }
const tam = m => { const d = MUEBLES[m.t]; return m.r % 2 ? [d.d, d.w] : [d.w, d.d]; };
const dentroDe = (m, k) => { const c = W.CUARTOS[k], [w, d] = tam(m), b = W.CUARTOS[k].aire ? .05 : .1, q = v => Math.round(v * 8) / 8; const lim = (v, a, z) => a > z ? (a + z) / 2 : Math.max(a, Math.min(z, v)); return { ...m, x: lim(q(m.x), c.x0 + w / 2 + b, c.x1 - w / 2 - b), z: lim(q(m.z), c.z0 + d / 2 + b, c.z1 - d / 2 - b) }; };
function choca(m, id) {
  const d = MUEBLES[m.t];
  if (d.pared) {
    const nx = m.l === 'o' || m.l === 'e', c = W.CUARTOS[m.k], a = nx ? c.z0 : c.x0, b = nx ? c.z1 : c.x1, en = m.l === 'n' ? c.z0 : m.l === 's' ? c.z1 : m.l === 'o' ? c.x0 : c.x1; if (m.u - d.w / 2 < a + .05 || m.u + d.w / 2 > b - .05) return true;
    const mu = W.MUROS.find(q => q.e === (nx ? 'x' : 'z') && q.en === en); if (m.y - d.h / 2 < 2.15 && mu.p.some(([p, q]) => m.u + d.w / 2 > p && m.u - d.w / 2 < q)) return true;
    return [...muebles.values()].some(o => o.id !== id && o.def.pared && o.d.k === m.k && o.d.l === m.l && Math.abs(o.d.u - m.u) < (o.def.w + d.w) / 2 - .05 && Math.abs(o.d.y - m.y) < (o.def.h + d.h) / 2 - .05);
  }
  if (d.plano) return false; const [w, f] = tam(m), y = apoyo(m, id); const tapa = (x, z, W2, D2) => Math.abs(x - m.x) < (w + W2) / 2 - .05 && Math.abs(z - m.z) < (f + D2) / 2 - .05; if (tapa(9.3, 9.6, 5, 4.6) || (W.esAlto(m.z) && tapa(-5.1, -44.7, 1.5, 2.3)) || (d.fijo && (W.esAlto(m.z) || W.esPasto(W.cuartoEn(m.x, m.z) || 'jardin')))) return true;
  return [...muebles.values()].some(o => { if (o.id === id || o.def.pared || o.def.plano || (!!d.mini !== !!o.def.mini)) { if (!(d.mini && !y && o.id !== id && !o.def.pared && !o.def.plano && !o.def.mini)) return false; } if (d.mini && o.def.mini && Math.abs(apoyo(o.d, o.id) - y) > .1) return false; const [W2, D2] = tam(o.d); return Math.abs(o.d.x - m.x) < (w + W2) / 2 - .07 && Math.abs(o.d.z - m.z) < (f + D2) / 2 - .07; });
}
const marcar = o => { marca.visible = !!o && !o.def.pared; if (!o) return; const mal = choca(o.d, o.id); if (!o.def.pared) { const [w, d] = tam(o.d); marca.scale.set(w + .1, 1, d + .1); marca.position.set(o.d.x, apoyo(o.d, o.id) + .045, o.d.z); marca.material.color.set(mal ? '#f0483e' : '#35c28b'); } o.g.scale.setScalar(o.def.pared && mal ? .85 : 1.03); };
export function elegir(id) { const a = muebles.get(J.sel); if (a) a.g.scale.setScalar(1); J.sel = id && muebles.has(id) ? id : null; marcar(muebles.get(J.sel)); avisar('eleccion', J.sel); }
export function tocado(e) { rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), W.cam); const hs = rayo.intersectObjects([W.casa, ...[...muebles.values()].filter(o => !o.def.pared).map(o => o.g)], true); for (const h of hs) { let ok = true; for (let o = h.object; o; o = o.parent) if (!o.visible) ok = false; if (!ok) continue; return h; } }
let arr = null;
export function agarrar(e) { const h = tocado(e), id = h?.object.userData.mueble; if (!id) return false; const o = muebles.get(id); if (J.sel !== id) { elegir(id); suena('toque'); } const p = o.def.pared ? null : enPiso(e, 0); arr = { id, d0: o.d, dx: p ? o.d.x - p.x : 0, dz: p ? o.d.z - p.z : 0, x: e.clientX, y: e.clientY }; return true; }
export function arrastrar(e) {
  if (!arr) return; const o = muebles.get(arr.id); if (!o) return arr = null; if (!arr.va && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 6) return; arr.va = 1;
  if (o.def.pared) { rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), W.cam); const h = rayo.intersectObject(W.casa, true).find(h => h.object.userData.muro && W.muroDe(h.object.userData.muro.cuarto, h.object.userData.muro.lado).alta); if (!h) return; const { cuarto, lado } = h.object.userData.muro, nx = lado === 'o' || lado === 'e'; o.d = { ...o.d, k: cuarto, l: lado, u: Math.round((nx ? h.point.z : h.point.x) * 10) / 10, y: Math.round(Math.max(o.def.h / 2 + .15, Math.min(2.62 - o.def.h / 2, h.point.y)) * 10) / 10 }; }
  else { const p = enPiso(e, 0); if (!p) return; const x = p.x + arr.dx, z = p.z + arr.dz, k = W.cuartoCerca(x, z); o.d = dentroDe({ ...o.d, x, z }, k); }
  ubicar(o); marcar(o);
}
export function soltarMueble() { if (!arr) return; const a = arr, o = muebles.get(a.id); arr = null; if (!o || !a.va) return; if (choca(o.d, o.id)) { o.d = a.d0; ubicar(o); marcar(o); suena('no'); avisar('aviso', 'Ahí no entra. Probá en un lugar libre.'); } else { const m = o.d; o.d = a.d0; grabar(a.id, m, 0, contar('deco')); marcar(muebles.get(a.id)); suena('poner'); } reocupar(); }
export function girar() {
  const o = muebles.get(J.sel); if (!o || o.def.pared) return; const k = W.cuartoEn(o.d.x, o.d.z); for (let i = 1; i < 4; i++) { const m = dentroDe({ ...o.d, r: (o.d.r + i) % 4 }, k); if (!choca(m, o.id)) { grabar(o.id, m); marcar(muebles.get(J.sel)); return suena('toque'); } } suena('no'); avisar('aviso', 'No hay lugar para girarlo acá.');
}
export function pintar(c) { const o = muebles.get(J.sel); if (o) { grabar(o.id, { ...o.d, c }); marcar(muebles.get(J.sel)); suena('toque'); } }
export function devolver() { const o = muebles.get(J.sel); if (!o) return; if (o.def.fijo) { suena('no'); return avisar('aviso', 'La escalera se puede mover, pero no sacar.'); } const id = o.id, p = o.def.p, inv = S.datos.inv || {}, t = o.d.t; elegir(null); grabar(id, null, p, o.def.raro ? { inv: { ...inv, [t]: (inv[t] || 0) + 1 } } : {}); suena('moneda'); }
/** Compra un mueble y lo pone en el primer lugar libre del ambiente que se está mirando. */
export function comprar(t, mas = {}) {
  const d = MUEBLES[t]; if (d.raro && !S.datos.inv?.[t]) { suena('no'); return avisar('aviso', `${d.n}: se gana. ${d.raro}.`); } if (S.monedas < d.p) { suena('no'); avisar('aviso', `Te faltan ${d.p - S.monedas} monedas. Se ganan cuidando a los perros y con las misiones.`); return; }
  let m = null; const pref = W.v.cuarto || (d.c === 'jardin' ? 'jardin' : { banio: 'banio', cocina: 'cocina', camas: 'dormi' }[d.c] || 'living'), orden = d.fijo ? ['living', 'cocina', 'dormi', 'banio'] : [pref, ...W.abiertos().filter(k => k !== pref && !W.CUARTOS[k].alto === !W.CUARTOS[pref].alto)];
  bus: for (const k of orden) {
    const c = W.CUARTOS[k];
    if (d.pared) { if (c.aire) continue; for (const l of ['n', 'o', 'e', 's'].filter(l => W.muroDe(k, l).alta)) { const nx = l === 'o' || l === 'e', a = nx ? c.z0 : c.x0; for (let i = 0; i <= 10; i++) { const q = { t, c: d.col, ...mas, k, l, u: a + 3 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, y: d.y }; if (!choca(q)) { m = q; break bus; } } } continue; }
    const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2; for (let r = 0; r < (c.x1 - c.x0) / 2 + .5; r += .5) for (let i = 0; i < 12; i++) { const q = dentroDe({ t, c: d.col, ...mas, r: 0, x: cx + Math.sin(i * .5236) * r, z: cz + Math.cos(i * .5236) * r }, k); if (!choca(q)) { m = q; break bus; } if (!r) break; }
  }
  if (!m) { suena('no'); avisar('aviso', d.pared ? 'Girá la vista o elegí un ambiente para ver una pared libre.' : 'No queda lugar libre. Movés algo y probamos de nuevo.'); return false; }
  if (d.riego) m.agua = Date.now(); const id = uid(); grabar(id, m, -d.p, { ...(d.raro ? { inv: { ...S.datos.inv, [t]: S.datos.inv[t] - 1 } } : {}), ...contar('deco'), ...anotar(`compró: ${d.n.toLowerCase()}`) }); suena('poner'); const k = d.pared ? m.k : W.cuartoEn(m.x, m.z); if (W.v.cuarto && W.v.cuarto !== k) W.enfocar(k); elegir(id); return true;
}
