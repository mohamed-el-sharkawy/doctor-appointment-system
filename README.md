# Fedis Doctor - Appointment Booking System

A NestJS-based appointment booking system with email reminders.

## Features

- User authentication (JWT)
- Provider slot management
- Appointment booking and cancellation
- Email reminders (30 minutes before appointment)
- Automatic marking of past appointments as completed/expired

## Important Notes

> **Time Zone:** All dates and times are stored and processed in **UTC (Coordinated Universal Time)**, not local Egyptian time. When creating slots or booking appointments, provide times in ISO 8601 format with UTC timezone (e.g., `2026-03-31T10:00:00Z`).

## Quick Start (Docker)

```bash
# 1. Clone the repository
git clone <repository-url>
cd fedis-docker-appointment

# 2. Create environment file
cp .env.example .env
# Edit .env with your configuration

# 3. Run with Docker
docker-compose up -d
```

The application will be available at `http://localhost:4000`

Swagger API docs: `http://localhost:4000/api`

## Local Development (without Docker)

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL and Redis (required)
docker-compose up -d db redis

# 3. Run the application
npm run start:dev
```

## License

MIT
