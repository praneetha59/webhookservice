const express = require('express');
const app = express();

app.use(express.json());

let failureCount = 0;
let forceFail = false;

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.post('/webhook', (req, res) => {
  if (forceFail) {
    return res.status(503).send('Service Unavailable');
  }
  
  const signature = req.headers['x-webhook-signature'];
  if (!signature) {
    return res.status(401).send('Missing signature');
  }

  res.status(200).send('OK');
});

app.post('/config', (req, res) => {
  const { fail } = req.body;
  if (fail !== undefined) {
    forceFail = fail;
  }
  res.status(200).send({ forceFail });
});

app.listen(4000, () => {
  console.log('Mock consumer listening on port 4000');
});
