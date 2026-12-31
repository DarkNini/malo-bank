# Registro de errores

Acá se anotan los errores que ya ocurrieron en el proyecto, para no repetirlos. **Leelo antes de empezar a trabajar** y, si cometés o encontrás un error nuevo, agregalo al final de la lista en el mismo PR que lo corrige. Solo se anotan errores reales: nada de suposiciones ni de riesgos inventados.

## Cómo anotar un error

Usá este formato, con el número siguiente y la fecha:

```
### E-NN · Título corto (AAAA-MM-DD)
- **Qué pasó:** lo que se vio o falló.
- **Causa:** por qué ocurrió.
- **Arreglo:** qué se hizo (commit o PR).
- **Para que no se repita:** la regla concreta a seguir.
```

## Lista

### E-01 · CLAUDE.md con datos distintos al juego real (2026-12-27)
- **Qué pasó:** la primera versión de CLAUDE.md decía "6 grupos de colores + empresas de servicio público", no tenía los alquileres de transportes y servicios, ni el tablero de 40 casillas, ni qué hacer con las casas de un hotel, ni las hipotecas recibidas por quiebra.
- **Causa:** se escribió de memoria, antes de mirar las fotos del juego real.
- **Arreglo:** commit `042cb51` y PR 1 (son 8 grupos de color con 22 terrenos, 4 transportes y 2 servicios).
- **Para que no se repita:** los datos de reglas se sacan de las fotos y de `datos-banquero.json` / `reglas-banquero.md` (en los archivos del proyecto, no en el repositorio público), no de memoria. Si un valor falta, se le pregunta a Dani.

### E-02 · Valor del hotel sin confirmar (2026-12-27)
- **Qué pasó:** el motor asumió que un hotel vale su precio más las 4 casas (PR 1), pero CLAUDE.md no lo decía: era una suposición.
- **Causa:** el manual no alcanzaba para ese caso.
- **Arreglo:** Dani lo confirmó; quedó escrito en CLAUDE.md (PR 3, commit `97c7600`).
- **Para que no se repita:** cuando una regla no está en CLAUDE.md, se pregunta a Dani y recién después se escribe ahí. Una suposición del motor se anota en el PR como tal.

### E-03 · `npm run typecheck` roto al unir dos PR (2026-12-27)
- **Qué pasó:** con los PR 4 y 5 juntos, el typecheck fallaba con `TS2366` en `sonidoDe` (`client/src/sonidos.ts`).
- **Causa:** el PR 4 agregó el evento `fueraDeSubasta` en `shared/src/tipos.ts` y la función de sonidos del PR 5 no lo contemplaba. Cada PR por separado pasaba.
- **Arreglo:** commit `8b4e130` (un `default: return null`).
- **Para que no se repita:** si agregás un evento o un tipo nuevo en `shared`, buscá en `client` y `server` todo lo que hace `switch` sobre él. Y cuando hay dos PR abiertos a la vez, probá los dos juntos (`npm run typecheck` y `npm test`) antes de pedir que se fusionen.

### E-04 · Botones de sonido tapaban "Ofertar" y "Quedar fuera" en el celular (2026-12-27)
- **Qué pasó:** los botones 🔊/🎵, fijos abajo a la derecha, tapaban parte del panel de la subasta: en celular acostado quedaban sobre «Quedar fuera de la subasta» y parado sobre «Ofertar».
- **Causa:** se pusieron como elemento flotante sin revisar las pantallas chicas ni el panel nuevo del PR 4.
- **Arreglo:** commit `3982fcd`: durante la partida van dentro del panel, en la fila de «¿Cómo se juega?»; solo en el inicio y la sala quedan flotantes.
- **Para que no se repita:** cualquier elemento fijo o flotante se prueba en 390 px parado y 340 px de alto acostado, con la subasta abierta (ver CLAUDE.md).

### E-05 · Sonidos antes de que terminaran de rodar los dados (2026-12-27)
- **Qué pasó:** al revisar los PR 4 y 5 juntos se vio que los sonidos de pasos y carta podían sonar antes de que la ficha caminara o apareciera la carta.
- **Causa:** el PR 4 hizo que los dados rueden 1,2 s (`DURACION_DADOS` hoy en `shared/src/tiempos.ts`) y los sonidos del PR 5 no lo sabían.
- **Arreglo:** commit `8b4e130`: los sonidos esperan a que terminen de rodar.
- **Para que no se repita:** todo lo que aparece o suena por una tirada se retrasa con `DURACION_DADOS`, no con un número suelto.

