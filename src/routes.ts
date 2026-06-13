import { FastifyInstance } from 'fastify';
import { query } from './db';
import { deliveryQueue } from './queue';
import crypto from 'crypto';

export default async function routes(fastify: FastifyInstance) {
  // 1. Register endpoint
  fastify.post('/endpoints', async (request, reply) => {
    const { name, url } = request.body as any;
    if (!name || !url) {
      return reply.status(400).send({ error: 'Name and url are required' });
    }

    const secret = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
    const result = await query(
      'INSERT INTO endpoints (name, url, secret, status) VALUES ($1, $2, $3, $4) RETURNING id, name, url, secret, status',
      [name, url, secret, 'ACTIVE']
    );

    return reply.status(201).send(result.rows[0]);
  });

  // 2. Publish event
  fastify.post('/events', {
    config: {
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
        keyGenerator: (req) => req.headers['x-producer-id'] as string
      }
    }
  }, async (request, reply) => {
    const producerId = request.headers['x-producer-id'];
    if (!producerId) {
      return reply.status(401).send({ error: 'Missing X-Producer-ID header' });
    }

    const { eventType, payload } = request.body as any;
    if (!eventType || !payload) {
      return reply.status(400).send({ error: 'Missing eventType or payload' });
    }

    // Verify producer exists
    const prodRes = await query('SELECT id FROM producers WHERE id = $1', [producerId]);
    if (prodRes.rows.length === 0) {
      return reply.status(401).send({ error: 'Invalid producer ID' });
    }

    const result = await query(
      'INSERT INTO events (producer_id, event_type, payload) VALUES ($1, $2, $3) RETURNING id',
      [producerId, eventType, payload]
    );
    const eventId = result.rows[0].id;

    // Find subscriptions
    const subRes = await query(
      `SELECT endpoint_id FROM subscriptions 
       WHERE event_type = $1 AND is_active = true`,
      [eventType]
    );

    for (const row of subRes.rows) {
      deliveryQueue.push({
        eventId,
        endpointId: row.endpoint_id
      });
    }

    return reply.status(202).send({
      message: 'Event accepted for processing',
      eventId
    });
  });

  // 3. Reset circuit breaker
  fastify.post('/endpoints/:id/reset-circuit-breaker', async (request, reply) => {
    const { id } = request.params as any;
    const result = await query(
      'UPDATE endpoints SET status = $1 WHERE id = $2 RETURNING id, status',
      ['ACTIVE', id]
    );

    if (result.rows.length === 0) {
      return reply.status(404).send({ error: 'Endpoint not found' });
    }

    return reply.status(200).send(result.rows[0]);
  });

  // 4. Update subscription (Optimistic locking)
  fastify.put('/subscriptions/:id', async (request, reply) => {
    const { id } = request.params as any;
    const { is_active, version } = request.body as any;

    if (version === undefined) {
      return reply.status(400).send({ error: 'Version is required' });
    }

    const result = await query(
      `UPDATE subscriptions 
       SET is_active = $1, version = version + 1, updated_at = NOW() 
       WHERE id = $2 AND version = $3 
       RETURNING *`,
      [is_active, id, version]
    );

    if (result.rows.length === 0) {
      return reply.status(409).send({ error: 'Conflict: Version mismatch or not found' });
    }

    return reply.status(200).send(result.rows[0]);
  });

  // 4.5. Create subscription
  fastify.post('/subscriptions', async (request, reply) => {
    const { endpoint_id, event_type } = request.body as any;
    if (!endpoint_id || !event_type) {
      return reply.status(400).send({ error: 'endpoint_id and event_type required' });
    }

    const result = await query(
      'INSERT INTO subscriptions (endpoint_id, event_type) VALUES ($1, $2) RETURNING *',
      [endpoint_id, event_type]
    );
    return reply.status(201).send(result.rows[0]);
  });
  
  // 5. Get deliveries
  fastify.get('/endpoints/:id/deliveries', async (request, reply) => {
    const { id } = request.params as any;
    const { limit = 10, offset = 0 } = request.query as any;

    const result = await query(
      'SELECT * FROM delivery_attempts WHERE endpoint_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [id, limit, offset]
    );
    return reply.status(200).send(result.rows);
  });

  // 6. Retry delivery
  fastify.post('/deliveries/:id/retry', async (request, reply) => {
    const { id } = request.params as any;
    
    const res = await query('SELECT event_id, endpoint_id FROM delivery_attempts WHERE id = $1', [id]);
    if (res.rows.length === 0) {
      return reply.status(404).send({ error: 'Delivery attempt not found' });
    }

    const { event_id, endpoint_id } = res.rows[0];
    
    // Add back to queue for a single fresh attempt
    deliveryQueue.push({
      eventId: event_id,
      endpointId: endpoint_id
    });

    return reply.status(202).send({ message: 'Retry accepted' });
  });

  // Healthcheck
  fastify.get('/health', async (request, reply) => {
    return reply.send({ status: 'OK' });
  });
}
