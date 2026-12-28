// Introducción: una casita, se abre la puerta y un beagle viene corriendo hasta la cámara.
import * as T from 'three';
import { Ca, Ci, Es, Cp, malla, tono } from './mundo.js';
import { Perro } from './seres.js';
const PI = Math.PI, cv = document.querySelector('#lienzo'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const intro = { viva: false };
const suave = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, mez = (a, b, k) => a + (b - a) * k;

/** Abre (true) o cierra (false) la imagen en círculo. */
export async function iris(abre, x = 50, y = 50) {
  const c = r => `circle(${r}% at ${x}% ${y}%)`, a = c(abre ? 0 : 130), b = c(abre ? 130 : 0); cv.style.clipPath = abre ? 'none' : b; if (quieto) return;
  const an = cv.animate([{ clipPath: a }, { clipPath: b }], { duration: abre ? 750 : 480, easing: abre ? 'cubic-bezier(.5,0,.6,1)' : 'cubic-bezier(.2,.6,.4,1)' });
  await Promise.race([an.finished.catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
}
function armar() {
  const e = new T.Scene(); e.background = new T.Color('#a9e0f5'); e.fog = new T.Fog('#a9e0f5', 24, 60);
  const sol = new T.DirectionalLight('#fff1d6', 2.4); sol.position.set(-6, 10, 9); sol.castShadow = true; sol.shadow.mapSize.setScalar(1024); sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); e.add(new T.HemisphereLight('#f6faff', '#cdb9a4', 1.8), sol);
  const pasto = new T.Mesh(new T.CircleGeometry(60, 40).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#8fd06a' })); pasto.receiveShadow = true; e.add(pasto);
  const pared = '#fff1cf', rojo = '#ee5a47', bl = '#ffffff', p = [];
  // frente con el hueco de la puerta, costados y adentro
  for (const s of [-1, 1]) {
    p.push(Ca(1.75, 2.3, .16, pared, s * 1.475, 0, 0, { r: .001 }), Ca(.16, 2.3, 2.8, pared, s * 2.27, 0, -1.4, { r: .03 }), Ca(.1, 1.62, .24, bl, s * .62, 0, .02));
    p.push(Ca(1, .95, .1, bl, s * 1.5, .85, .08), Ca(.84, .79, .1, '#8fd3f0', s * 1.5, .93, .1), Ca(.06, .8, .12, bl, s * 1.5, .92, .1), Ca(.86, .06, .12, bl, s * 1.5, 1.29, .1));
    p.push(Ca(1.1, .22, .28, '#b77b4b', s * 1.5, .58, .24)); for (let i = 0; i < 7; i++) p.push(Es(.1, ['#ff8fa8', '#ffd45e', '#fff'][i % 3], s * 1.5 - .42 + i * .14, .86 + i % 2 * .05, .27));
    // techo a dos aguas
    p.push({ c: rojo, g: Ca(2.95, .2, 3.7, rojo, 0, 0, 0, { rz: -s * .62 }).g.translate(s * 1.2, 3.05, -1.3) });
  }
  p.push(Ca(1.4, .72, .16, pared, 0, 1.6, 0, { r: .001 }), Ca(1.4, .1, .26, bl, 0, 1.58, .02));
  const tri = new T.Shape([[-2.35, 0], [2.35, 0], [0, 1.66]].map(q => new T.Vector2(...q))); p.push({ c: pared, g: new T.ExtrudeGeometry(tri, { depth: .16, bevelEnabled: false }).translate(0, 2.28, -.08) });
  p.push(Es(.3, bl, 0, 2.85, .06, { s: [1, 1, .3] }), Es(.22, '#8fd3f0', 0, 2.85, .1, { s: [1, 1, .3] }), Ca(.5, 1.3, .5, '#c9705a', 1.25, 2.9, -1.6), Ca(.62, .14, .62, bl, 1.25, 4.15, -1.6), Ca(1.7, .14, .9, '#d9cdb6', 0, 0, .5));
  // caminito de piedras, árboles, arbustos y cerco
  for (let i = 0; i < 13; i++) p.push(Ci(.52, .55, .05, i % 2 ? '#efe2c4' : '#e3d3b0', Math.sin(i * 1.1) * .16, 0, 1.35 + i * .82, { s: [1.25, 1, .72] }));
  const arbol = (x, z, k, c) => p.push(Ci(.16 * k, .22 * k, 1.4 * k, '#8b5e3c', x, 0, z), Es(1.05 * k, c, x, 2.1 * k, z), Es(.75 * k, tono(c, .12), x + .55 * k, 2.6 * k, z + .2), Es(.7 * k, tono(c, -.08), x - .6 * k, 2.4 * k, z));
  arbol(-4.6, -1.5, 1.25, '#5fae57'); arbol(4.9, -2.4, 1.5, '#4f9f58'); arbol(-7.5, -6, 1.8, '#72b953'); arbol(8.5, -7, 2, '#5fae57'); arbol(5.6, 2.6, .85, '#f2a5b5'); arbol(-2.5, -8, 1.9, '#4f9f58');
  for (const [x, z, r] of [[-2.9, .7, .5], [2.95, .75, .52], [-3.4, 4.8, .42], [3.3, 5.6, .4]]) { p.push(Es(r, '#6db65a', x, r * .55, z, { s: [1.25, .85, 1] })); for (let i = 0; i < 7; i++) p.push(Es(.07, ['#ff8f8a', '#fff', '#ffd45e'][i % 3], x + Math.cos(i * 2.4) * r, r * .6 + Math.sin(i * 1.7) * r * .35 + .1, z + Math.abs(Math.sin(i * 2.4)) * r * .85)); }
  for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) p.push(Ca(.22, .7, .06, '#fffaf0', s * (3.2 + i * .36), 0, 2.6, { r: .02 })); p.push(Ca(4.3, .08, .05, '#fffaf0', s * 5.2, .42, 2.57), Ca(4.3, .08, .05, '#fffaf0', s * 5.2, .17, 2.57)); }
  for (const [x, r] of [[-16, 9], [2, 12], [19, 10]]) p.push(Es(r, '#a5d983', x, -r * .55, -26, { s: [1.5, 1, .6] }));
  e.add(malla(p));
  const dentro = new T.Mesh(new T.PlaneGeometry(1.5, 1.8), new T.MeshBasicMaterial({ color: '#ffd98a' })); dentro.position.set(0, .85, -1.5); e.add(dentro); const piso = malla([Ca(4.3, .06, 2.7, '#d9a066', 0, 0, -1.4)]); e.add(piso);
  const puerta = new T.Group(); puerta.position.set(-.57, .07, 0); puerta.add(malla([Ca(1.14, 1.5, .09, '#2f8f87', .57, 0, 0), Ca(.8, .5, .11, '#46a79f', .57, .85, 0), Ca(.8, .55, .11, '#46a79f', .57, .15, 0), Es(.055, '#f3c64f', 1, .75, .08)])); e.add(puerta);
  const nubes = [[-7, 7.5, -16, 1.1], [6, 8.6, -18, 1.3], [0, 10.5, -20, .9]].map(([x, y, z, k]) => { const m = malla([Es(1.3, '#fff', 0, 0, 0, { s: [1.3, .6, 1] }), Es(1, '#fff', 1.4, -.1, .2, { s: [1.2, .55, 1] }), Es(.9, '#fff', -1.4, -.15, 0, { s: [1.2, .5, 1] })], false); m.position.set(x, y, z); m.scale.setScalar(k); e.add(m); return m; });
  const humo = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.SphereGeometry(.24, 12, 9), new T.MeshLambertMaterial({ color: '#fff', transparent: true })); e.add(m); return m; });
  const perro = new Perro({ id: 'intro', raza: 'beagle', collar: '#ee5a47', xp: 999 }); perro.feliz = 1; perro.ensuciar(0); perro.avanzar = () => {}; e.add(perro.g);
  return { e, puerta, nubes, humo, perro, cam: new T.PerspectiveCamera(34, 1, .08, 90) };
}
/** El cartel de madera con el nombre: cae con sogas, se hamaca y sube antes del salto. */
function cartel() {
  const e = document.createElement('div'); e.id = 'titulo'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'La casita'); const cs = ['#ee5a47', '#f2953a', '#23877f', '#3d6fb0', '#d9487d', '#4f9f58', '#8a5fc0', '#ee5a47'];
  let n = 0; e.innerHTML = `<i class="soga"></i><i class="soga"></i><div class="tabla">${['La', 'casita'].map(p => `<span>${[...p].map(l => `<b style="color:${cs[n++]}">${l}</b>`).join('')}</span>`).join(' ')}<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 34c-9 0-15 8-15 15 0 6 7 8 15 5 8 3 15 1 15-5 0-7-6-15-15-15Z"/><ellipse cx="13" cy="31" rx="6" ry="8"/><ellipse cx="25" cy="18" rx="6.5" ry="9"/><ellipse cx="39" cy="18" rx="6.5" ry="9"/><ellipse cx="51" cy="31" rx="6" ry="8"/></svg></div>`;
  document.body.append(e); const ls = [...e.querySelectorAll('b')]; let sube = 0;
  return { mover(t, dt) { if (t > 4.3) sube += dt; const u = Math.max(0, t - .45), cae = u ? 1 - Math.exp(-u * 4.2) * Math.cos(u * 9) : 0, w = u * 3.1; e.style.transform = `translate(-50%, ${(cae - 1) * 130 - (sube * 3.4) ** 2 * 60}%) rotate(${Math.sin(w) * 5 * Math.exp(-u * .75) + Math.sin(t * 1.7) * .7}deg)`; ls.forEach((l, i) => { const v = Math.max(0, t - .95 - i * .075), k = v ? 1 - Math.exp(-v * 7) * Math.cos(v * 15) : 0; l.style.transform = `translateY(${Math.sin(t * 3 - i * .6) * 2.5 * Math.min(1, v)}%) scale(${Math.max(0, k)})`; }); }, sacar() { e.animate([{}, { transform: 'translate(-50%, -160%)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => e.remove(), 270); } };
}
/** Muestra la introducción. Termina con la pantalla tapada, lista para que aparezca el juego. */
export function presentar(ren) {
  if (quieto) return Promise.resolve();
  const A = armar(), { cam, perro: d } = A, cab = new T.Vector3(), mira = new T.Vector3(), alto = innerWidth < innerHeight; let t = 0, cierra = false, listo;
  const z0 = alto ? 19 : 12.5, z1 = alto ? 10.2 : 8.4, FIN = 5.15, letrero = cartel(); intro.viva = true;
  const terminar = async () => { if (cierra) return; cierra = true; letrero.sacar(); cv.removeEventListener('pointerdown', terminar); removeEventListener('keydown', terminar); d.cabeza.getWorldPosition(cab); cab.project(cam); const ok = t > 1.9; await iris(false, ok ? Math.max(10, Math.min(90, (cab.x + 1) * 50)) : 50, ok ? Math.max(10, Math.min(90, (1 - cab.y) * 50)) : 50); intro.viva = false; A.e.traverse(m => { m.geometry?.dispose(); }); listo(); };
  cv.addEventListener('pointerdown', terminar); addEventListener('keydown', terminar);
  intro.cuadro = (dt, T0) => {
    t += dt; if (!cierra) letrero.mover(t, dt); const ab = suave(1.15, 1.6, t);
    A.puerta.rotation.y = -1.85 * ab + (t > .8 && t < 1.15 ? Math.sin(t * 60) * .025 : 0) + Math.sin(Math.max(0, t - 1.6) * 9) * .1 * Math.exp(-Math.max(0, t - 1.6) * 4) * (t > 1.6);
    // el perro: se asoma, corre por el caminito, se sienta, ladea la cabeza y salta a la cámara
    const corre = Math.max(0, Math.min(1, (t - 1.95) / 1.75)), k = corre < .85 ? corre / .925 : 1 - (1 - corre) ** 2 / .2775, zf = z1 - (alto ? 2.3 : 2), z = mez(mez(-1.15, -.15, suave(1.35, 1.7, t)), zf, k), salto = suave(4.55, 5.1, t);
    const x = Math.sin(k * PI * 2) * .55, x2 = Math.sin(Math.min(1, k + .02) * PI * 2) * .55, andando = (corre > 0 && corre < 1) || (t > 1.35 && t < 1.7);
    d.ruta = andando ? [1] : []; d.vel += ((andando ? (corre > 0 ? 3.3 : 1.1) : 0) - d.vel) * Math.min(1, dt * 10); d.fase += dt * d.vel * 5; const pose = t < 2 ? 'parado' : salto > 0 ? 'parado' : 'sentado'; if (d.pose !== pose) { d.pose = pose; d.tp = 0; } d.tp += dt;
    d.g.position.set(x, corre > 0 && corre < 1 ? Math.abs(Math.sin(d.fase * .5)) * .16 : Math.sin(salto * PI) * .12, z + salto * (alto ? .98 : .86)); d.g.rotation.y = corre < 1 && corre > 0 ? Math.atan2(x2 - x, (zf + .15) * .02 + .001) * .8 * (1 - suave(.8, 1, corre)) : 0; d.update(dt, T0);
    if (corre >= 1 && !salto) d.cabeza.rotation.z = Math.sin(suave(3.8, 4.15, t) * PI * .5) * .36 * (1 - suave(4.35, 4.55, t));
    if (corre >= 1) d.cabeza.rotation.y = 0;
    // cámara: baja y se acerca hasta quedar a la altura de sus ojos
    d.cabeza.getWorldPosition(cab); cab.y -= salto * .05; const q = suave(.2, 3.7, t); cam.position.set(Math.sin(t * .35) * .5 * (1 - q), mez(alto ? 3.6 : 3, .98, q), mez(z0, z1, q)); mira.set(0, mez(1.75, 1, q), 0).lerp(cab, suave(2.3, 3.7, t)); cam.lookAt(mira);
    A.nubes.forEach((n, i) => n.position.x += dt * (.3 + i * .1)); A.humo.forEach((h, i) => { const u = (T0 * .35 + i / 5) % 1; h.position.set(1.25 + Math.sin(u * 5 + i) * .15 + u * .5, 4.4 + u * 2.2, -1.6); h.scale.setScalar(.5 + u * 1.3); h.material.opacity = (1 - u) * .8; });
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.render(A.e, cam); if (t > FIN) terminar();
  };
  return new Promise(r => { listo = r; iris(true, 50, 55); });
}
