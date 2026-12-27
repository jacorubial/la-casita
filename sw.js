// Avisos al celu. El aviso llega vacío y acá se arma el texto mirando cómo está la casa. No guarda la página en memoria.
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(clients.claim()));
const H = { comida: [16, 'tiene hambre'], agua: [12, 'tiene sed'], paseo: [13, 'quiere salir a pasear'], diversion: [14, 'está aburrido y te espera'], limpieza: [48, 'necesita un baño'], energia: [22, 'se cae de sueño'] };
async function texto() {
  const x = { t: 'La casita', b: 'Te están esperando en casa.', url: './' };
  try {
    const c = await caches.open('casita-avisos'), d = await (await c.match('datos')).json(); x.url = d.url; const visto = +(await (await c.match('visto'))?.text() || 0);
    const r = await (await fetch(d.base + '/rest/v1/rpc/casita_abrir', { method: 'POST', headers: { apikey: d.clave, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_codigo: d.cod, p_version: 0 }) })).json(), D = r.datos, a = r.ahora; if (D.meta?.n) x.t = D.meta.n;
    const n = Object.keys(D).filter(k => k.startsWith('n:') && D[k].q !== d.yo && D[k].t > Math.max(visto, a - 864e5)).map(k => D[k]).sort((p, q) => q.t - p.t)[0]; if (n) { await c.put('visto', new Response(String(n.t))); x.b = `${D['j:' + n.q]?.n || 'Alguien'} te dejó una notita: "${n.x}"`; return x; }
    let peor = [101]; for (const k in D) if (k.startsWith('p:') && !D[k].dormido) for (const b in H) { const s = D[k].s?.[b]; if (!s) continue; const v = s[0] - Math.max(0, a - s[1]) / 36000 / H[b][0]; if (v < peor[0]) peor = [v, `${D[k].nombre} ${H[b][1]}.`]; } if (peor[1]) x.b = peor[0] < 35 ? peor[1] : peor[1].split(' ')[0] + ' está bien y te manda un lengüetazo.';
  } catch {} return x;
}
self.addEventListener('push', e => e.waitUntil(texto().then(x => self.registration.showNotification(x.t, { body: x.b, icon: 'icono-192.png', badge: 'icono-192.png', tag: 'casita', renotify: true, data: x.url }))));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : clients.openWindow(e.notification.data))); });
