CREATE TABLE producers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE endpoints (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  url VARCHAR(255) NOT NULL,
  secret VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  endpoint_id INTEGER NOT NULL REFERENCES endpoints(id),
  event_type VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  producer_id INTEGER NOT NULL REFERENCES producers(id),
  event_type VARCHAR(255) NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE delivery_attempts (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id),
  endpoint_id INTEGER NOT NULL REFERENCES endpoints(id),
  status VARCHAR(50) NOT NULL,
  status_code INTEGER,
  response_body TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Seed Data
INSERT INTO producers (id, name)
SELECT i, 'Test Producer ' || i
FROM generate_series(1, 5000) AS i;
SELECT setval('producers_id_seq', (SELECT MAX(id) FROM producers));

INSERT INTO endpoints (id, name, url, secret, status) VALUES 
(1, 'Test Endpoint', 'http://mock-consumer:4000/webhook', 'whsec_testsecret123', 'ACTIVE');
SELECT setval('endpoints_id_seq', (SELECT MAX(id) FROM endpoints));

INSERT INTO subscriptions (endpoint_id, event_type) VALUES 
(1, 'user.created');
