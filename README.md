# Backend Developer Assignment - Microservices Architecture

This repository contains a two-service NestJS microservices solution using RabbitMQ, MongoDB (Typegoose), Docker, and Swagger.

## Tech Stack

- NestJS
- RabbitMQ
- MongoDB + Typegoose
- Docker + Docker Compose
- Swagger
- GitHub Monorepo structure

## Services

### 1) Auth Service (`apps/auth-service`)

- Register / Login / Refresh / Logout
- Access + Refresh JWT
- User profile storage (name, email, role)
- RabbitMQ RPC handler: `auth.validate_token`
- RabbitMQ event publisher: `user.created`
- Swagger: `http://localhost:3001/docs`

### 2) Product Service (`apps/product-service`)

- Product CRUD
- Product owner-based authorization
- Token validation via Auth service through RabbitMQ
- RabbitMQ event consumer: `user.created`
- Swagger: `http://localhost:3002/docs`

## Monorepo Structure

```text
backend-assignment/
  apps/
    auth-service/
    product-service/
  packages/
    shared/
  docker-compose.yml
  README.md
```

## Environment Files

Create `.env` from `.env.example` in each service.

### Auth Service `.env`

```env
PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/auth-service
JWT_ACCESS_SECRET=change-me-access-secret
JWT_REFRESH_SECRET=change-me-refresh-secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_AUTH_QUEUE=auth_queue
RABBITMQ_EVENTS_QUEUE=events_queue
```

### Product Service `.env`

```env
PORT=3002
MONGO_URI=mongodb://127.0.0.1:27017/product-service
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_AUTH_QUEUE=auth_queue
RABBITMQ_EVENTS_QUEUE=events_queue
```

## Run with Docker Compose (Recommended)

From repository root:

```bash
docker-compose up --build -d
docker-compose ps
```

Service URLs:

- Auth API: `http://localhost:3001`
- Product API: `http://localhost:3002`
- Auth Swagger: `http://localhost:3001/docs`
- Product Swagger: `http://localhost:3002/docs`
- RabbitMQ UI: `http://localhost:15672` (`guest` / `guest`)

Stop:

```bash
docker-compose down
```

## Run Locally (Without Compose)

1. Start MongoDB and RabbitMQ locally (or by Docker containers)
2. Install dependencies in each service:

```bash
cd apps/auth-service && npm install
cd ../product-service && npm install
```

3. Start services:

```bash
# terminal 1
cd apps/auth-service
npm run start:dev

# terminal 2
cd apps/product-service
npm run start:dev
```

## Inter-service Communication Flow

- Product service validates bearer token by RPC call to Auth service (`auth.validate_token`).
- Auth service emits `user.created` event after successful registration.
- Product service listens to `user.created` for cross-service event handling/logging.

## API Flow Example

1. Register user: `POST /auth/register`
2. Login: `POST /auth/login` (get `accessToken`, `refreshToken`)
3. Create product: `POST /products` with `Authorization: Bearer <accessToken>`
4. Update/Delete own product with same token
5. Refresh token: `POST /auth/refresh`

## Tests

Run critical unit tests:

```bash
npm run test:auth
npm run test:product
```

## Assignment Coverage Checklist

- [x] Independent Auth and Product services
- [x] RabbitMQ-based communication (`auth.validate_token`, `user.created`)
- [x] MongoDB + Typegoose schemas
- [x] Product owner authorization
- [x] Dockerized services
- [x] Docker Compose orchestration
- [x] `.env.example` configuration
- [x] Swagger API documentation
- [x] Postman API documentation
