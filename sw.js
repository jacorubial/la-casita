// Avisos al celu. El aviso llega vacío y acá se arma el texto mirando cómo está la casa. No guarda la página en memoria.
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(clients.claim()));
const H = { comida: [16, 'tiene hambre', 'comida'], agua: [12, 'tiene sed', 'agua'], paseo: [13, 'quiere salir a pasear', 'paseo'], diversion: [14, 'está aburrido', 'diversión'], limpieza: [48, 'necesita un baño', 'limpieza'], energia: [22, 'se cae de sueño', 'sueño'] };
const HOLA = [p => `${p} te está esperando en la puerta.`, p => `${p} encontró algo en la plaza. ¿Vamos a ver?`, p => `Hoy no viniste a ver a ${p}. ¿Un mimo rapidito?`, p => `${p} aprendió a poner carita de "¿jugamos?".`, p => `${p} se durmió en el sillón pensando en vos.`, p => `Hay misiones nuevas y ${p} ya está listo.`, p => `${p} quiere ir a la playa. ¿Lo llevás?`];
async function texto() {
  const x = { t: 'La casita', b: 'Te están esperando en casa.', url: './' };
  try {
    const c = await caches.open('casita-avisos'), d = await (await c.match('datos')).json(); x.url = d.url; const visto = +(await (await c.match('visto'))?.text() || 0);
    const r = await (await fetch(d.base + '/rest/v1/rpc/casita_abrir', { method: 'POST', headers: { apikey: d.clave, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_codigo: d.cod, p_version: 0 }) })).json(), D = r.datos, a = r.ahora; if (D.meta?.n) x.t = D.meta.n;
    const n = Object.keys(D).filter(k => k.startsWith('n:') && D[k].q !== d.yo && D[k].t > Math.max(visto, a - 864e5)).map(k => D[k]).sort((p, q) => q.t - p.t)[0]; if (n) { await c.put('visto', new Response(String(n.t))); x.b = `${D['j:' + n.q]?.n || 'Alguien'} te dejó una notita: "${n.x}"`; return x; }
    const f = new Date(a), hoy = `${f.getFullYear()}-${f.getMonth() + 1}-${f.getDate()}`, regalo = D['r:' + d.yo] !== hoy, ps = Object.keys(D).filter(k => k.startsWith('p:')).map(k => D[k]), partes = [];
    for (const p of ps) { if (p.dormido) continue; const mal = Object.keys(H).map(b => [b, p.s?.[b] ? p.s[b][0] - Math.max(0, a - p.s[b][1]) / 36000 / H[b][0] : 100]).filter(m => m[1] < 30).sort((m, q) => m[1] - q[1]); if (mal.length === 1) partes.push(`${p.nombre} ${H[mal[0][0]][1]}.`); else if (mal.length) partes.push(`${p.nombre} ${H[mal[0][0]][1]} y tiene baja la barra de ${H[mal[1][0]][2]}.`); }
    if (partes.length) x.b = partes.join(' ') + (regalo ? ' Y tenés un regalo sin abrir.' : ''); else if (regalo) x.b = `¡Tu regalo de hoy te espera! ${ps[0] ? ps[0].nombre + ' lo está cuidando.' : 'Entrá a abrirlo.'}`; else if (ps.length) x.b = HOLA[Math.floor(a / 864e5) % HOLA.length](ps[Math.floor(a / 864e5) % ps.length].nombre);
  } catch {} return x;
}
self.addEventListener('push', e => e.waitUntil(texto().then(x => self.registration.showNotification(x.t, { body: x.b, icon: 'icono-192.png', badge: 'icono-192.png', tag: 'casita', renotify: true, data: x.url }))));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : clients.openWindow(e.notification.data))); });
