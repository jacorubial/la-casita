// Tiras que se deslizan de costado (ambientes, acciones, muebles). En iPhone el gesto lo maneja el juego, porque Safari a veces no las deja mover.
// Además muestra flechitas cuando queda algo para ver.
const TIRAS = '#cuartos,.acc,.tabs,.fila', ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let g = null, vuelo = 0, corta = 0;
if (ios) {
  document.documentElement.classList.add('ios');
  const op = { capture: true, passive: false };
  addEventListener('touchstart', e => { cancelAnimationFrame(vuelo); const el = e.touches.length === 1 && e.target.closest?.(TIRAS), t = e.touches[0]; g = el && el.scrollWidth > el.clientWidth + 1 ? { el, x: t.clientX, y: t.clientY, s: el.scrollLeft, ux: t.clientX, ut: e.timeStamp, v: 0, va: false } : null; }, op);
  addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x; if (!g.va) { if (Math.hypot(dx, t.clientY - g.y) < 7) return; g.va = true; }
    if (e.cancelable) e.preventDefault(); g.el.scrollLeft = g.s - dx; const dt = Math.max(1, e.timeStamp - g.ut); g.v = g.v * .6 + (g.ux - t.clientX) / dt * .4; g.ux = t.clientX; g.ut = e.timeStamp;
  }, op);
  const fin = e => { const q = g; g = null; if (!q?.va) return; if (e.cancelable) e.preventDefault(); corta = performance.now(); if (e.timeStamp - q.ut > 90) return; let v = q.v, a = performance.now(), s = q.el.scrollLeft; const sigue = n => { const dt = Math.min(40, n - a); a = n; s += v * dt; q.el.scrollLeft = s; v *= Math.exp(-dt / 320); if (Math.abs(v) > .02 && q.el.isConnected) vuelo = requestAnimationFrame(sigue); }; vuelo = requestAnimationFrame(sigue); };
  addEventListener('touchend', fin, op); addEventListener('touchcancel', fin, op);
  addEventListener('click', e => { if (performance.now() - corta < 350 && e.target.closest?.(TIRAS)) { e.stopPropagation(); e.preventDefault(); } }, true);
}
const flechas = new Map();
function flecha(k, el, lado, r) {
  let b = flechas.get(k); if (!b) { b = document.createElement('button'); b.className = 'flecha'; b.setAttribute('aria-label', lado > 0 ? 'Ver más' : 'Ver anteriores'); b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${lado > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}"/></svg>`; b.onclick = () => { cancelAnimationFrame(vuelo); b.el.scrollBy({ left: lado * b.el.clientWidth * .65, behavior: 'smooth' }); }; document.body.append(b); flechas.set(k, b); }
  b.el = el; b.visto = true; b.hidden = false; b.style.left = (lado > 0 ? Math.min(innerWidth, r.right) - 38 : Math.max(0, r.left) - 6) + 'px'; b.style.top = r.top + r.height / 2 - 22 + 'px';
}
export function pintaFlechas() {
  flechas.forEach(b => b.visto = false);
  document.querySelectorAll(TIRAS).forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || el.closest('dialog')) return; const k = el.id || el.className, q = el.scrollWidth - el.clientWidth; if (q < 8) return; if (el.scrollLeft < q - 8) flecha(k + 1, el, 1, r); if (el.scrollLeft > 8) flecha(k + 0, el, -1, r); });
  flechas.forEach(b => { if (!b.visto) b.hidden = true; });
}
addEventListener('scroll', e => e.target.matches?.(TIRAS) && pintaFlechas(), true); addEventListener('resize', pintaFlechas); setInterval(pintaFlechas, 400);
