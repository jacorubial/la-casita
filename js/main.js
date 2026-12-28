// Arranque, entrada (dedo, mouse, teclado) y bucle de dibujo.
import * as T from 'three';
import * as W from './mundo.js';
import { S, red, iniciar, avisar, mem, al, emitir } from './red.js';
import { corazones as corazonesDe, J, canes, gente, muebles, mover, ponerPersona, moverme, accion, latido } from './juego.js';
import { moverParticulas } from './seres.js';
import { juego, terminar } from './juegos.js';
import { agarrar, arrastrar, soltarMueble, elegir, girar, devolver, deshacer } from './editar.js';
import { yo, perros } from './cuidado.js';
import { despertarAudio } from './sonido.js';
import * as U from './ui.js';
import { moverLugar, moverPalito, tocarLugar } from './lugares.js';
import './deslizar.js';
import { renovarAvisos, ofrecerAvisos } from './social.js';
import { intro, presentar, iris } from './intro.js';
const cv = document.querySelector('#lienzo'), rayo = new T.Raycaster();
/* ---------- entrada ---------- */
const ps = new Map(); let ini = null, dist = 0, arr = false;
const tope = (v, a, b) => Math.max(a, Math.min(b, v));
cv.addEventListener('pointerdown', e => { despertarAudio(); try { cv.setPointerCapture(e.pointerId); } catch {} ps.set(e.pointerId, e); if (ps.size === 2) { const [a, b] = [...ps.values()]; dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); ini = null; if (arr) { soltarMueble(); arr = false; } return; } ini = { x: e.clientX, y: e.clientY, t: performance.now() }; juego.act?.down?.(e); if (J.modo === 'decorar') arr = agarrar(e); });
cv.addEventListener('pointermove', e => {
  const a = ps.get(e.pointerId); if (!a) return; const dx = e.clientX - a.clientX, dy = e.clientY - a.clientY; ps.set(e.pointerId, e);
  if (ps.size === 2) { const [p, q] = [...ps.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); zoom(dist / d); dist = d; return correr(dx / 2, dy / 2); }
  if (juego.act?.move) return juego.act.move(e); if (juego.act?.fija) return; if (arr) return arrastrar(e); if (e.buttons === 2) return correr(dx, dy);
  if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 7) ini.va = 1; if (!ini || ini.va) { W.v.az -= dx * .006; W.v.el = tope(W.v.el + dy * .004, .3, 1.25); }
});
const zoom = k => { if (!juego.act?.fija) W.v.d = tope(W.v.d * k, 6, Math.max(46, (W.v.d0 || 33) * 1.25)); };
function correr(dx, dy) { if (J.lugar) return; const z0 = W.v.alto ? -40 : 0, k = W.v.d * .0011, s = Math.sin(W.v.az), c = Math.cos(W.v.az); W.v.o.x = tope(W.v.o.x - (dx * c + dy * s) * k, -8, W.amp.pileta ? 13 : 8); W.v.o.z = tope(W.v.o.z + (dx * s - dy * c) * k, z0 - 8, z0 + 14); }
const suelta = e => { if (!ps.delete(e.pointerId)) return; juego.act?.up?.(e); if (arr) { soltarMueble(); arr = false; ini = null; return; } if (ini && !ini.va && !ps.size && performance.now() - ini.t < 600 && e.type === 'pointerup') tocar(e); if (!ps.size) ini = null; };
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(tope(e.deltaY, -80, 80) * .0014)); }, { passive: false });
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]')) return; juego.act?.tecla?.(e.key); if (e.key === 'Escape') juego.act ? terminar() : J.sel ? elegir(null) : J.modo === 'decorar' ? U.decorar(false) : J.panel === 'perro' && U.panel(''); if (J.modo === 'decorar') { if (e.key === 'r' || e.key === 'R') girar(); if (e.key === 'Delete' || e.key === 'Backspace') devolver(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') deshacer(); } });
const posicion = () => { const p = gente.get(yo()); return { x: p.x, z: p.z }; };
/** El perro que está bajo el dedo, con margen: desde lejos se ven chiquitos. */
function perroCerca(e) {
  const v = new T.Vector3(), a = (p, y) => { v.set(p.x, p.g.position.y + y, p.z); v.project(W.cam); return Math.hypot((v.x + 1) * innerWidth / 2 - e.clientX, (1 - v.y) * innerHeight / 2 - e.clientY); };
  let id = null, m = 32; for (const [k, p] of canes) if (p.g.visible && S.datos['p:' + k]) { const d = a(p, .45); if (d < m) { m = d; id = k; } }
  if (id) for (const p of gente.values()) if (p.g.visible && a(p, .8) < m) return null; return id;
}
function tocar(e) {
  if (!J.listo) return; if (juego.act) return juego.act.tap?.(e); if (J.modo === 'viaje') return; if (J.modo === 'decorar') return elegir(null); const tenia = J.panel === 'perro' && J.modo === 'casa';
  if (J.modo === 'casa') { const id = perroCerca(e); if (id) return U.tocarPerro(id); }
  rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), W.cam);
  for (const h of rayo.intersectObjects(W.E.children, true)) {
    const u = h.object.userData; if (h.object.isSprite) continue; if (u.perro && u.perro.g.visible) { const id = u.perro.id; if (!S.datos['p:' + id]) { u.perro.hacer('mimo', 2); return corazonesDe(u.perro); } } if (u.perro && !u.perro.g.visible) continue; if (u.perro) return U.tocarPerro(u.perro.id); let v = true; for (let o = h.object; o; o = o.parent) if (!o.visible && !u.caca) v = false; if (!v) continue; if (tenia) U.panel('');
    if (u.caca) return U.limpiar(u.caca); if (u.persona?.pid) return U.tocarPersona(u.persona); if (u.mueble) return U.tocarMueble(u.mueble, h); if (J.lugar && (u.tesoro != null || u.hamaca || u.agua || h.object.parent)) { if (u.persona) return; return tocarLugar(h, u); } if (u.alto && Math.hypot(h.point.x + 5.1, h.point.z + 44.7) < 1.4) { W.enfocar(null); U.cuartos(); return moverme(...(W.escalera.abajo || [-3, 3])); } if (u.pileta) return moverme(6.5, 9.6, { nada: 1 }); if (u.muro || u.alto) continue; if (u.suelo) return moverme(h.point.x, h.point.z); return;
  }
}
/* ---------- bucle ---------- */
let ant = 0; function cuadro(ms) {
  requestAnimationFrame(cuadro); const t = ms / 1000, dt = Math.min(.05, t - ant); ant = t; if (intro.viva) return intro.cuadro?.(dt, t); mover(dt, t); W.moverMundo(t, dt); moverParticulas(dt); const a = juego.act; moverLugar(dt, t); moverPalito(dt); W.moverCam(dt, a?.fija); a?.cuadro?.(dt, t); W.ren.render(W.E, W.cam);
}
function entrar() {
  ponerPersona(yo()); document.body.dataset.modo = 'casa'; J.listo = true; U.arriba(); U.cuartos(); U.pintaCuidado(); U.acomodar(); U.burbujas(); setTimeout(() => { if (!mem.get('pistaPerro') && perros().length) { mem.set('pistaPerro', 1); avisar('aviso', 'Tocá a un perro para cuidarlo, o un ambiente para decorarlo.'); } }, 3500); latido(); renovarAvisos(); setTimeout(ofrecerAvisos, 7000); const p = gente.get(yo());
  perros().filter(d => !d.dormido).forEach((d, i) => { const q = canes.get(d.id); q.ponerEn(-3 + i * 2, 4.8, 0); setTimeout(() => accion(d.id, 'saludar', { x: p.x + (i ? -.8 : .8), z: p.z + .5 }), 900 + i * 400); }); if (!perros().length) setTimeout(U.refugio, 900);
}
const quien = () => yo() && S.datos['j:' + yo()] ? entrar() : U.quienSos(entrar);
(async () => {
  try { W.iniciarMundo(cv); } catch (e) { console.error(e); document.querySelector('#cargando').textContent = 'Este navegador no puede mostrar gráficos 3D. Probá con Chrome o Safari actualizados.'; return; }
  const h = mem.get('hora', ''); if (h) { W.fijarHora(+h); W.iluminar(); } cv.style.clipPath = 'circle(0%)'; W.medir(); W.enfocar(null); addEventListener('resize', () => { U.acomodar(); }); requestAnimationFrame(cuadro);
  // la casa se carga mientras corre la introducción
  W.ren.render(W.E, W.cam); const [r] = await Promise.all([iniciar(), presentar(W.ren).catch(e => { console.error(e); intro.viva = false; })]); const abrir = () => setTimeout(() => { W.ren.render(W.E, W.cam); iris(true); }, 120); al('canal', latido);
  if (r === 'error' || r === 'noexiste') { document.querySelector('#cargando').innerHTML = (r === 'error' ? 'No se pudo conectar con la casa. Revisá internet.' : 'Ese link no abre ninguna casa. Pedí que te lo manden de nuevo.') + '<br><br><button class="b">Probar de nuevo</button>'; document.querySelector('#cargando button').onclick = () => location.reload(); return; }
  if (r === 'nueva') { S.datos = U.datosIniciales(); avisar('cambio', Object.keys(S.datos)); document.body.dataset.modo = 'inicio'; abrir(); return U.bienvenida(quien); }
  avisar('cambio', Object.keys(S.datos)); if (!yo() || !S.datos['j:' + yo()]) document.body.dataset.modo = 'inicio'; abrir(); quien();
})();
setInterval(latido, 8000); setInterval(() => { if (J.listo && J.modo === 'casa') { U.pintaCuidado(); U.burbujas(); } }, 4000);
addEventListener('hashchange', () => { if (/casa=/.test(location.hash) && !location.hash.includes(red.codigo || '-')) location.reload(); });
addEventListener('pagehide', () => emitir('chau', { pid: yo() }));
window.casita = { J, W, S, canes, gente, muebles, red }; // para mirar desde la consola
