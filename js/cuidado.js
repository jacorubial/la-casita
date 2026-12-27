// Barritas, niveles, monedas, misiones y diario.
import { S, guardar, ahora, uid, mem, avisar } from './red.js';
// horas que tarda cada barrita en ir de 100 a 0
export const BARRAS = { comida: { n: 'Comida', h: 16 }, agua: { n: 'Agua', h: 12 }, limpieza: { n: 'Limpieza', h: 48 }, diversion: { n: 'Diversión', h: 14 }, energia: { n: 'Sueño', h: 22 }, paseo: { n: 'Paseo', h: 13 } };
export const HORAS_DORMIR = 2.5;
export const COMIDAS = { croquetas: { n: 'Alimento', p: 0, s: { comida: 40 } }, galletita: { n: 'Galletita', p: 5, s: { comida: 12, diversion: 8 } }, pollo: { n: 'Pollito', p: 15, s: { comida: 65 } }, asado: { n: 'Asado', p: 30, s: { comida: 90, diversion: 20 } }, torta: { n: 'Torta perruna', p: 50, s: { comida: 60, diversion: 50 } } };
export const TRUCOS = { pata: { n: 'Dar la pata', nv: 1 }, rueda: { n: 'Rodar', nv: 2 }, ladra: { n: 'Hablar', nv: 3 }, dosPatas: { n: 'Dos patitas', nv: 4 }, muerto: { n: 'Hacerse el dormido', nv: 5 } };
const lim = v => Math.max(0, Math.min(100, v));
export const perros = () => Object.keys(S.datos).filter(k => k.startsWith('p:')).map(k => S.datos[k]).sort((a, b) => a.nacio - b.nacio);
export const perro = id => S.datos['p:' + id];
export function valor(d, k) { const [v, t] = d.s?.[k] || [80, d.nacio], h = Math.max(0, ahora() - t) / 36e5; return lim(k === 'energia' && d.dormido ? v + h * 100 / HORAS_DORMIR : v - h * 100 / BARRAS[k].h); }
export const animo = d => { const a = Object.keys(BARRAS).map(k => valor(d, k)); return (a.reduce((x, y) => x + y) / a.length * .6 + Math.min(...a) * .4) / 100; };
export const nivel = d => 1 + Math.floor(Math.sqrt((d.xp || 0) / 45));
export const avance = d => { const n = nivel(d), a = 45 * (n - 1) ** 2, b = 45 * n ** 2; return ((d.xp || 0) - a) / (b - a); };
const hoy = () => { const d = new Date(ahora()); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const yo = () => mem.get('yo'); export const jugador = id => S.datos['j:' + id];
/** Cambia barritas de un perro, da experiencia y monedas. extra: otros campos del perro. */
export function cuidar(id, suma, { mision, texto, extra, costo = 0, premio = 0 } = {}) {
  const d = perro(id); if (!d) return 0; const n = { ...d, s: { ...d.s }, ...extra }, antes = nivel(d); let g = 0;
  for (const k in suma) { const v = valor(d, k), f = lim(v + suma[k]); if (f > v) g += f - v; n.s[k] = [Math.round(f * 10) / 10, ahora()]; }
  n.xp = Math.round((d.xp || 0) + g / 5); const m = Math.min(18, Math.round(g / 5)) + premio, c = { ['p:' + id]: n };
  if (mision) Object.assign(c, contar(mision)); if (texto) Object.assign(c, anotar(texto)); guardar(c, m - costo); if (m > 0) avisar('gano', m); if (nivel(n) > antes) avisar('subio', n); return m;
}
/* misiones del día: las mismas tres para los dos */
const LISTA = { comer: ['Dar de comer', 2], agua: ['Servir agua fresca', 2], bania: ['Bañar a un perro', 1], pelota: ['Que traiga la pelota', 3], paseo: ['Salir a pasear', 1], mimo: ['Hacer mimos', 5], truco: ['Practicar un truco', 2], regar: ['Regar las plantas', 2], nota: ['Dejar una notita', 1], deco: ['Cambiar algo de la casa', 2] };
export function misiones() { const f = hoy(); let h = 0; for (const c of f) h = (h * 31 + c.charCodeAt(0)) >>> 0; const ks = Object.keys(LISTA), r = []; while (r.length < 3) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const k = ks[(h >>> 8) % ks.length]; if (!r.includes(k)) r.push(k); } const m = S.datos.mis?.f === f ? S.datos.mis : { f, n: {}, ok: {} }; return r.map(k => ({ k, n: LISTA[k][0], meta: LISTA[k][1], va: Math.min(LISTA[k][1], m.n[k] || 0), ok: !!m.ok[k] })); }
export function contar(k) { const f = hoy(), m = S.datos.mis?.f === f ? S.datos.mis : { f, n: {}, ok: {} }; return { mis: { ...m, n: { ...m.n, [k]: (m.n[k] || 0) + 1 } } }; }
export function cobrar(k) { const q = misiones().find(m => m.k === k); if (!q || q.ok || q.va < q.meta) return; const m = S.datos.mis; guardar({ mis: { ...m, ok: { ...m.ok, [k]: 1 } } }, 70); avisar('gano', 70); }
export const hayRegalo = () => (S.datos['r:' + yo()] || '') !== hoy();
export function abrirRegalo() { if (!hayRegalo()) return 0; const n = 60 + Math.floor(Math.random() * 9) * 10; guardar({ ['r:' + yo()]: hoy() }, n); avisar('gano', n); return n; }
export const pendientes = () => misiones().filter(m => !m.ok && m.va >= m.meta).length + (hayRegalo() ? 1 : 0);
export const anotar = txt => ({ log: [{ q: yo(), txt, t: ahora() }, ...(S.datos.log || [])].slice(0, 40) });
export function hace(t) { const m = Math.max(0, (ahora() - t) / 6e4); return m < 1 ? 'recién' : m < 60 ? `hace ${Math.floor(m)} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : m < 2880 ? 'ayer' : `hace ${Math.floor(m / 1440)} días`; }
export function adoptar(raza, nombre, collar) { const id = uid(), t = ahora(), d = { id, raza, nombre, collar, nacio: t, xp: 0, ropa: {}, dormido: 0, s: { comida: [45, t], agua: [55, t], limpieza: [38, t], diversion: [60, t], energia: [90, t], paseo: [60, t] } }; guardar({ ['p:' + id]: d, ...anotar(`adoptó a ${nombre}`) }); return id; }
