# Guía para Gemini: sonidos de "Malo Bank"

Pegá este documento completo en Gemini y después pedile los sonidos de a uno, con los pedidos de la sección 4.

## 1. Qué es el juego
Malo Bank es un juego de mesa en línea (2 a 6 personas, desde el navegador) de comprar terrenos, cobrar alquileres, construir casas y hoteles, y arruinar a los demás. Es de estilo clásico, pero ambientado en **Paraguay**: el dinero son guaraníes (Gs.), hay una cárcel, subastas, cartas de "Caja de Ahorro" y "Cuenta Corriente", y una estafa telefónica famosa dentro del juego. El humor es picaresco y simpático, con voseo paraguayo ("tirá los dados", "comprá"), nunca agresivo.

## 2. Cómo se juega (lo justo para entender los momentos)
1. En tu turno tirás dos dados y tu ficha avanza por un tablero de 40 casillas.
2. Si caés en una propiedad libre, podés comprarla; si no, se subasta al mejor postor (15 segundos, subiendo la oferta con botones).
3. Si caés en una propiedad ajena, pagás alquiler. Si juntás todos los terrenos de un color, podés construir casas y hoteles.
4. Pasar por Salida cobra Gs. 100.000. Hay cartas de premios, multas y traslados, y la casilla "Vaya a la Cárcel".
5. Se puede hipotecar, hacer tratos y quebrar. Gana el último en pie (o quien tenga más fortuna si hay límite de tiempo).

## 3. Estilo sonoro buscado
- Cálido, juguetón y de mesa de juegos; un toque de folclore paraguayo (arpa paraguaya, guitarra) solo en la melodía de ganar y de la pantalla de inicio.
- Efectos **cortos**, claros, que no cansen aunque suenen cientos de veces en una partida.
- Sin voces ni letras. Sin música de fondo molesta: si hay una pista de fondo, que sea suave y se repita sin corte.
- Volumen parejo entre todos los sonidos.

## 4. Lista de sonidos y pedidos listos para copiar
Formato pedido: MP3 o WAV, mono o estéreo, sin silencio al principio ni al final.

| Momento | Duración | Pedido |
|---|---|---|
| Tirar los dados | 1 s | "Efecto de sonido: dos dados de madera rodando y chocando sobre una mesa, sin música, 1 segundo." |
| Paso de la ficha | 0,1 s | "Un toque suave de ficha de plástico sobre un tablero de cartón, muy corto." |
| Pasar por Salida (cobrar Gs. 100.000) | 1 s | "Sonido alegre de cobro: monedas y campanita ascendente, brillante, 1 segundo." |
| Sacar una carta | 0,5 s | "Una carta de cartulina deslizándose y girando sobre una mesa, 0,5 segundos." |
| Ir a la Cárcel | 1,5 s | "Puerta de reja metálica cerrándose con un golpe, más un trombón descendente cómico." |
| Salir de la Cárcel | 1 s | "Cerrojo que se abre y tres notas ascendentes alegres." |
| Cobrar plata | 0,8 s | "Cajita registradora y monedas cayendo, corto y satisfactorio." |
| Pagar plata | 0,6 s | "Dos notas descendentes tristes con monedas que se van, suave." |
| Comprar una propiedad | 1,2 s | "Sello de goma golpeando un papel y luego campanita de éxito." |
| Empieza una subasta | 1,5 s | "Tres golpes de campana de remate, solemne y divertido." |
| Nueva oferta en la subasta | 0,2 s | "Un 'tic' agudo y limpio de botón, muy corto." |
| Nadie ofertó | 1 s | "Grillos y un viento suave, tono de decepción cómica." |
| Construir casa u hotel | 1 s | "Tres martillazos de madera sobre un bloque, simpático." |
| Hipotecar | 0,6 s | "Sello pesado de madera, grave y seco." |
| Cerrar un trato | 1 s | "Dos notas amistosas ascendentes, como un apretón de manos." |
| Quiebra | 2 s | "Trombón triste descendente, estilo dibujo animado." |
| Es tu turno | 0,6 s | "Dos notas cortas ascendentes tipo aviso amable." |
| Globo de charla | 0,1 s | "Un 'plop' de burbuja, suave y corto." |
| Reja de la Cárcel o persiana de la quiebra | 0,9 s | "Golpe de una reja de hierro que se cierra, con un poco de resonancia." |
| Señal de peligro | 0,5 s | "Alarma corta de dibujo animado, dos veces dos notas, sin asustar." |
| Martillazo del hotel | 0,1 s | "Un solo martillazo sobre madera, seco y simpático." |
| Ganar la partida | 4 s | "Fanfarria festiva con arpa paraguaya y guitarra, alegre, termina limpio." |
| Música de inicio (opcional) | 30 s | "Polka paraguaya instrumental, arpa y guitarra, ritmo alegre y tranquilo, que se pueda repetir en bucle." |

## 5. Entrega
Nombrá cada archivo igual que la primera columna en minúsculas y con guiones (por ejemplo `tirar-dados.mp3`) y pasáselos a Claude. Él los agrega al juego (carpeta `client/src/sonidos`) en lugar de los sonidos de prueba que ya trae.

Aviso: Gemini hoy está hecho sobre todo para generar **música** (Lyria 3); los efectos muy cortos pueden salir irregulares. Si alguno no te convence, probá varias veces o pedí "sonido de efecto breve, sin melodía".
