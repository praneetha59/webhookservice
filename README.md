# Webhook Delivery Platform

A robust, event-driven webhook delivery system designed for high availability and reliability. 

## Features
- **Asynchronous Job Processing**: Decoupled webhook dispatching.
- **Resilience**: Exponential backoff retries and circuit breaker patterns.
- **Security**: HMAC signature generation for webhook payload verification.
- **Data Integrity**: Optimistic locking and PostgreSQL-backed API.
- **Testing**: Consumer-driven contract testing (Pact) and load testing (Autocannon).
- **Containerized**: Fully containerized using Docker for easy local development and verification.

## Prerequisites
- Docker and Docker Compose
- Node.js (for local development outside of Docker)

## Getting Started

1. **Clone the repository** (if you haven't already).
2. **Environment Variables**: Copy `.env.example` to `.env` and fill in any required variables.
   ```bash
   cp .env.example .env
   ```
3. **Run with Docker Compose**:
   ```bash
   docker-compose up --build
   ```

## Directory Structure
- `/src`: Main application source code.
- `/mock-consumer`: A mock consumer service for testing webhook deliveries.
- `/pacts`: Consumer-driven contract tests.
- `/seeds`: Database initialization scripts.
- `/tests`: Load testing and other test scripts.

## Testing
To run the load tests:
```bash
node tests/load.js
```