### E-06 · Orden de fusión equivocado entre los PR 4 y 5 (2026-12-27)
- **Qué pasó:** a Dani se le dijo primero que alcanzaba con fusionar el PR 5, pero los nombres nuevos de los personajes ("Tio HC" y "El Sobrino") estaban solo en el PR 4. Hubo que corregir el aviso y pedir que se fusionaran los dos, el 4 y después el 5.
- **Causa:** el PR 5 se armó sobre el 4 sin decirlo en la descripción y no se revisó qué traía cada uno.
- **Arreglo:** se corrigió el aviso a Dani; los dos se fusionaron el 2026-12-27.
- **Para que no se repita:** si un PR depende de otro, se dice al principio de su descripción y en el aviso a Dani, con el orden de fusión. Antes de indicar qué fusionar, se revisan los cambios de cada rama.

### E-07 · Fusionar corta las partidas en curso (2026-12-27)
- **Qué pasó:** cada fusión a `main` vuelve a publicar el juego en Render y reinicia el servidor; las salas viven en memoria y las partidas en curso se pierden. Ocurre también cuando el servidor gratuito se duerme (a los 15 minutos sin nadie).
- **Causa:** el diseño actual (salas solo en memoria, plan gratuito de Render con redeploy automático).
- **Arreglo:** no hay; es una limitación conocida.
- **Para que no se repita:** nunca se fusiona sin avisar a Dani, y solo cuando nadie esté jugando. Esto lo decide Dani, no la sesión.

### E-08 · La música del inicio necesitaba dos toques en el celular (2026-12-29)
- **Qué pasó:** en el celular había que tocar dos veces para que empezara la música (lo notó Dani).
- **Causa:** `musica.ts` y `sonidos.ts` pedían permiso en `pointerdown`, que en pantallas táctiles no cuenta como toque para el navegador.
- **Arreglo:** PR 6: los dos usan `alPrimerGesto` (`client/src/gestos.ts`).
- **Para que no se repita:** todo lo que necesite permiso de sonido pasa por `alPrimerGesto`.

### E-09 · El resultado aparecía antes de que llegara el personaje (2026-12-29)
- **Qué pasó:** el botón de comprar, el dinero nuevo y el historial se veían mientras el personaje todavía caminaba (lo notó Dani).
- **Causa:** el servidor manda todo junto y cada parte de la pantalla usaba el último estado recibido, con esperas sueltas.
- **Arreglo:** PR 6: `client/src/secuencia.ts` muestra las cosas en orden, con tests en `client/test`.
- **Para que no se repita:** los componentes de la partida toman el estado de `usePartida()`.

### E-10 · Un jugador podía quedar con dinero negativo (2026-12-29)
- **Qué pasó:** si una subasta por quiebra interrumpía otra, quien iba ganando la primera podía gastar ese dinero y pagarla igual, con efectivo negativo. Se encontró al revisar el motor, no en una partida.
- **Causa:** al volver a la primera subasta no se controlaba que la oferta todavía se pudiera pagar.
- **Arreglo:** PR 6: la oferta se anula (`anularOferta` en `shared/src/motor.ts`) y la subasta sigue.
- **Para que no se repita:** todo pago que queda pendiente se vuelve a comprobar en el momento de cobrarlo.

### E-11 · El minuto del turno corría mientras caminaba el personaje (2026-12-29)
- **Qué pasó:** los dados, la caminata y la lectura de la carta gastaban el tiempo de quien jugaba.
- **Causa:** el motor ponía el vencimiento al momento de tirar, sin contar lo que tarda la pantalla en mostrar la jugada.
- **Arreglo:** PR 6: `esperarPantalla` (`shared/src/motor.ts`) suma ese tiempo, calculado en `shared/src/tiempos.ts`. Dani decidió que el reloj corra recién cuando el personaje llega.
- **Para que no se repita:** las duraciones que afectan al reloj se cambian solo en `shared/src/tiempos.ts`, de donde las toman la pantalla y el motor.

### E-12 · Los diálogos del inicio tapaban la presentación (2026-12-29)
- **Qué pasó:** mientras se veía la presentación aparecían encima los globos de los personajes de la vereda (lo notó Dani).
- **Causa:** los globos usaban `z-index: 70` y la presentación 60, y los personajes ya paseaban detrás. Desde que la presentación espera el primer toque (PR 8) se notaba más, porque había tiempo de sobra para que charlaran.
- **Arreglo:** PR 9: la vereda tiene su propio contexto (`isolation: isolate`) y sale recién cuando termina la presentación.
- **Para que no se repita:** un componente que usa `z-index` adentro lleva `isolation: isolate`, y al cambiar cuánto dura la presentación se mira qué pasa detrás.

