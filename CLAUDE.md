# Proyecto: Juego de Mesa Inmobiliario Multijugador (Reglas Clásicas en Guaraníes)

## Stack Técnico
- Monorepo con `/shared` (motor de reglas puro en TypeScript), `/server` (Node.js + Socket.io) y `/client` (React + Vite + Tailwind CSS).
- Tests en Vitest dentro de `/shared`, `/server` y `/client`. Desde la raíz: `npm test` y `npm run typecheck`.
- El motor es una función pura: `aplicar(estado, accion, { ahora, azar })`. El servidor pone la hora y el azar (con una fuente que no se pueda predecir), envía la acción `reloj` al llegar `proximoVencimiento(estado)` y manda a los clientes solo `vistaPublica(estado)`.
- `/server` guarda las salas en memoria: si se reinicia, se pierden las partidas en curso. Los mensajes entre cliente y servidor están en `shared/src/protocolo.ts`.
- **Para jugar:** `npm run dev` inicia el servidor y la página en `http://localhost:5173`. En producción, `npm run build` y `npm start` sirven todo desde un solo puerto (`PORT`, 3001 por defecto).
- **En internet:** `render.yaml` describe el servicio para Render (plan gratuito), publicado en `https://malo-bank.onrender.com` (cuenta de Dani). Cada fusión a `main` lo vuelve a publicar, y eso corta las partidas en curso: fusionar solo cuando Dani lo pida y nadie esté jugando. El plan gratuito lo duerme a los 15 minutos sin nadie conectado (el primero que entra espera cerca de un minuto). Node 22.
- **Registro de errores:** `docs/registro-errores.md` guarda los errores que ya ocurrieron, con su causa y qué hacer para no repetirlos. **Leelo antes de empezar** y, cuando cometas o encuentres un error nuevo, agregalo ahí en el mismo PR que lo corrige (el formato está en el archivo). Anotá solo errores reales, nunca suposiciones.
- **Trabajo en paralelo:** si hay más de un PR abierto, probá las ramas juntas (`npm run typecheck` y `npm test`) antes de pedir que se fusionen, y si un PR depende de otro, decilo al principio de su descripción. Un evento o tipo nuevo en `/shared` obliga a revisar todo lo que lo usa en `/client` y `/server`.
- **Después de cada prueba de lo publicado:** poner al día este archivo y el registro de errores, y revisar que no se contradigan (pedido de Dani).
- **Reglas no escritas:** si una regla no está en este archivo, se le pregunta a Dani y después se escribe acá. Los datos del juego real salen de las fotos (que no van al repositorio público), no de memoria.
- **Paleta:** verde menta brillante (`#22CE83` / `#2BD98E`) y verde oscuro profundo (`#024F48`), con neutros claros y acentos de soporte. Los colores están en `client/src/estilo.css`; el resto de los estilos, repartido por parte de la pantalla en `client/src/estilos/`.
- `/client` tiene diseño propio (ñandutí en la sala y la presentación, billete en el centro del tablero) y textos en español paraguayo con voseo. No copiar el arte ni los textos del juego original.
- **Imágenes** (en `client/src/imagenes`, `.webp`): `fachada` a la izquierda del inicio, `personaje` a la derecha, `centro` de fondo del tablero, `reverso-caja` y `reverso-cuenta` en los mazos, y `estafa`, `apostala`, `bache` y `santo-tomas` en sus cartas (1200×750). Una carta con ilustración lleva el campo `imagen` en `shared/src/cartas.ts` y su dibujo en `IMAGENES` (`Mazos.tsx`). Santo Tomás es la caricatura de un amigo de Dani, que dio su permiso: va el dibujo, nunca la foto.
- **Personajes:** las 6 fichas son caricaturas en pixel art, en este orden: Santini Peñini (1), Tio HC (2), Memecho (3), Don Pintos (4), Horse Jimenez (5) y El Sobrino (6). Cada una tiene en `client/src/imagenes/fichas` `N-cuerpo.webp` (quieto), `N-cara.webp` (listas), `N-festeja.webp` y `N-triste.webp` (estados de ánimo, alineados con el cuerpo) y `N-camina.webp` (4 cuadros de 320×382, para caminar); su nombre y su color están en `client/src/piezas.tsx`. El color marca las propiedades, las casas y los hoteles del jugador.
- **Presentación:** al abrir la página, `Carga.tsx` muestra unos 5 segundos de animación: se rompe la tapa del cuadrado con la "m", se asoma Santini Peñini, mira a los costados y se ríe con un globo de diálogo, sin voz: a Dani la risa sintetizada le sonó robótica (los tiempos están en `RISA`, en `Carga.tsx`, y los sonidos en `sonarPresentacion`). Va siempre con sonido (pedido de Dani): como los navegadores lo bloquean hasta el primer toque, en ese caso espera con la moneda y "Tocá para empezar", y arranca con el toque. No poner un botón de sonido. Después se salta con otro toque o una tecla y no aparece con `prefers-reduced-motion`.
- **Inicio:** los personajes caminan y conversan en la vereda (`Vereda.tsx`: `CHARLAS` son los diálogos y `ZANCADAS` el largo del paso de cada uno, para que no patinen).
- **Orden de lo que se ve** (`secuencia.ts`, con tests en `client/test`): el servidor manda todo junto y la pantalla lo muestra de a uno: dados, caminata, carta (`LECTURA_CARTA`) y recién después el dinero, los botones, el historial y los sonidos. Un componente que muestra la partida toma el estado de `usePartida()`, no el último que llegó. Lo que tarda cada cosa está en `shared/src/tiempos.ts`, que también usa el motor para el reloj del turno. Las subastas no esperan más de 4 segundos y el aviso de casas sale enseguida.
- **Turno:** `TuTurno.tsx` avisa "¡Te toca!", con el borde de la pantalla en el color del jugador y el título de la pestaña.
- **Escenas sobre el tablero** (`Escenas.tsx`), que no bloquean los botones: ida a la Cárcel (`IdaCarcel.tsx`), quiebra (`Quiebra.tsx`), hotel nuevo (`HotelNuevo.tsx`) y ganador (`Ganador.tsx`). El cartel de peligro (`Peligro.tsx`) aparece cuando se camina a 2 casillas o menos de un alquiler de `Gs. 100.000` o más, o de la mitad del efectivo.
- **Mazos:** están en el centro del tablero, como en el juego real: Cuenta Corriente arriba a la izquierda y Caja de Ahorro abajo a la derecha (`Mazos.tsx`). El fondo es el dibujo de Dani (`centro.webp`).
- **Animaciones** (en `client/src/estilos/`, todas apagadas con `prefers-reduced-motion`): los personajes respiran, festejan o se ponen tristes (`gesto` en `Personaje`), y caminan de casilla en casilla (`Fichas.tsx`; dónde se para cada uno, en `ubicaciones.ts`). `Cobros.tsx` muestra lo que se gana o se paga, y `Globos.tsx` las charlas de los que comparten casilla. Los dados son cubos 3D (`Dados.tsx`).
- **Sonido** (`client/src/sonidos.ts` y `musica.ts`): 24 efectos sintetizados con Web Audio, sin archivos, que salen según los eventos de la partida y esperan a que terminen de rodar los dados (`DURACION_DADOS`). Los que acompañan un dibujo (globo de charla, reja y persiana, alarma y martillazos) suenan desde su componente con `useSonido` (`EscenasComun.tsx`). La música está en `client/public/musica` (`inicio`, `partida`, `subasta`, `victoria` y `derrota`, esta última al ir preso o quebrar, en `.mp3`). La música y los efectos se apagan por separado y guardan la elección en el navegador: en el inicio con los botones de arriba a la izquierda, y en la sala y la partida desde el engranaje. Para pedir permiso de sonido se usa `alPrimerGesto` (`gestos.ts`), nunca `pointerdown`: en el celular no cuenta como toque. **Antes de agregar un sonido nuevo se le consulta a Dani.** `docs/guia-sonidos-gemini.md` es la guía para pedirle sonidos a Gemini. Un evento nuevo en `shared` debe quedar contemplado en `sonidoDe`.
- **Ayuda:** `Ayuda.tsx` es una guía de 8 pasos en la que siempre hay algo para tocar (`AyudaEscenas.tsx`). Se abre desde el inicio, la sala de espera y la partida. Si cambia una regla, revisar también su paso.
- **Historial:** botón redondo, con un punto rojo si hay algo nuevo, que abre una ventana (`Historial.tsx`).
- **Ajustes:** el engranaje (`Ajustes.tsx`) tiene música, sonidos, pantalla completa, ayuda y salir de la partida. Se cierra solo a los 5 segundos.
- **Celular:** los nombres de las casillas se acortan con `nombreChico` (`textos.ts`) y `Lupa.tsx` muestra en grande la casilla actual. La página se puede instalar (`client/public/manifest.webmanifest`); pantalla completa y giro están en `pantalla.ts`. La altura de la pantalla se toma de `--alto`, no de `100vh`. En iPhone no hay pantalla completa: se sugiere "Agregar a Inicio".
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
  - Máximo **32 casas** y **12 hoteles** en todo el banco (en pantalla llevan el color de su dueño). Si se agotan, hay que esperar a que alguien venda o subastar las casas limitadas al mejor postor (ver *Casas escasas* en Juego en Línea).
