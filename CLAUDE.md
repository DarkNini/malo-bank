# Proyecto: Juego de Mesa Inmobiliario Multijugador (Reglas Clásicas en Guaraníes)

## Stack Técnico
- Monorepo con `/shared` (motor de reglas puro en TypeScript), `/server` (Node.js + Socket.io) y `/client` (React + Vite + Tailwind CSS).
- Tests en Vitest dentro de `/shared` y `/server`. Desde la raíz: `npm test` y `npm run typecheck`.
- El motor es una función pura: `aplicar(estado, accion, { ahora, azar })`. El servidor pone la hora y el azar (con una fuente que no se pueda predecir), envía la acción `reloj` al llegar `proximoVencimiento(estado)` y manda a los clientes solo `vistaPublica(estado)`.
- `/server` guarda las salas en memoria: si se reinicia, se pierden las partidas en curso. Los mensajes entre cliente y servidor están en `shared/src/protocolo.ts`.
- **Para jugar:** `npm run dev` inicia el servidor y la página en `http://localhost:5173`. En producción, `npm run build` y `npm start` sirven todo desde un solo puerto (`PORT`, 3001 por defecto).
- **En internet:** `render.yaml` describe el servicio para Render (plan gratuito), publicado en `https://malo-bank.onrender.com` (cuenta de Dani). Cada fusión a `main` lo vuelve a publicar, y eso corta las partidas en curso: fusionar solo cuando Dani lo pida y nadie esté jugando. El plan gratuito lo duerme a los 15 minutos sin nadie conectado (el primero que entra espera cerca de un minuto). Node 22.
- **Registro de errores:** `docs/registro-errores.md` guarda los errores que ya ocurrieron, con su causa y qué hacer para no repetirlos. **Leelo antes de empezar** y, cuando cometas o encuentres un error nuevo, agregalo ahí en el mismo PR que lo corrige (el formato está en el archivo). Anotá solo errores reales, nunca suposiciones.
- **Trabajo en paralelo:** si hay más de un PR abierto, probá las ramas juntas (`npm run typecheck` y `npm test`) antes de pedir que se fusionen, y si un PR depende de otro, decilo al principio de su descripción. Un evento o tipo nuevo en `/shared` obliga a revisar todo lo que lo usa en `/client` y `/server`.
- **Reglas no escritas:** si una regla no está en este archivo, se le pregunta a Dani y después se escribe acá. Los datos del juego real salen de las fotos (que no van al repositorio público), no de memoria.
- **Paleta:** verde menta brillante (`#22CE83` / `#2BD98E`) y verde oscuro profundo (`#024F48`), con neutros claros y acentos de soporte. Los colores están en `client/src/estilo.css`.
- `/client` tiene diseño propio (ñandutí) y textos en español paraguayo con voseo. No copiar el arte ni los textos del juego original.
- **Imágenes** (en `client/src/imagenes`, `.webp`): `fachada` a la izquierda del inicio, `personaje` a la derecha y `estafa` en su carta. Una carta con ilustración lleva el campo `imagen` en `shared/src/cartas.ts`.
- **Personajes:** las 6 fichas son caricaturas en pixel art, en este orden: Presi Corrupto (1), Tio HC (2), Memecho (3), Don Pintos (4), Horse Jimenez (5) y El Sobrino (6). Cada una tiene `N-cuerpo.webp` (tablero, sala e inicio) y `N-cara.webp` (listas) en `client/src/imagenes/fichas`; su nombre y su color están en `client/src/piezas.tsx`. El color marca las propiedades del jugador.
- **Presentación:** al abrir la página, `Carga.tsx` muestra unos 4 segundos de animación (cuadrado con la "m" del cartel, moneda fugaz, se quiebra y sale el Presi Corrupto), con sonido (`sonarPresentacion` en `sonidos.ts`). Si el navegador bloquea el sonido, ofrece un botón para verla de nuevo con sonido. Se salta con un toque o una tecla y no aparece con `prefers-reduced-motion`.
- **Cárcel:** cuando alguien va preso, `IdaCarcel.tsx` muestra una animación sobre el tablero, con el nombre y la ficha del jugador. No bloquea los botones.
- **Animaciones** (en `client/src/estilo.css`, todas apagadas con `prefers-reduced-motion`): los personajes respiran, saltan en su turno y caminan de casilla en casilla (`gesto` en `Personaje`). Los dados son cubos 3D (`Dados.tsx`): primero terminan de rodar y recién después camina la ficha o aparece la carta.
- **Sonido** (`client/src/sonidos.ts` y `musica.ts`): 20 efectos sintetizados con Web Audio, sin archivos, que salen según los eventos de la partida y esperan a que terminen de rodar los dados (`DURACION_DADOS`). La música está en `client/public/musica` (`inicio`, `partida`, `subasta`, `victoria` y `derrota`, esta última al ir preso o quebrar, en `.mp3`). Los botones 🔊 (efectos) y 🎵 (música) se apagan por separado y guardan la elección en el navegador; en la partida van dentro del panel y en el inicio y la sala flotan abajo a la derecha. `docs/guia-sonidos-gemini.md` es la guía para pedirle sonidos a Gemini. Un evento nuevo en `shared` debe quedar contemplado en `sonidoDe`.
- **Ayuda:** `Ayuda.tsx` es una guía de 8 pasos en la que siempre hay algo para tocar (`AyudaEscenas.tsx`). Se abre desde el inicio, la sala de espera y la partida. Si cambia una regla, revisar también su paso.
- **Historial:** se abre en una ventana con un botón que muestra lo último que pasó (`Historial.tsx`).
- Todo se tiene que ver bien en computadora y en celular, parado (unos 390 px de ancho) y acostado (unos 340 px de alto), sin desplazamiento horizontal. Parado, el tablero queda fijo arriba y se achica en las subastas para que entren todos los botones. Acostado, va a la izquierda con el panel al lado. Las variantes `lado` y `bajo` de `estilo.css` marcan esos dos casos.