### E-13 · El menú no entraba en la pantalla del celular (2026-12-29)
- **Qué pasó:** en el celular del hermano de Dani el inicio se podía deslizar hacia abajo, y a pantalla completa el juego solo se veía acostado.
- **Causa:** parado, el inicio tenía un alto mínimo de 952 px, más que casi cualquier celular; acostado, el formulario no entraba con la barra del navegador a la vista. Además, la pantalla completa y la aplicación instalada trababan el giro en horizontal.
- **Arreglo:** PR 9: el formulario ocupa lo suyo y la fachada lo que sobra; con poco alto se achica (`corto` y `petiso`). Ya no se traba el giro.
- **Para que no se repita:** se prueba también con poco alto (360×560 y 640×280), que es lo que deja la barra del navegador, no solo con la pantalla entera.

### E-14 · Sin presentación y con los personajes quietos en una compu de oficina (2026-12-30)
- **Qué pasó:** en la compu del trabajo de Dani no salía la presentación y los personajes del inicio estaban parados, igual en Chrome, Edge y Brave.
- **Causa:** con `prefers-reduced-motion` (en Windows, "Efectos de animación" apagado) el juego apaga sus animaciones, pero no lo decía ni dejaba prenderlas.
- **Arreglo:** PR 11: el inicio muestra "Ver animaciones" y el engranaje tiene su llave (`client/src/movimiento.ts`).
- **Para que no se repita:** si el juego apaga algo por un ajuste del equipo, lo dice en pantalla y deja prenderlo. Se prueba también con `reducedMotion: 'reduce'`.

### E-15 · El dueño perdía el cobro del alquiler sin llegar a ver el botón (2026-12-31)
- **Qué pasó:** con tres o más jugadores, el dueño de una calle no alcanzaba a reclamar: el que seguía tiraba los dados mientras la pantalla del dueño todavía mostraba la caminata anterior. El botón aparecía una fracción de segundo, quedaba apagado y desaparecía sin aviso. Le pasó a Dani con Joel y, según Julio, a otros. Con dos jugadores no ocurre, porque el siguiente es el mismo dueño y no puede tirar hasta ver todo.
- **Causa:** el manual dice que el cobro se pierde cuando el siguiente tira, pero el servidor no esperaba a que la pantalla del dueño mostrara el botón (las jugadas se ven una tras otra, ver `secuencia.ts`). Las pruebas de dos jugadores no lo mostraban.
- **Arreglo:** el siguiente no puede tirar hasta 5 s después de que las pantallas terminen de mostrar la jugada (`VENTANA_COBRO`, `cobroEnEspera`, `pantallaHasta`); ve "Esperando a…" con la cuenta. Pruebas en `shared/test/propiedades.test.ts` y simulación con tres celulares.
- **Para que no se repita:** una regla de "antes de que el siguiente haga X" se prueba con tres jugadores y con la pantalla de quien tiene que actuar todavía animando, no solo con la lógica.

### E-16 · El modo oscuro del navegador cambiaba los colores del juego (2026-12-31)
- **Qué pasó:** con el modo oscuro prendido, las casillas, las cartas y los paneles quedaban negros y los personajes se veían apagados (lo notó Dani).
- **Causa:** el juego no decía que tiene un solo modo, y los navegadores que oscurecen páginas por su cuenta (el tema oscuro automático de Chrome, por ejemplo) lo hacían con todo.
- **Arreglo:** PR 13: `color-scheme: only light` en `client/index.html` y `client/src/estilo.css`, y `darkreader-lock` para la extensión Dark Reader.
- **Para que no se repita:** el juego tiene solo modo claro. Se prueba también con `--blink-settings=forceDarkModeEnabled=true` en Chromium. En Samsung Internet, que tiene su propio modo oscuro, todavía no se probó.

### E-17 · Asomaba color por fuera de las esquinas de los mazos (2026-12-31)
- **Qué pasó:** en la carta de arriba de cada mazo se veía una punta azul o verde por fuera del borde blanco redondeado (lo notó Dani).
- **Causa:** el borde blanco era redondeado, pero el dibujo de abajo seguía siendo un rectángulo con las esquinas rectas.
- **Arreglo:** PR 13: el dibujo se recorta por debajo del borde (`Dorso` en `client/src/Mazos.tsx`).
- **Para que no se repita:** si un borde redondeado se dibuja encima de una imagen, la imagen se recorta con la misma forma, y se mira la esquina ampliada.
