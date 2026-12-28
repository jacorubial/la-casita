# La casita

Juego 3D para dos: se decora una casa y se cuidan hasta dos perros, cada uno desde su dispositivo.

- `index.html`, `estilo.css`: la página.
- `js/mundo.js`: casa, pisos, paredes, luz y cámara. `js/muebles.js`: catálogo. `js/seres.js`: perros, personas y ropa.
- `js/cuidado.js`: barritas, niveles, monedas y misiones. `js/juegos.js`: baño, pelota y paseo. `js/editar.js`: modo decorar.
- `js/red.js`: guardado y sincronización. `js/config.js`: dirección y clave pública de Supabase.
- `js/clima.js`, `js/fiestas.js`: estaciones, lluvia, nieve, luces y fechas especiales. `js/lugares.js`: plaza y playa. `js/ropa.js`: ropa de personas y perros. `js/juegos2.js`: agility, cocina y peluquería. `js/social.js`: álbum, colecciones, visitas y avisos. `sw.js`: avisos al celu.
- `base2.sql`: segunda parte de la base (álbum, visitas y avisos). También se pega una sola vez.
- `base.sql`: se pega una sola vez en Supabase > SQL Editor > Run.

Cada casa tiene un código secreto que viaja en el link (`#casa=...`). El link es la llave: no publicarlo.
Usa [three.js](https://threejs.org) y supabase-js (MIT), y las tipografías Grandstander y Nunito (OFL).
