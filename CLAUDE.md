# Proyecto: Juego de Mesa Inmobiliario Multijugador (Reglas Clásicas en Guaraníes)

## Stack Técnico
- Monorepo con `/shared` (motor de reglas puro en TypeScript), `/server` (Node.js + Socket.io) y `/client` (React + Vite + Tailwind CSS).
- Tests unitarios en Vitest dentro de `/shared`.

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
  - 28 Títulos de Propiedad (6 grupos de colores distintos + empresas de servicio público).
  - Máximo **32 casas verdes** y **12 hoteles rojos** en todo el banco. Si se agotan, hay que esperar a que alguien venda o subastar las casas limitadas al mejor postor.
- **Mazos de Cartas:**
  - **Caja de Ahorro** y **Cuenta Corriente** (16 cartas cada uno, originales, con premios, multas, traslados, reparaciones y la tarjeta *"Queda libre de la Cárcel"*, que es la única conservable o vendible).

## Reglas de Negocio Obligatorias
1. **Inicio y Turnos:** 2 a 6 jugadores. Tiran los dados para definir orden. Dobles repiten turno; **3 dobles seguidos** envían directo a la Cárcel.
2. **Compra y Subasta:** Al caer en una propiedad libre, puede comprarla al precio del tablero. Si rechaza comprarla, **el banco la subasta inmediatamente al mejor postor** sin precio base (participan todos, incluso quien rechazó).
3. **Alquileres:** Si un jugador posee todas las propiedades de un mismo grupo de color sin edificar, cobra el **doble del alquiler base**. No se cobra alquiler sobre propiedades hipotecadas. (Opcional configurable: modo "reclamo manual" antes de que el siguiente tire dados o cobro automático).
4. **Construcciones:** Solo con monopolio de color y sin hipotecas en ese grupo. Construcción y venta **estrictamente uniforme** (creciente al construir, decreciente al vender). Venta al banco a mitad de precio. Hotel = 4 casas en cada terreno del grupo + pago del valor del hotel (máximo 1 hotel por terreno).
5. **Comercio entre jugadores:** **Regla clave:** Solo se puede comerciar propiedades entre jugadores **una vez que el banco haya vendido todos los títulos** del tablero. Nunca se comercian terrenos con construcciones ni casas/hoteles.
6. **Hipotecas:** El banco paga la **mitad del precio** de venta. Para levantarla se paga el valor hipotecario + **10 % de interés**, **redondeando siempre hacia arriba al múltiplo de `Gs. 500` más cercano** (ej. `Gs. 41.250` -> `Gs. 41.500`; `Gs. 96.250` -> `Gs. 96.500`). Al transferir una propiedad hipotecada por quiebra, el nuevo dueño paga el 10 % inmediato y luego el valor + 10 % si la levanta.
7. **Cárcel:** Se entra por casilla "Vaya a la Cárcel", carta o 3 dobles. Se sale: pagando multa de `Gs. 25.000`, usando/comprando carta *"Queda libre de la Cárcel"*, o sacando dobles en hasta 3 turnos (al 3.º turno fallido paga `Gs. 25.000` y avanza). Preso sigue cobrando alquileres, construyendo e hipotecando.
8. **Quiebra y Fin de Partida:** Si debe más de lo que puede pagar, sus bienes pasan al acreedor (casas/hoteles vuelven al banco). El último en pie gana. Incluir modo opcional con **límite de tiempo** donde gana quien tenga mayor fortuna neta (efectivo + valor de propiedades libres + valor hipotecario de hipotecadas + precio de casas/hoteles).
