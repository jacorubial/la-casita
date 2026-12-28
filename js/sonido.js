// Sonidos y música hechos con el navegador, sin archivos de audio.
import { mem } from './red.js';
let c, sal, mus, ruido; export const son = { fx: mem.get('fx', true), musica: mem.get('musica', false) };
export function despertarAudio() {
  if (c) return c.state !== 'running' && c.resume();
  try {
    c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }); sal = c.createGain(); sal.gain.value = .5; const tope = c.createDynamicsCompressor(); tope.threshold.value = -14; tope.ratio.value = 8; tope.attack.value = .003; tope.release.value = .15; sal.connect(tope).connect(c.destination); mus = c.createGain(); mus.gain.value = 0; mus.connect(c.destination);
    ruido = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (son.musica) musica(true);
  } catch { c = null; }
}
function tono(f, t, d, o = {}) {
  const s = c.createOscillator(), g = c.createGain(); s.type = o.w || 'sine'; s.frequency.setValueAtTime(f, t); if (o.a) s.frequency.exponentialRampToValueAtTime(o.a, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .2, t + (o.at || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(o.en || sal); s.start(t); s.stop(t + d + .05);
}
function soplo(t, d, f, v, q = 1, tipo = 'bandpass') { const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = ruido; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; const at = Math.min(.012, d * .25); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(sal); s.start(t, Math.random()); s.stop(t + d); }
/** Un «guau»: voz que sube y baja, filtrada como una boca que se abre y se cierra. k: más chico el perro, más agudo. */
function guau(t, k, v = 1) {
  const s = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), f = 330 * k, d = .2; s.type = 'sawtooth';
  s.frequency.setValueAtTime(f * .8, t); s.frequency.linearRampToValueAtTime(f * 1.45, t + .045); s.frequency.exponentialRampToValueAtTime(f * .75, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .022); g.gain.setTargetAtTime(0, t + .07, .035);
  lp.type = 'lowpass'; lp.frequency.value = 2600 * Math.sqrt(k);
  const w = c.createWaveShaper(); w.curve = curva; const directo = c.createGain(); directo.gain.value = .05; s.connect(w); w.connect(directo).connect(lp);
  for (const [a, b, q, n] of [[520, 950, 2.5, .6], [1250, 1750, 4, .4]]) { const r = c.createBiquadFilter(), m = c.createGain(), e = Math.sqrt(k); r.type = 'bandpass'; r.Q.value = q; r.frequency.setValueAtTime(a * e, t); r.frequency.linearRampToValueAtTime(b * e, t + .05); r.frequency.linearRampToValueAtTime(a * e, t + d); m.gain.value = n; w.connect(r).connect(m).connect(lp); }
  lp.connect(g).connect(sal); s.start(t); s.stop(t + d + .15);
}
const curva = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6 + .35) - Math.tanh(.35));
const F = {
  toque: t => tono(520, t, .08, { a: 760, v: .12 }), poner: t => { tono(210, t, .12, { a: 120, v: .3 }); soplo(t, .06, 900, .15); }, no: t => { tono(240, t, .12, { w: 'triangle', v: .2 }); tono(180, t + .1, .16, { w: 'triangle', v: .2 }); },
  moneda: t => { tono(988, t, .09, { w: 'square', v: .06 }); tono(1319, t + .07, .25, { w: 'square', v: .06 }); }, nivel: t => [523, 659, 784, 1047].forEach((f, i) => tono(f, t + i * .1, .35, { w: 'triangle', v: .2 })),
  ladrido: (t, k = 1) => { const p = k * (.96 + Math.random() * .08); guau(t, p, .5); guau(t + .3 + Math.random() * .04, p * .94, .42); }, llanto: (t, k = 1) => tono(700 * k, t, .5, { a: 420 * k, v: .1 }),
  comer: t => { for (let i = 0; i < 9; i++) soplo(t + i * .3 + Math.random() * .06, .07, 1700 + Math.random() * 900, .3, 2); }, beber: t => { for (let i = 0; i < 10; i++) tono(420 + Math.random() * 90, t + i * .26, .07, { a: 800, v: .1 }); },
  burbuja: t => tono(380 + Math.random() * 500, t, .08, { a: 1300, v: .07 }), agua: t => soplo(t, .25, 2600, .12, .6), sacudir: t => { for (let i = 0; i < 7; i++) soplo(t + i * .11, .16, 620, .16, .7); }, cepillo: t => soplo(t, .2, 1500, .07, .6),
  mimo: t => { tono(660, t, .16, { v: .08 }); tono(880, t + .09, .2, { v: .08 }); }, tirar: t => soplo(t, .22, 1200, .2, .8), pique: t => tono(230, t, .1, { a: 130, v: .22 }), choque: t => { tono(160, t, .2, { w: 'triangle', a: 80, v: .2 }); soplo(t, .12, 420, .2, .8); }, regar: t => { for (let i = 0; i < 6; i++) soplo(t + i * .13, .14, 3600, .08, .7); }
};
/* los que se disparan sin parar al pasar el dedo no se enciman */
const PAUSA = { agua: .15, burbuja: .07, ladrido: .35, llanto: .4, tirar: .12, moneda: .06, pique: .08, sacudir: .5, cepillo: .16 }, ult = {};
export function suena(n, k) { if (c && son.fx) try { if (c.state !== 'running') return; if (c.currentTime - (ult[n] ?? -9) < (PAUSA[n] || .04)) return; ult[n] = c.currentTime; F[n]?.(c.currentTime + .01, k); } catch {} }
export function fx(b) { son.fx = b; mem.set('fx', b); }
/* música: una progresión tranquila, con melodía al azar dentro de la escala */
let reloj, paso = 0, prox = 0; const AC = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 261.6, 349.2, 440], [196, 246.9, 293.7, 349.2]], ME = [523.3, 587.3, 659.3, 784, 880, 1046.5];
export function musica(b) {
  son.musica = b; mem.set('musica', b); if (!c) return; clearInterval(reloj); mus.gain.linearRampToValueAtTime(b ? .28 : 0, c.currentTime + .6); if (!b) return; prox = c.currentTime + .1;
  reloj = setInterval(() => {
    if (prox < c.currentTime - 1) prox = c.currentTime + .1;
    while (prox < c.currentTime + .4) { const a = AC[(paso >> 3) % 4], i = paso % 8, o = { en: mus }; if (!i) a.forEach(f => tono(f / 2, prox, 2.9, { ...o, w: 'triangle', v: .1, at: .2 })); tono(a[[0, 2, 1, 3, 2, 1, 3, 2][i]], prox, .7, { ...o, v: .12 }); if (Math.random() < .38) tono(ME[(Math.random() * 6) | 0], prox + (Math.random() < .3 ? .18 : 0), .9, { ...o, v: .1 }); prox += .37; paso++; }
  }, 120);
}
/* clima */
let llu; export function lluviaSuena(k) { if (!c) return; if (!llu) { if (!k) return; const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = ruido; s.loop = true; b.type = 'lowpass'; b.frequency.value = 1500; llu = c.createGain(); llu.gain.value = 0; s.connect(b).connect(llu).connect(sal); s.start(); } llu.gain.linearRampToValueAtTime(son.fx ? k * .07 : 0, c.currentTime + .6); }
export const trueno = () => { if (c && son.fx && !document.hidden) try { const t = c.currentTime; soplo(t, 2.4, 110, .8, .5, 'lowpass'); soplo(t + .25, 1.7, 80, .6, .5, 'lowpass'); } catch {} };
