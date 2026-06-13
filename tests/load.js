const autocannon = require('autocannon');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5433/webhook_platform'
});

async function run() {
  console.log('Starting load test...');
  
  const instance = autocannon({
    url: 'http://localhost:3000/events',
    connections: 10,
    pipelining: 1,
    duration: 10, // 10 seconds
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    setupClient: (client) => {
      let producerId = 1;
      client.on('request', () => {
        client.setHeaders({
          'Content-Type': 'application/json',
          'X-Producer-ID': producerId.toString()
        });
        producerId = (producerId % 5000) + 1; // Cycle through 1 to 5000
      });
    },
    body: JSON.stringify({
      eventType: 'user.created',
      payload: { user_id: 1, name: 'Load Test User' }
    })
  });

  autocannon.track(instance, { renderProgressBar: true });

  instance.on('done', async (result) => {
    console.log('Load test completed.');
    console.log(`Sent ${result.requests.total} requests`);

    // Give the worker some time to process
    console.log('Waiting for worker to process queue (5s)...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    try {
      const eventsCountRes = await pool.query("SELECT COUNT(*) FROM events WHERE event_type = 'user.created'");
      const deliveryCountRes = await pool.query("SELECT COUNT(*) FROM delivery_attempts WHERE status = 'SUCCESS'");

      const eventsCount = parseInt(eventsCountRes.rows[0].count);
      const deliveryCount = parseInt(deliveryCountRes.rows[0].count);

      console.log(`Events created: ${eventsCount}`);
      console.log(`Successful deliveries: ${deliveryCount}`);

      if (eventsCount === 0) {
        console.error('No events were created!');
        process.exit(1);
      }

      const successRate = deliveryCount / eventsCount;
      console.log(`Success rate: ${(successRate * 100).toFixed(2)}%`);

      if (successRate >= 0.999) {
        console.log('Load test PASSED');
        process.exit(0);
      } else {
        console.error('Load test FAILED: Success rate is less than 99.9%');
        process.exit(1);
      }
    } catch (err) {
      console.error('Error verifying results:', err);
      process.exit(1);
    }
  });
}

run().catch(console.error);
