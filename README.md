# SwiftParcel

SwiftParcel is a courier booking and tracking system. Customers book parcels and manage their own bookings. Agents can change hub availability and advance parcel status through the API.

The frontend uses React, React Router and Vite. The backend uses Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, node-cache and Node.js EventEmitter.

## Run locally

Start MongoDB Community Server locally or create an Atlas database and use its connection string. Use a dedicated development database for the demo seed.

```bash
cd backend
npm install
cp -n .env.example .env
```

Set `MONGO_URI` and a private random `JWT_SECRET` in `backend/.env`. Generate a secret locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Then run:

```bash
npm run seed
npm start
```

In a second terminal, from the repository root:

```bash
cd frontend
npm install
cp -n .env.example .env
npm run dev
```

Open http://localhost:5173. The seed provides demo logins `cust@swiftparcel.com` / `Cust@123` and `agent@swiftparcel.com` / `Agent@123` for a disposable local database. From the root, run `backend/scripts/smoke-test.sh` against a freshly seeded server. It creates test bookings and toggles one hub twice, so use a development instance. The frontend production build is `npm run build --prefix frontend`.

## Running the demo scripts

Run these from the repository root with the seeded local backend running:

- `./backend/scripts/demo-data.sh` creates six demo parcels across all five statuses. Run it once per development database.
- `./backend/scripts/cache-timing.sh` measures three misses and three hits in milliseconds for comparison with Postman.

## API endpoints

All paths are relative to `/api/v1`. Authenticated requests use a Bearer token.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a customer |
| POST | `/auth/login` | Public | Authenticate and obtain a one-hour JWT |
| GET | `/hubs` | Public | List hubs with a 60-second cache |
| PATCH | `/hubs/:id` | Agent | Toggle hub availability and invalidate the cache |
| POST | `/parcels` | Customer | Calculate charge and book a parcel |
| GET | `/parcels/my` | Customer | List the signed-in customer's parcels |
| PATCH | `/parcels/:id/cancel` | Parcel owner | Cancel a booked parcel |
| PATCH | `/parcels/:id/status` | Agent | Advance a parcel one step |

## Richardson Maturity Model

Level 2. The API uses resource URLs together with HTTP methods and status codes.
Responses do not contain hypermedia controls.

## Bundle size

| Build | Main JavaScript | Gzipped |
|---|---:|---:|
| Before lazy loading | 251.99 kB | 79.81 kB |
| After lazy loading | 253.10 kB | 80.33 kB |

Vite emits `AgentPanel-DRGm_i76.js` at 0.22 kB (0.18 kB gzipped). The lazy chunk is tiny because the panel is a placeholder, so the main bundle does not shrink noticeably. The build logs in `frontend/` use the same UI.

## Hub cache timings

Collect three MISS and three HIT samples in Postman. Toggle a hub through the agent endpoint or wait for the cache TTL before a fresh MISS.

| Sample | MISS (ms) | HIT (ms) |
|---|---:|---:|
| 1 | TODO | TODO |
| 2 | TODO | TODO |
| 3 | TODO | TODO |
| Average | TODO | TODO |

TODO: Compare the measured averages and explain how avoiding the MongoDB query affected response time.

## Scaling to three instances

- Each instance has its own node-cache. A PATCH invalidates only that instance's copy, so others can serve stale hub data.
- The in-process EventEmitter can lose events on a crash and provides no cross-instance delivery or retry.
- Use shared Redis for hub caching and a durable RabbitMQ or BullMQ queue for notifications so instances remain stateless.
