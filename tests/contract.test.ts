import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import path from 'path';

const provider = new PactV3({
  consumer: 'SampleConsumer',
  provider: 'WebhookPlatform',
  dir: path.resolve(process.cwd(), 'pacts'),
});

async function runTest() {
  console.log('Setting up Pact test...');
  provider
    .uponReceiving('a request to deliver user.created event')
    .withRequest({
      method: 'POST',
      path: '/webhook',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': MatchersV3.string('any-signature-string'),
        'X-Webhook-Timestamp': MatchersV3.string('timestamp')
      },
      body: {
        user_id: MatchersV3.integer(123),
        email: MatchersV3.string('test@example.com')
      }
    })
    .willRespondWith({
      status: 200
    });

  try {
    await provider.executeTest(async (mockserver) => {
      console.log('Running test against mock server...');
      const response = await fetch(`${mockserver.url}/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': 'mock-signature',
          'X-Webhook-Timestamp': '1234567890'
        },
        body: JSON.stringify({
          user_id: 123,
          email: 'test@example.com'
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to verify: ${response.status}`);
      }
      console.log('Pact verification succeeded!');
    });
  } catch (err) {
    console.error('Pact test failed:', err);
    process.exit(1);
  }
}

runTest();
