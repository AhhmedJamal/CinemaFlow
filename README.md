# CinemaFlow (`adv-learn`)

Cinema ticket booking, seat locking, and in-app credit wallet platform built as a monorepo.

## Monorepo Structure

- `apps/backend` — Laravel API (`PHP 8.4+`, Sanctum, Queues, Redis, Reverb, Pest)
- `apps/mobile` — React Native (`Expo`, TypeScript, Expo Router, TanStack Query, SecureStore)
- `docs/SRS.md` — Software Requirements Specification
- `docker/compose.yaml` — PostgreSQL, Redis, Queue Worker, Scheduler, Reverb, and Nginx configuration

## Quick Start

### Infrastructure (PostgreSQL & Redis)

```bash
docker compose -f docker/compose.yaml up -d postgres redis
```

### Backend (`apps/backend`)

```bash
cd apps/backend
composer install
php artisan migrate
php artisan serve
```

### Mobile (`apps/mobile`)

```bash
cd apps/mobile
npm install
npx expo start
```
