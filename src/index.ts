import fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import routes from './routes';
import dotenv from 'dotenv';
import './worker'; // start worker

dotenv.config();

const app = fastify({ logger: true });

app.register(rateLimit, {
  // global config, overriding done per route
});

app.register(routes);

const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3000');
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`Server listening on port ${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
