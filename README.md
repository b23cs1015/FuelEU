# FuelEU Maritime Compliance Platform

This repository contains a full-stack implementation of the FuelEU Maritime compliance assignment.

## Repository Layout

- `frontend/`: React + TypeScript + Tailwind dashboard
- `backend/`: Node.js + TypeScript + PostgreSQL APIs

## Architecture Summary

Both frontend and backend follow a hexagonal structure:

- `core/domain`: entities and domain models
- `core/application`: use-cases
- `core/ports`: interfaces for dependency inversion
- `adapters/*`: inbound/outbound implementations
- `infrastructure/*`: server and DB bootstrapping

## Implemented Features

- Routes tab with filters and baseline update
- Compare tab with baseline comparison, `% difference`, compliant flag, and chart bars
- Banking tab with CB compute, bank/apply actions, and KPI cards
- Pooling tab with validity checks and pool result table
- Backend endpoints:
  - `GET /routes`
  - `POST /routes/:routeId/baseline`
  - `GET /routes/comparison`
  - `GET /compliance/cb?shipId&year`
  - `GET /compliance/adjusted-cb?shipId&year`
  - `GET /banking/records?shipId&year`
  - `POST /banking/bank`
  - `POST /banking/apply`
  - `POST /pools`

## Setup

## 1. Backend

```bash
cd backend
npm install
copy .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

## 2. Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Default URLs:

- Backend: `http://localhost:4000`
- Frontend: `http://localhost:5173`

## Testing

```bash
cd backend && npm run test
cd frontend && npm run test
```

## Sample Requests / Responses

### GET `/routes/comparison`

Response (example):

```json
{
  "targetIntensity": 89.3368,
  "items": [
    { "routeId": "R001", "ghgIntensity": 91, "percentDiff": 0, "compliant": false, "isBaseline": true },
    { "routeId": "R002", "ghgIntensity": 88, "percentDiff": -3.3, "compliant": true, "isBaseline": false }
  ]
}
```

### POST `/banking/bank`

```bash
curl -X POST http://localhost:4000/banking/bank \
  -H "Content-Type: application/json" \
  -d "{\"shipId\":\"S002\",\"year\":2024,\"amount\":1000}"
```

## Notes

- CB formula: `(Target - Actual) * (fuelConsumption * 41000)`
- Target intensity used: `89.3368 gCO2e/MJ`
