// Minijuegos: bañar, tirar la pelota y salir a pasear.
import * as T from 'three';
import * as W from './mundo.js';
import { J, canes, muebles, capa, miPersona, moverme, corazones, suena3 } from './juego.js';
import { Perro, Persona, soltar } from './seres.js';
import { S, emitir, avisar } from './red.js';
import { valor, perro as dato, cuidar, yo } from './cuidado.js';
import { suena } from './sonido.js';
const PI = Math.PI, rayo = new T.Raycaster(), $ = s => document.querySelector(s);
export const juego = { act: null };
export const ocupar = (p, b, q) => { p.ocupado = b ? 'yo' : null; emitir('ocupa', { id: p.id, b, x: p.x, z: p.z, q }); };
export const cartel = (t, k = 0) => { $('#jt').textContent = t; $('#jb').style.width = Math.min(100, k * 100) + '%'; };
export function empezar(modo, o) { J.modo = modo; juego.act = o; document.body.dataset.modo = modo; $('#jx').textContent = o.salir || 'Terminar'; avisar('modo'); }
export function terminar() { const a = juego.act; if (!a) return; juego.act = null; J.modo = 'casa'; document.body.dataset.modo = 'casa'; a.fin(); W.enfocar(a.cuarto ?? null); avisar('modo'); }
const n2 = e => new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
const golpe = (e, o) => { rayo.setFromCamera(n2(e), W.cam); return rayo.intersectObject(o, true).filter(h => h.object.visible); };
export const enPiso = (e, y = 0) => { rayo.setFromCamera(n2(e), W.cam); const v = new T.Vector3(); return rayo.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), v); };

