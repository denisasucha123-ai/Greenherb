# GREENHERB

Full-stack greenhouse management application for aromatic herb cultivation. It includes JWT authentication, role-based access control, Mongoose models, alert automation, audit logs, CSV/Excel herb import, report export, OpenAPI documentation, and explicit browser storage support for degraded connectivity.

## Technology

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express, Mongoose
- Database: MongoDB
- Auth: JWT with bcrypt password hashing
- API docs: OpenAPI 3.x served with Swagger UI at `/api/docs`
- Browser storage: `sessionStorage`, `localStorage`, IndexedDB, Cache API

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env
```

3. Start MongoDB locally and seed the demo dataset:

```bash
npm run seed
```

4. Run the application:

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Users

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@greenherb.test` | `Admin123!` |
| Manager | `manager@greenherb.test` | `Manager123!` |
| Technician | `tech@greenherb.test` | `Tech123!` |

## Main Features

- User login and role-based route protection.
- Administrator user management.
- Aromatic herb registration and CSV/Excel import.
- Cultivation plan management for `regular`, `emergency`, and `one-time` plans.
- Cultivation batch creation, status tracking, splitting, loss registration, and productivity calculation.
- Task registration, pending task consultation, and completion.
- Environmental measurements for temperature, humidity, and light intensity.
- Automatic alert generation when plan ranges are violated or sensor data is missing.
- Alert resolution and ignored-alert justification.
- Manual and Automatic modes for suggested or executed actions.
- Measurement, task, alert, and audit history.
- CSV and Excel report export.
- Offline/degraded client behavior using browser storage.

## Implementation Decisions

The project uses a simple Express API and a vanilla HTML/CSS/JavaScript frontend because the assignment requires these technologies and because the application must be easy to run during sprint presentations.

The backend keeps the greenhouse rules close to the domain models and routes:

- `CultivationPlan` validates the different requirements for regular, emergency, and one-time plans.
- `EnvironmentalMeasurement` creation calls the alert rule engine.
- `Alert` requires a justification when it is ignored.
- `CultivationBatch` calculates productivity from planned and harvested quantities.

The frontend is organized around the main greenhouse workflows:

- Managers create herbs, plans, and batches.
- Technicians register tasks, measurements, and losses.
- Alerts show the difference between suggested actions in Manual mode and executed actions in Automatic mode.
- The Batches screen combines status, assigned plans, task counts, measurements, losses, productivity, and planned-vs-actual time comparison.

The browser storage design was kept explicit so it can be demonstrated:

- `sessionStorage` stores the JWT for the current browser session.
- `localStorage` stores only a non-sensitive UI preference.
- IndexedDB stores cached entities, recent history, and pending offline operations.
- The service worker uses the Cache API for the app shell and selected GET API responses.

## Project Structure

```text
server/             Express API, Mongoose models, routes, middleware
public/             Vanilla frontend and service worker
docs/               Browser storage architecture document
demo-data/          Example import dataset
openapi.yaml        OpenAPI 3.x API specification
```

## Project Management Documents

- Browser storage architecture: `docs/browser-storage-architecture.md`

## Useful URLs

- App: `http://localhost:3000`
- API health: `http://localhost:3000/api/health`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI file: `openapi.yaml`

## Import Dataset

Use [demo-data/aromatic-herbs.csv](demo-data/aromatic-herbs.csv) in the Admin screen to demonstrate CSV/Excel import.