## Economía y Componentes Exactos
- **Moneda:** Guaraníes (`Gs.`). Formatear siempre con punto de miles (ej. `Gs. 750.000`).
- **Dinero inicial por jugador (`Gs. 750.000` en total):**
  - 10 billetes de `Gs. 500` (`5.000`)
  - 10 billetes de `Gs. 1.000` (`10.000`)
  - 13 billetes de `Gs. 5.000` (`65.000`)
  - 12 billetes de `Gs. 10.000` (`120.000`)
  - 7 billetes de `Gs. 50.000` (`350.000`)
  - 2 billetes de `Gs. 100.000` (`200.000`)
- **Paso por Salida:** `Gs. 100.000` cada vez que un jugador pasa o cae en la casilla de Salida (con dados o carta).
- **Inventario finito del Banco:**
  - 28 Títulos de Propiedad, numerados del 1 al 28:
    - **22 terrenos en 8 grupos de color:** marrón (2), azul oscuro (3), amarillo (3), verde (3), naranja (3), rojo (3), celeste (3) y violeta (2).
    - **4 transportes:** urbano, ferrocarril, fluvial y aéreo.
    - **2 servicios públicos:** ANDE y Telefonía Celular.
  - Máximo **32 casas verdes** y **12 hoteles rojos** en todo el banco. Si se agotan, hay que esperar a que alguien venda o subastar las casas limitadas al mejor postor (ver *Casas escasas* en Juego en Línea).
- **Mazos de Cartas:**
  - **Caja de Ahorro** y **Cuenta Corriente** (16 cartas cada uno, originales, con premios, multas, traslados, reparaciones y la tarjeta *"Queda libre de la Cárcel"*, que es la única conservable o vendible).
  - La carta usada vuelve al fondo de su mazo.
  - La carta de Caja de Ahorro que cobra `Gs. 100.000` es *"Recibiste una llamada de estafa"*.
  - Las cartas que envían a una "casilla No. X" se refieren al **número de título** (1 a 28), no a la posición en el tablero. Se cobra la Salida solo si se pasa por ella o se cae en ella.
- **Tablero:** 40 casillas: 28 títulos, 3 de Caja de Ahorro, 3 de Cuenta Corriente, 2 impuestos (I.V.A. `Gs. 100.000` y Renta `Gs. 50.000`, se pagan al banco) y 4 esquinas (Salida, Cárcel/Visitantes, Estacionamiento Gratuito sin efecto, Vaya a la Cárcel).

## Reglas de Negocio Obligatorias
1. **Inicio y Turnos:** 2 a 6 jugadores. Tiran los dados para definir orden. Dobles repiten turno; **3 dobles seguidos** envían directo a la Cárcel.
2. **Compra y Subasta:** Al caer en una propiedad libre, puede comprarla al precio del tablero. Si rechaza comprarla, **el banco la subasta inmediatamente al mejor postor** sin precio base (participan todos, incluso quien rechazó).
3. **Alquileres:** Si un jugador posee todas las propiedades de un mismo grupo de color sin edificar, cobra el **doble del alquiler base**. No se cobra alquiler sobre propiedades hipotecadas. Los transportes y servicios no se edifican y tienen alquiler propio:
   - **Transportes**, según cuántos tenga el dueño: 1 = `Gs. 12.500`, 2 = `Gs. 25.000`, 3 = `Gs. 50.000`, 4 = `Gs. 100.000`.
   - **Servicios:** `Gs. 200` por el número de los dados si tiene uno; `Gs. 500` por el número de los dados si tiene los dos. Se redondea hacia arriba a `Gs. 500`, porque no hay billetes más chicos.
   - **Cobro configurable al crear la partida:** por defecto, "reclamo manual" (el dueño reclama antes de que el siguiente tire los dados o pierde el cobro); la alternativa es el cobro automático.
