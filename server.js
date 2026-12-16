import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { server as wisp, logging } from '@mercuryworkshop/wisp-js/server';
import { uvPath } from '@titaniumnetwork-dev/ultraviolet';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, 'public');

logging.set_level(logging.WARN);
wisp.options.allow_loopback_ips = false;

const fastify = Fastify({ logger: true });

await fastify.register(fastifyStatic, {
  root: publicDir,
  prefix: '/',
});

await fastify.register(fastifyStatic, {
  root: uvPath,
  prefix: '/uv/',
  decorateReply: false,
});

fastify.server.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/wisp/')) {
    wisp.routeRequest(req, socket, head);
  } else {
    socket.destroy();
  }
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '0.0.0.0';

await fastify.listen({ port, host });