- **Mazos de Cartas:**
  - **Caja de Ahorro** y **Cuenta Corriente** (17 cartas cada uno, originales, con premios, multas, traslados, reparaciones y la tarjeta *"Queda libre de la Cárcel"*, que es la única conservable o vendible).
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
  - Si quien iba ganando gasta ese dinero en la subasta de una quiebra que se metió en el medio, su oferta se cae y la subasta sigue.
  - Si nadie oferta, se repite hasta completar 3 rondas. Si sigue sin ofertas, la propiedad queda en el banco hasta que alguien vuelva a caer en ella.
- **Casas escasas:** cuando alguien compra casas, los demás tienen 10 segundos para avisar que también quieren. Si no alcanzan para todos, se subastan al mejor postor.
- **Salas:** se entra con un código de 5 letras o con el enlace `?sala=CODIGO`. Organiza quien llegó primero y sigue conectado: elige la configuración, empieza y puede iniciar otra partida. En la sala de espera cada uno elige su personaje, sin repetir.
- **Turno:** 60 segundos como máximo. Un doble renueva el tiempo, y las subastas y deudas lo pausan. No corre mientras ruedan los dados, camina el personaje o se lee la carta: empieza a contar cuando llega a su casilla (lo mismo vale para el minuto de una deuda). Si se acaba, el juego sigue solo: tira los dados, no compra (la propiedad va a subasta), paga en vez de sacar carta o termina el turno.
- **Deudas:** 60 segundos para juntar el dinero. Si se acaban, el juego vende e hipoteca lo necesario, o declara la quiebra si no alcanza.
- **Desconexión:** se puede volver al mismo lugar durante 3 minutos; después, el jugador queda en quiebra. En la sala de espera, el lugar se guarda 30 segundos. Una sala sin nadie conectado se borra a los 10 minutos.