/** Esconde la casa y muestra una escena aparte. Devuelve cómo volver. */
export function escena(G, adentro) {
  W.clima.adentro = !!adentro;  W.verPiso(false); J.aparte = 1; const ocultas = [W.casa, W.afuera, capa], ge = W.E.children.filter(o => o.type === 'Group' && !ocultas.includes(o) && o.visible); [...ocultas, ...ge].forEach(o => o.visible = false); W.E.add(G);
  W.iluminar();
  return () => { J.aparte = 0; W.clima.adentro = false; W.iluminar(); G.removeFromParent(); G.traverse(m => m.geometry?.dispose()); [...ocultas, ...ge].forEach(o => o.visible = true); };
}
/* ---------- baño ---------- */
const tina = W.malla([W.Ci(.62, .5, .42, '#b77b4b', 0, .02), W.Ci(.63, .615, .05, '#e2b04e', 0, .3), W.Ci(.54, .51, .05, '#e2b04e', 0, .08), W.Ci(.57, .57, .02, '#a8def0', 0, .425)]); tina.visible = false; W.E.add(tina);
export async function baniar(id) {
  const p = canes.get(id), b = [...muebles.values()].find(o => o.d.t === 'baniera'), antes = valor(dato(id), 'limpieza'); let r, x, z, y;
  if (b) { r = b.d.r * PI / 2; x = b.d.x; z = b.d.z; y = .28; } else { [x, z, r, y] = [1.5, 10, 0, .2]; tina.position.set(x, .02, z); tina.visible = true; }
  const cuarto = W.cuartoEn(x, z); p.cortar(); ocupar(p, true); let fase = 'viene', n = 0, meta = 34, tt = 0;
  W.enfocar(cuarto); W.v.az = r + .35;
  const est = {
    cuarto, salir: 'Salir',
    tap: e => est.move(e), down: e => est.move(e),
    move(e) {
      if (fase !== 'jabon' && fase !== 'ducha') return; const h = golpe(e, p.g).find(h => h.object.userData.perro === p && h.object.parent !== p.espuma && h.object.material !== undefined && h.object.geometry.type !== 'SphereGeometry' || h.object.parent === p.espuma); const q = performance.now();
      if (!h || q - tt < 42) return; tt = q;
      if (fase === 'jabon') { const l = p.cuerpo.worldToLocal(h.point.clone()), m = new T.Mesh(new T.SphereGeometry(.05 + Math.random() * .05, 9, 7), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#c9e4f2', emissiveIntensity: .35 })); m.position.copy(l); p.espuma.add(m); n++; suena('burbuja'); if (Math.random() < .5) soltar('burbuja', h.point.x, h.point.y, h.point.z, 1, { e: .12 }); p.ensuciar(Math.max(0, (1 - n / meta) * Math.max(.4, (60 - antes) / 60))); cartel('Pasá el dedo por el perro para enjabonarlo', n / meta); if (n >= meta) { fase = 'ducha'; suena('nivel'); cartel('Ahora sacale la espuma con la ducha', 0); } }
      else { soltar('gota', h.point.x, h.point.y + .35, h.point.z, 3, { vy: -1.6, g: 2, d: .12, e: .1, dura: .5 }); suena('agua'); const l = p.cuerpo.worldToLocal(h.point.clone()); [...p.espuma.children].sort((a, c) => a.position.distanceTo(l) - c.position.distanceTo(l)).slice(0, 2).forEach(m => p.espuma.remove(m)); const k = p.espuma.children.length; cartel('Ahora sacale la espuma con la ducha', 1 - k / n); if (!k) listo(); }
    },
    cuadro() { if (fase !== 'viene') W.v.o.set(x, .45, z), W.v.d = W.cam.aspect < 1 ? 8.5 : 7, W.v.el = .42; },
    fin() { p.espuma.clear(); tina.visible = false; p.g.position.y = 0; if (fase !== 'viene') p.ponerEn(x + Math.sin(r) * .95, z + Math.cos(r) * .95); ocupar(p, false); if (fase !== 'fin') p.hacer('sacude', .8); }
  };
  empezar('bania', est); cartel('Viene caminando a la bañera…', 0);
  await p.ir(x + Math.sin(r) * .9, z + Math.cos(r) * .9, 3.4); if (juego.act !== est) return;
  p.ponerEn(x, z, r + PI / 2); p.g.position.y = y; p.quieto = r + PI / 2; p.hacer('bania', 1e9); p.quieto = r + PI / 2; ocupar(p, true, 'bania'); suena('sacudir'); soltar('gota', x, .7, z, 10, { vy: 1.5, g: 4, d: .4, e: .14 }); fase = 'jabon'; cartel('Pasá el dedo por el perro para enjabonarlo', 0);
  async function listo() { fase = 'seca'; cartel('¡A sacudirse!', 1); suena('sacudir'); for (let i = 0; i < 5; i++) setTimeout(() => soltar('gota', x, .8, z, 8, { vx: 5, vy: 1.4, g: 4, e: .12, dura: .8 }), i * 170); await p.hacer('sacude', 1.2); fase = 'fin'; soltar('estrella', x, .9, z, 12, { vy: .8, d: .5 }); suena('nivel'); cuidar(id, { limpieza: 100, diversion: 6 }, { mision: 'bania', texto: `bañó a ${dato(id).nombre}`, premio: antes < 70 ? 12 : 2 }); p.quieto = r + PI / 2; setTimeout(() => juego.act === est && terminar(), 1300); }
}

/* ---------- pelota ---------- */
const bola = W.malla([W.Es(.08, '#d8ec4a'), W.Ar(.079, .007, '#fff')]); bola.visible = false; W.E.add(bola);
export function pelota(id) {
  const p = canes.get(id), yoP = miPersona(); let vuelo = null, busca = false, n = 0; p.cortar(); ocupar(p, true); W.enfocar('jardin'); moverme(0, 8.4); p.ir(.9, 8.8, 2.8);
  const est = {
    cuarto: 'jardin', salir: 'Listo',
    async tap(e) {
      const q = enPiso(e); if (!q || busca || yoP.ruta.length) return; if (valor(dato(id), 'energia') < 6) { suena3('llanto', id); return cartel(dato(id).nombre + ' está cansado. ¡A dormir la siesta!', 1); }
      const x = Math.max(-5.7, Math.min(5.7, q.x)), z = Math.max(6.4, Math.min(12.7, q.z)); busca = true; yoP.hacer('tira', .8); yoP.mirar(x, z); suena('tirar'); p.hacer('juego', .5); await espera(280); vuelo = { t: 0, a: [yoP.x, 1.1, yoP.z], b: [x, .08, z] }; bola.visible = true;
      await espera(350); if (juego.act !== est) return; await p.ir(x, z, 4, true); while (vuelo && juego.act === est) await espera(60); if (juego.act !== est) return; bola.visible = false; p.pelota.visible = true; await espera(180); const d = p.x > yoP.x ? .8 : -.8;
      await p.ir(yoP.x + d, yoP.z + .3, 3.4); if (juego.act !== est) return; p.pelota.visible = false; p.mirar(yoP.x, yoP.z); p.hacer('juego', 1.6); p.mirar(yoP.x, yoP.z); suena3('ladrido', id); corazones(p, 4); n++; cuidar(id, { diversion: 16, paseo: 5, energia: -4 }, { mision: 'pelota', ...(n === 1 ? { texto: `jugó a la pelota con ${dato(id).nombre}` } : {}) }); cartel(`¡La trajo! Van ${n}. Tocá el pasto para tirarla de nuevo`, valor(dato(id), 'diversion') / 100); busca = false;
    },
    cuadro(dt) { if (!vuelo) return; const v = vuelo; v.t += dt * 1.15; const k = v.t, i = k < 1 ? k : 1, r = k < 1 ? Math.sin(k * PI) * 2.1 : Math.abs(Math.sin((k - 1) * PI * 2.4)) * .45 * Math.max(0, 1.5 - k); if (k >= 1 && !v.p) { v.p = 1; suena('pique'); } bola.position.set(v.a[0] + (v.b[0] - v.a[0]) * i, v.a[1] + (v.b[1] - v.a[1]) * i + r, v.a[2] + (v.b[2] - v.a[2]) * i); bola.rotation.x += dt * 9; if (k > 1.5) vuelo = null; },
    fin() { bola.visible = false; p.pelota.visible = false; ocupar(p, false); }
  };
  empezar('pelota', est); cartel('Tocá el pasto para tirarle la pelota', valor(dato(id), 'diversion') / 100);
}
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- paseo: esquivar y juntar huesitos ---------- */
export function pasear(id) {
  const d = dato(id), G = new T.Group(), p = new Perro(d), h = new Persona(S.datos['j:' + yo()]?.av || {}), real = canes.get(id); ocupar(real, true); const restaurar = escena(G); G.add(p.g, h.g); p.feliz = 1; p.ensuciar(real.mugre);
  const piso = new T.Mesh(new T.PlaneGeometry(80, 120), W.pastoMat), senda = new T.Mesh(new T.PlaneGeometry(4.4, 120), new T.MeshLambertMaterial({ color: '#ecd9b0' })); piso.rotation.x = senda.rotation.x = -PI / 2; senda.position.y = .01; piso.receiveShadow = senda.receiveShadow = true; piso.position.z = senda.position.z = -30; G.add(piso, senda);
  const { Ca, Ci, Es, Cp, Ar } = W, lado = [
    c => [Ci(.14, .2, 1.3, '#8b5e3c'), Es(1, c, 0, 2, 0), Es(.7, W.tono(c, .12), .4, 2.6, .2)], c => [Ca(3, 2.4, 3, ['#f4b28c', '#a8d3dd', '#f7dc8b', '#d8c3ea'][c.length + c.charCodeAt(2) & 3]), Ci(.01, 2.5, 1.4, '#a5583c', 0, 2.4, 0, { n: 4, ry: PI / 4 }), Ca(.7, 1.3, .1, '#fffbe6', 0, 0, 1.5)],
    () => [Ca(1.3, .07, .45, '#7fb77e', 0, .42, 0), Ca(1.3, .3, .05, '#7fb77e', 0, .6, -.2), Ca(.08, .42, .4, '#33343f', -.5), Ca(.08, .42, .4, '#33343f', .5)], c => [Es(.55, c, 0, .35, 0, { s: [1.3, .8, 1] }), Es(.08, '#fff', .2, .75, .2), Es(.08, '#ff8fa8', -.2, .72, .25)], () => [Ci(.06, .08, 2.6, '#454a5c'), Es(.2, '#ffe9ad', 0, 2.7)]];
  const cosas = [], deco = []; for (let i = 0; i < 26; i++) { const m = W.malla(lado[i % 13 === 5 ? 1 : [0, 3, 0, 2, 4][i % 5]](['#5fae57', '#7dbb4e', '#4f9f58', '#f2a5b5'][i % 4])), s = i % 2 ? 1 : -1; m.position.set(s * (i % 13 === 5 ? 6.5 : 3.1 + (i * 7 % 5) * .7), 0, -i * 2.6 + 5); if (i % 13 === 5 || i % 5 === 3) m.rotation.y = -s * PI / 2; G.add(m); deco.push(m); }
  const HUESO = () => W.malla([Cp(.045, .22, '#fffaf0', 0, 0, 0, { rz: PI / 2 }), ...[-1, 1].flatMap(s => [Es(.065, '#fffaf0', s * .16, .05), Es(.065, '#fffaf0', s * .16, -.05)])]), TRABAS = [() => W.malla([Ci(.04, .22, .55, '#ff8a3d'), Ca(.5, .05, .5, '#ff8a3d'), Ci(.1, .14, .1, '#fff', 0, .22)]), () => W.malla([Ci(.55, .6, .015, '#8a6a4a'), Ci(.4, .42, .018, '#a5825c')]), () => W.malla([Ci(.28, .24, .7, '#5f8f8a'), Ci(.31, .31, .06, '#4a716d', 0, .7)])];
  const correa = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: d.collar || '#e8584a' })); correa.frustumCulled = false; G.add(correa);
  let carril = 0, t = 0, prox = 9, puntos = 0, golpes = 0, freno = 0, x0 = null; const DURA = 34; p.ponerEn(0, 0, PI); h.ponerEn(.95, .75, PI); p.vel = h.vel = 3;
  const mueve = s => { carril = Math.max(-1, Math.min(1, carril + s)); suena('toque'); };
  const est = {
    cuarto: 'jardin', salir: 'Volver', fija: true,
    down(e) { x0 = e.clientX; }, up(e) { if (x0 == null) return; const q = e.clientX - x0; mueve(Math.abs(q) > 24 ? Math.sign(q) : e.clientX > innerWidth / 2 ? 1 : -1); x0 = null; }, tecla(k) { if (k === 'ArrowLeft') mueve(-1); if (k === 'ArrowRight') mueve(1); },
    cuadro(dt, T0) {
      t += dt; freno = Math.max(0, freno - dt); const v = (freno ? 2.2 : 6.2 + t * .09), dz = v * dt, X = carril * 1.25; p.g.position.x += (X - p.x) * Math.min(1, dt * 9); h.g.position.x += (X + (carril > 0 ? -1 : 1) * .95 - h.x) * Math.min(1, dt * 5);
      for (const q of [p, h]) { q.rumbo = PI; q.vel = v / 1.9; q.fase += dt * v * (q === p ? 2.3 : 1.7); q.avanzar = () => {}; q.g.rotation.y = PI - (X - p.x) * .35; q.ruta = [1]; q.update(dt, T0); }
      for (const m of deco) { m.position.z += dz; if (m.position.z > 9) m.position.z -= 67.6; }
      prox -= dz; if (prox < 0 && t < DURA - 4) { prox = 4.6; const l = (Math.random() * 3 | 0) - 1, l2 = (l + 2 + (Math.random() * 2 | 0)) % 3 - 1; const o = TRABAS[Math.random() * 3 | 0](); o.position.set(l * 1.25, 0, -38); o.u = 'x'; G.add(o); cosas.push(o); if (Math.random() < .8) for (let i = 0; i < 3; i++) { const b = HUESO(); b.position.set(l2 * 1.25, .4, -38 - i * 1.1); b.u = 'h'; G.add(b); cosas.push(b); } }
      for (let i = cosas.length; i--;) { const o = cosas[i]; o.position.z += dz; if (o.u === 'h') o.rotation.y += dt * 3; const toca = Math.abs(o.position.z + .1) < .42 && Math.abs(o.position.x - p.x) < .6; if (toca && o.u === 'h') { puntos++; suena('moneda'); soltar('estrella', o.position.x, .7, 0, 3, { e: .15 }); } if (toca && o.u === 'x' && !o.ya) { o.ya = 1; golpes++; freno = .8; suena('choque'); suena3('ladrido', id); } if (o.position.z > 8 || (toca && o.u === 'h')) { G.remove(o); cosas.splice(i, 1); } }
      const a = correa.geometry.attributes.position; a.setXYZ(0, h.x - Math.sign(h.x - p.x) * .2, .62, .62); a.setXYZ(1, (h.x + p.x) / 2, .42, .3); a.setXYZ(2, p.x, p.alto * p.q.e + .16, -.12); a.needsUpdate = true;
      W.cam.position.set(p.x * .35, W.cam.aspect < 1 ? 5 : 3.9, W.cam.aspect < 1 ? 11 : 7.6); W.cam.lookAt(p.x * .45, .7, -3.5); cartel(`Tocá izquierda o derecha para esquivar. Huesitos: ${puntos}`, t / DURA); if (t > DURA) { listo(); terminar(); }
    },
    fin() { restaurar(); ocupar(real, false); if (t > 8 && t <= DURA) listo(); }
  };
  function listo() { const k = Math.min(1, t / DURA); cuidar(id, { paseo: 100 * k, diversion: 30 * k, energia: -14 * k, agua: -10 * k, limpieza: -6 * golpes }, { mision: k > .9 ? 'paseo' : null, texto: `sacó a pasear a ${dato(id).nombre}`, premio: Math.min(60, puntos) }); }
  empezar('paseo', est); cartel('¡A pasear!', 0);
}
