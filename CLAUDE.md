# Proyecto: Juego de Mesa Inmobiliario Multijugador (Paraguay)

## Reglas de Negocio y Ambientación
- **Moneda:** Guaraníes ficticios (Gs. / ₲). Usar montos realistas pero redondeados para lectura rápida (ej. dinero inicial: ₲ 15.000.000; paso por Salida: ₲ 2.000.000; propiedades entre ₲ 600.000 y ₲ 4.000.000). Formatear siempre con separador de miles (ej. `₲ 1.500.000`).
- **Tablero (40 casillas):** Barrios, avenidas y puntos emblemáticos de Paraguay (ej. Palma, Mariscal López, Aviadores del Chaco, Costanera, Villa Morra, Carmelitas, Encarnación, Ciudad del Este, San Bernardino, Chaco), más terminales/servicios (ej. Terminal de Ómnibus, Aeropuerto Silvio Pettirossi, ANDE, ESSAP), impuestos, Salida, Cárcel/Comisaría y Descanso Libre.
- **Mazos de cartas (inspirados en El Banquero, 100% originales):**
  - *Suerte / Imprevistos:* Cobros, multas, avances a casillas, reparaciones por casa/hotel, salir libre de detención.
  - *Destino / Caja Común:* Premios, bonos, cobro a todos los jugadores, impuestos municipales, envío a detención.
- **Invariantes económicas:**
  - El servidor es la única autoridad del estado (dados, saldos, turnos y compras se validan en el servidor).
  - Ningún jugador puede tener saldo negativo sin entrar en resolución de deuda (hipotecar, vender casas o declarar bancarrota).
  - Construcción pareja: no se puede construir una segunda casa en un lote sin haber construido una en todos los lotes del mismo grupo de color.

## Convenciones Técnicas
- `/shared`: Tipos y motor de reglas puro en TypeScript (sin dependencias de React ni red).
- `/server`: Servidor Node.js + Socket.io que gestiona salas por código de 4 letras, reconexión y turnos.
- `/client`: Interfaz web en React + Vite + Tailwind CSS.
- Antes de dar por terminada una fase, ejecutar `npm test` para validar que las reglas no se rompieron.
