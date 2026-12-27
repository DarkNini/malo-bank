import { createServer } from 'node:http';
import { crearServidor } from './servidor';

const puerto = Number(process.env.PORT ?? 3001);
const origen = process.env.ORIGEN_CLIENTE ?? 'http://localhost:5173';

const http = createServer((_, respuesta) => {
  respuesta.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  respuesta.end('Servidor de Malo Bank en marcha\n');
});
crearServidor(http, { origen });
http.listen(puerto, () => console.log(`Malo Bank escucha en el puerto ${puerto}`));
