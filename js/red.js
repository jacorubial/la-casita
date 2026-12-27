// Datos de la casa y sincronización entre los dos dispositivos.
// Modo "nube": Supabase (guardado + avisos en vivo). Modo "local": solo este dispositivo.
import { CONFIG } from './config.js';
export const S = { datos: {}, monedas: 0, ver: 0 };
export const red = { modo: 'local', codigo: '', enLinea: true, instalada: false, visita: null };
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
const oyentes = {};
export const al = (ev, f) => (oyentes[ev] ??= []).push(f);
export const avisar = (ev, x) => (oyentes[ev] || []).forEach(f => f(x));
export const mem = {
  get(k, d = null) { try { const v = localStorage.getItem('casita-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('casita-' + k) : localStorage.setItem('casita-' + k, JSON.stringify(v)); } catch {} },
};
let vis, hayVisita = -1e9, relojV, desfase = 0, sb, canal, bc, cola = { c: {}, m: 0 }, enVuelo = null, tempo, intentos = 0;
export const ahora = () => Date.now() + desfase;

/* ---- cambios ---- */
function aplicar(c) {
  const ks = Object.keys(c); if (!ks.length) return;
  for (const k of ks) c[k] === null ? delete S.datos[k] : S.datos[k] = c[k];
  avisar('cambio', ks);
}
function reemplazar(d) {
  const antes = S.datos; S.datos = { ...d };
  for (const q of [enVuelo?.c, cola.c]) for (const k in q || {}) q[k] === null ? delete S.datos[k] : S.datos[k] = q[k];
  const ks = [...new Set([...Object.keys(antes), ...Object.keys(S.datos)])].filter(k => JSON.stringify(antes[k]) !== JSON.stringify(S.datos[k]));
  if (ks.length) avisar('cambio', ks);
}
const ponerMonedas = n => { if (n !== S.monedas) { S.monedas = n; avisar('monedas', n); } };
/** Guarda cambios {clave: valor | null para borrar} y suma/resta monedas. */
export function guardar(c, monedas = 0) {
  if (red.visita) return; // de visita no se toca nada
  c = structuredClone(c); aplicar(c);
  if (monedas) ponerMonedas(Math.max(0, S.monedas + monedas));
  if (red.modo === 'local') { mem.set('local', { datos: S.datos, monedas: S.monedas }); bc?.postMessage({ t: 'cambios', c, n: S.monedas }); return; }
  Object.assign(cola.c, c); cola.m += monedas; respaldo();
  clearTimeout(tempo); tempo = setTimeout(vaciar, 250);
}
const respaldo = () => mem.set('copia-' + red.codigo.slice(0, 6), {
  datos: S.datos, monedas: S.monedas,
  cola: { c: { ...enVuelo?.c, ...cola.c }, m: (enVuelo?.m || 0) + cola.m } });
async function rpc(f, a) {
  const { data, error } = await sb.rpc(f, a);
  if (error) throw error;
  if (data?.ahora) desfase = data.ahora - Date.now();
  return data;
}
async function vaciar() {
  if (enVuelo || (!Object.keys(cola.c).length && !cola.m)) return;
  enVuelo = cola; cola = { c: {}, m: 0 };
  try {
    const r = await rpc('casita_guardar', { p_codigo: red.codigo, p_cambios: enVuelo.c, p_monedas: enVuelo.m });
    if (!r) throw Error('la casa no existe');
    const c = enVuelo.c, salto = r.version !== S.ver + 1; enVuelo = null; intentos = 0;
    if (!salto) S.ver = r.version;
    ponerMonedas(Math.max(0, r.monedas + cola.m)); emitir('cambios', { c, v: r.version, n: r.monedas }); conexion(true); respaldo();
    if (salto) await traer(true);
    vaciar();
  } catch (e) {
    console.warn('No se pudo guardar todavía', e);
    if (enVuelo) { cola = { c: { ...enVuelo.c, ...cola.c }, m: enVuelo.m + cola.m }; enVuelo = null; }
    conexion(false); clearTimeout(tempo); tempo = setTimeout(vaciar, Math.min(30000, 2000 * 2 ** intentos++));
  }
}
const conexion = b => { if (red.enLinea !== b) { red.enLinea = b; avisar('conexion', b); } };
let trayendo = false;
async function traer(forzar) {
  if (red.modo !== 'nube' || trayendo || (enVuelo && !forzar)) return;
  trayendo = true;
  try {
    const r = await rpc('casita_abrir', { p_codigo: red.codigo, p_version: forzar ? 0 : S.ver });
    conexion(true);
    // lo que todavía no se guardó queda por encima de lo que llega (ver reemplazar)
    if (r?.datos && r.version >= S.ver) { S.ver = r.version; reemplazar(r.datos); ponerMonedas(Math.max(0, r.monedas + cola.m + (enVuelo?.m || 0))); }
  } catch { conexion(false); } finally { trayendo = false; }
}

/* ---- mensajes en vivo ---- */
export function emitir(t, d = {}) {
  if (red.visita) { if (/^(yo|gesto|chau|mimo)$/.test(t)) vis?.state === 'joined' && vis.send({ type: 'broadcast', event: 'v', payload: { ...d, t, ...red.visita.ficha, pid: red.visita.pid } }); return; }
  const m = { ...d, t }; if (t !== 'cambios' && vis?.state === 'joined' && performance.now() - hayVisita < 40000) vis.send({ type: 'broadcast', event: 'm', payload: m });
  if (red.modo === 'local') bc?.postMessage(m);
  else if (canal?.state === 'joined') canal.send({ type: 'broadcast', event: 'm', payload: m });
}
function recibir(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t !== 'cambios') return avisar('msj', m);
  if (red.modo === 'local') { aplicar(m.c); return ponerMonedas(m.n); }
  if (m.v === S.ver + 1 && !enVuelo) { S.ver = m.v; aplicar(m.c); ponerMonedas(Math.max(0, m.n + cola.m)); }
  else if (m.v > S.ver) traer();
}
/* canal de visitas: los de la casa cuentan lo que pasa (m), la visita solo avisa dónde está (v) */

async function canalVisitas(cod, soyVisita) {
  vis = sb.channel('casita-v-' + await hash('visita:' + cod), { config: { broadcast: { self: false } } });
  if (soyVisita) vis.on('broadcast', { event: 'm' }, x => x.payload?.t && x.payload.t !== 'cambios' && avisar('msj', x.payload));
  else vis.on('broadcast', { event: 'v' }, x => { hayVisita = performance.now(); avisar('visita', x.payload); });
  if (soyVisita) vis.on('broadcast', { event: 'v' }, x => avisar('visita', x.payload));
  vis.subscribe(e => e === 'SUBSCRIBED' && avisar('canal'));
}
export const faltaBase = e => e?.code === 'PGRST202';
const visitaDelLink = () => (location.hash.match(/visita=([a-f0-9]{32})/) || [])[1];
export async function linkVisita() { const c = await rpc('casita_visita_link', { p_codigo: red.codigo }); if (!vis) await canalVisitas(c); if (S.datos.vis !== 1) guardar({ vis: 1 }); return location.origin + location.pathname + '#visita=' + c; }
const abrirVisitas = async () => { if (S.datos.vis && !vis && red.modo === 'nube') try { await canalVisitas(await rpc('casita_visita_link', { p_codigo: red.codigo })); } catch {} };
al('cambio', ks => { if (ks.includes('vis')) abrirVisitas(); });
async function traerVisita(cod) { try { const r = await rpc('casita_visitar', { p_visita: cod, p_version: S.ver }); if (r?.datos) { S.ver = r.version; reemplazar(r.datos); } conexion(true); } catch { conexion(false); } }
export const irAMiCasa = () => { location.hash = mem.get('codigo') ? 'casa=' + mem.get('codigo') : ''; location.reload(); };
/* fotos del álbum: se piden de a tandas y quedan en memoria */
const fotos = {}, pedidas = new Set(), esperan = []; let relojF;
export function verFoto(id) { return fotos[id] ??= new Promise(f => { pedidas.add(id); esperan.push([id, f]); clearTimeout(relojF); relojF = setTimeout(async () => { const ids = [...pedidas], es = esperan.splice(0); pedidas.clear(); for (let i = 0; i < ids.length; i += 12) { const t = ids.slice(i, i + 12); let r = {}; try { const { data, error } = await (red.visita ? sb.rpc('casita_visita_fotos', { p_visita: red.visita.cod, p_ids: t }) : sb.rpc('casita_fotos_ver', { p_codigo: red.codigo, p_ids: t })); if (error) throw error; r = data || {}; } catch {} es.filter(e => t.includes(e[0])).forEach(([k, f]) => { if (!r[k]) delete fotos[k]; f(r[k] || null); }); } }, 40); }); }
export async function subirFoto(img) { if (red.modo !== 'nube') throw Error('sin nube'); const id = uid(); if (!await rpc('casita_foto_guardar', { p_codigo: red.codigo, p_id: id, p_img: img })) throw Error('sin casa'); fotos[id] = Promise.resolve(img); return id; }
export const borrarFoto = id => rpc('casita_foto_borrar', { p_codigo: red.codigo, p_id: id });
export const avisarBase = (f, a) => rpc(f, { p_codigo: red.codigo, ...a });
async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('canal:' + s));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
async function conectarCanal() {
  canal = sb.channel('casita-' + await hash(red.codigo), { config: { broadcast: { self: false } } });
  canal.on('broadcast', { event: 'm' }, x => recibir(x.payload)).subscribe(e => { if (e === 'SUBSCRIBED') { avisar('canal'); traer(); } });
  setInterval(() => document.hidden || traer(), 15000);
  addEventListener('focus', () => traer()); addEventListener('online', () => { traer(); vaciar(); });
}
const codigoDelLink = () => (location.hash.match(/casa=([A-Za-z0-9]{16,64})/) || [])[1];
export const link = () => location.origin + location.pathname + '#casa=' + red.codigo;
function arrancarLocal() {
  red.modo = 'local';
  try { bc = new BroadcastChannel('casita'); bc.onmessage = e => recibir(e.data); } catch {}
}
/** Devuelve 'casa' si ya hay una casa abierta, 'nueva' si hay que crearla, o 'error'. */
export async function iniciar() {
  let falla = null;
  if (CONFIG.url && window.supabase) {
    sb = window.supabase.createClient(CONFIG.url, CONFIG.clave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'casita-sin-sesion' } });
    const vc = visitaDelLink();
    if (vc) try {
      const r = await rpc('casita_visitar', { p_visita: vc, p_version: 0 }); if (!r) return 'noexiste';
      red.modo = 'nube'; red.instalada = true; red.visita = { cod: vc, pid: 'v-' + uid(), ficha: null }; S.ver = r.version; S.datos = r.datos; const mio = mem.get('codigo');
      if (mio) try { const q = await rpc('casita_abrir', { p_codigo: mio, p_version: 0 }), j = q?.datos?.['j:' + mem.get('yo')]; if (j) red.visita.ficha = { n: j.n, av: j.av, ps: Object.keys(q.datos).filter(k => k.startsWith('p:')).slice(0, 2).map(k => { const { raza, nombre, collar, ropa, corte, tinte, xp } = q.datos[k]; return { raza, nombre, collar, ropa, corte, tinte, xp }; }) }; } catch {}
      await canalVisitas(vc, true); relojV = setInterval(() => document.hidden || traerVisita(vc), 12000); return 'visita';
    } catch (e) { console.warn(e); return 'error'; }
    const cod = codigoDelLink() || mem.get('codigo');
    try {
      const r = await rpc('casita_abrir', { p_codigo: cod || 'prueba-de-conexion', p_version: 0 });
      red.instalada = true;
      if (cod && r) {
        red.modo = 'nube'; red.codigo = cod; mem.set('codigo', cod);
        const p = mem.get('copia-' + cod.slice(0, 6))?.cola; if (p) cola = { c: p.c || {}, m: p.m || 0 };
        S.ver = r.version; S.monedas = Math.max(0, r.monedas + cola.m); reemplazar(r.datos);
        ponerLink(); await conectarCanal(); vaciar(); abrirVisitas(); return 'casa';
      }
      if (codigoDelLink()) return 'noexiste';
    } catch (e) {
      falla = e;
      const c = cod && mem.get('copia-' + cod.slice(0, 6));
      if (e?.code !== 'PGRST202' && c) { // sin internet: se sigue con la última copia
        red.modo = 'nube'; red.codigo = cod; red.enLinea = false; cola = c.cola || cola;
        S.datos = c.datos; S.monedas = c.monedas; ponerLink(); await conectarCanal(); tempo = setTimeout(vaciar, 4000); return 'casa';
      }
      if (e?.code !== 'PGRST202' && cod) return 'error';
    }
  }
  red.motivo = falla ? (falla.code === 'PGRST202' ? 'sin-instalar' : 'sin-conexion') : '';
  const l = mem.get('local');
  if (l) { S.datos = l.datos; S.monedas = l.monedas; if (red.instalada) { await crear(l.datos, l.monedas); return 'casa'; } }
  if (!red.instalada) arrancarLocal();
  return l ? 'casa' : 'nueva';
}
// el código queda en la dirección: así, al agregarla a la pantalla de inicio, abre esta misma casa
const ponerLink = () => { try { history.replaceState(null, '', '#casa=' + red.codigo); } catch {} };
export const usarLink = t => { const c = (t.match(/casa=([A-Za-z0-9]{16,64})/) || [])[1]; if (!c) return false; location.hash = 'casa=' + c; location.reload(); return true; };
export async function crear(datos, monedas) {
  if (red.instalada) {
    red.codigo = uid() + uid(); red.modo = 'nube';
    const r = await rpc('casita_crear', { p_codigo: red.codigo, p_datos: datos, p_monedas: monedas });
    mem.set('codigo', red.codigo); mem.set('local', null);
    S.ver = r.version; S.monedas = r.monedas; reemplazar(r.datos); ponerLink(); await conectarCanal();
  } else { S.monedas = monedas; guardar(datos); }
  avisar('monedas', S.monedas);
}