4. **Construcciones:** Solo con monopolio de color y sin hipotecas en ese grupo. Construcción y venta **estrictamente uniforme** (creciente al construir, decreciente al vender). Venta al banco a mitad de precio. Hotel = 4 casas en cada terreno del grupo + pago del valor del hotel (máximo 1 hotel por terreno); las 4 casas del terreno vuelven al banco sin reembolso. Al vender un hotel hay que vender todas las construcciones del grupo. Para la venta y la fortuna final, un hotel vale lo que costó: 4 casas más el hotel.
5. **Comercio entre jugadores:** **Regla clave:** Solo se puede comerciar propiedades entre jugadores **una vez que el banco haya vendido todos los títulos** del tablero. Nunca se comercian terrenos con construcciones ni casas/hoteles.
6. **Hipotecas:** El banco paga la **mitad del precio** de venta. Para levantarla se paga el valor hipotecario + **10 % de interés**, **redondeando siempre hacia arriba al múltiplo de `Gs. 500` más cercano** (ej. `Gs. 41.250` -> `Gs. 41.500`; `Gs. 96.250` -> `Gs. 96.500`). Al transferir una propiedad hipotecada por quiebra, el nuevo dueño elige entre pagar de inmediato solo el 10 % y mantenerla hipotecada (al levantarla después paga valor + 10 %), o levantarla en el momento pagando valor + 10 %.
7. **Cárcel:** Se entra por casilla "Vaya a la Cárcel", carta o 3 dobles. Se sale: pagando multa de `Gs. 25.000`, usando/comprando carta *"Queda libre de la Cárcel"*, o sacando dobles en hasta 3 turnos (al 3.º turno fallido paga `Gs. 25.000` y avanza). Quien sale con un doble avanza lo que sumaron los dados y **no vuelve a tirar**. Preso sigue cobrando alquileres, construyendo e hipotecando.
8. **Quiebra y Fin de Partida:** Si debe más de lo que puede pagar, sus bienes pasan al acreedor (casas/hoteles vuelven al banco, que paga al acreedor la mitad de su valor). Si la deuda es con el banco, este subasta los bienes al mejor postor. El último en pie gana. Incluir modo opcional con **límite de tiempo** (30, 60 o 90 minutos) donde gana quien tenga mayor fortuna neta (efectivo + valor de propiedades libres + valor hipotecario de hipotecadas + precio de casas/hoteles).

## Juego en Línea
- **Subastas:**
  - 15 segundos para ofertar; el reloj se reinicia con cada oferta.
  - Monto libre en múltiplos de `Gs. 500`, mayor a la oferta anterior y nunca mayor al efectivo del jugador. No se puede hipotecar durante la subasta.
  - Interfaz: **solo botones, sin campo para escribir el monto**. Hay uno por cada billete (`+500`, `+1.000`, `+5.000`, `+10.000`, `+50.000`, `+100.000`) y se pueden pulsar varias veces y combinar (ej. `+1.000` y `+500` suman `Gs. 1.500`). Lo que se suma va por encima de la oferta actual, y el total se muestra en pantalla.
  - Un botón más grande, **Ofertar**, envía la oferta. Otro, **Borrar**, vuelve la suma a cero.
  - **Quedar fuera de la subasta:** otro botón, separado de Ofertar. Quien lo pulsa ya no puede ofertar por ese título, y quien va ganando no puede salir. Si no queda nadie más que pueda ofertar, la subasta se cierra en el momento.
  - Si nadie oferta, se repite hasta completar 3 rondas. Si sigue sin ofertas, la propiedad queda en el banco hasta que alguien vuelva a caer en ella.
- **Casas escasas:** cuando alguien compra casas, los demás tienen 10 segundos para avisar que también quieren. Si no alcanzan para todos, se subastan al mejor postor.
- **Salas:** se entra con un código de 5 letras o con el enlace `?sala=CODIGO`. Organiza quien llegó primero y sigue conectado: elige la configuración, empieza y puede iniciar otra partida. En la sala de espera cada uno elige su personaje, sin repetir.
- **Turno:** 60 segundos como máximo. Un doble renueva el tiempo, y las subastas y deudas lo pausan. Si se acaba, el juego sigue solo: tira los dados, no compra (la propiedad va a subasta), paga en vez de sacar carta o termina el turno.
- **Deudas:** 60 segundos para juntar el dinero. Si se acaban, el juego vende e hipoteca lo necesario, o declara la quiebra si no alcanza.
- **Desconexión:** se puede volver al mismo lugar durante 3 minutos; después, el jugador queda en quiebra. En la sala de espera, el lugar se guarda 30 segundos. Una sala sin nadie conectado se borra a los 10 minutos.
