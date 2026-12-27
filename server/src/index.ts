import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';
import { crearServidor } from './servidor';

const puerto = Number(process.env.PORT ?? 3001);

/** La página ya compilada (`npm run build`). En desarrollo la sirve Vite. */
const pagina = sirv(fileURLToPath(new URL('../../client/dist', import.meta.url)), { dev: true });

const http = createServer((pedido, respuesta) => {
  pagina(pedido, respuesta, () => {
    respuesta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    respuesta.end('No encontrado\n');
  });
});
crearServidor(http);
http.listen(puerto, () => console.log(`Malo Bank: http://localhost:${puerto}`));
