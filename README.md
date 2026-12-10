# Sportzzz

Sportzzz is a full-stack sports match dashboard for viewing match information,
following a selected match, and reading recent commentary in a live feed.
The React frontend polls the Express API for the match list and uses a
WebSocket connection for match-scoped commentary broadcasts.

The project is intended for developers building or demonstrating real-time
match data applications, and for local experimentation with Express, Drizzle
ORM, PostgreSQL, WebSockets, and Arcjet protection.

## Key Features

- Lists matches from PostgreSQL, ordered by most recent creation time.
- Creates new matches through `POST /matches`.
- Derives an initial match status from its start and end times:
  `scheduled`, `live`, or `finished`.
- Displays match details and scores in a paginated React dashboard.
- Polls the match list every five seconds and identifies newly added matches.
- Loads existing commentary for the selected match.
- Streams new match commentary over WebSockets after a match is selected.
- Supports subscribing and unsubscribing from individual matches.
- Reconnects the frontend WebSocket with exponential backoff.
- Applies Arcjet HTTP and WebSocket protection when a valid Arcjet key is
  configured.

## How It Works

1. The Express server starts an HTTP server and mounts the match and
   commentary routers.
2. Match and commentary records are read and written through Drizzle ORM.
3. `GET /matches` returns the match list. The frontend refreshes it every five
   seconds.
4. Selecting a match calls `GET /matches/:id/commentary` and opens that match
   to the live commentary panel.
5. The frontend sends a WebSocket `subscribe` message containing the match ID.
6. When commentary is added through `POST /matches/:id/commentary`, the server
   broadcasts a `commentary` payload to subscribers of that match.
7. Creating a match broadcasts a `match_created` payload to all WebSocket
   clients. The current React handler does not process that event directly;
   the match list polling cycle discovers the new record.

## Technology Stack

### Backend

- Node.js with ES modules
- Express 5
- PostgreSQL
- Drizzle ORM and Drizzle Kit
- `node-postgres` (`pg`)
- `ws` WebSocket server
- Zod request validation
- Arcjet Node SDK
- APM Insight
- `dotenv`

### Frontend

- React 19
- TypeScript
- Vite 6
- React DOM
- Tailwind classes/configuration loaded from the browser
- Native Fetch API
- Native browser WebSocket API

## Project Architecture

```text
sportzzz/
├── src/
│   ├── index.js                  Express entry point
│   ├── arcjet.js                 HTTP and WebSocket Arcjet protection
│   ├── db/
│   │   ├── db.js                 PostgreSQL pool and Drizzle instance
│   │   └── schema.js             Match and commentary tables
│   ├── routes/
│   │   ├── matchRouter.js        /matches endpoints
│   │   └── commentary.js         /matches/:id/commentary endpoints
│   ├── validation/               Zod schemas
│   ├── utils/match-status.js     Initial status calculation
│   └── ws/server.js              WebSocket upgrade and subscriptions
├── sportzz-frontend/
│   ├── App.tsx                   Dashboard composition
│   ├── components/               Match cards and live feed
│   ├── hooks/                    REST polling and WebSocket state
│   ├── services/api.ts           REST API calls
│   ├── constants.ts              API, WebSocket, and reconnect settings
│   └── vite.config.ts            Vite development server configuration
├── drizzle/
│   ├── 0000_gorgeous_miss_america.sql
│   └── meta/
├── tests/
│   └── matches.validation.test.js
├── .env.example
├── drizzle.config.js
└── package.json
```

## Prerequisites

- Node.js and npm
- A reachable PostgreSQL database
- An Arcjet key for server startup
- Optional: an APM Insight configuration for application monitoring

No minimum Node.js version is declared in the project.

## Installation

Install the backend dependencies from the repository root:

```sh
npm install
```

Install the frontend dependencies:

```sh
cd sportzz-frontend
npm install
cd ..
```

## Environment Variables

### Backend

Create a root `.env` file based on [.env.example](.env.example):

```dotenv
DATABASE_URL="postgresql://<user>:<password>@<host>/<database>?sslmode=require"
PORT=8000
HOST=0.0.0.0
ARCJET_KEY=<your_arcjet_key>
ARCJET_MODE=DRY_RUN
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Drizzle and `node-postgres`. Placeholder connection strings are rejected at startup. |
| `PORT` | No | Express HTTP and WebSocket port. Defaults to `8000`. |
| `HOST` | No | Listen address. Defaults to `0.0.0.0`. |
| `ARCJET_KEY` | Yes | Arcjet key. The server throws at startup if it is missing. |
| `ARCJET_MODE` | No | Set to `DRY_RUN` for a dry-run security mode. Any other value uses `LIVE`. |

Do not commit the real `.env` file or any credentials.

### Frontend

The frontend defaults to `http://localhost:8000` and
`ws://localhost:8000/ws`, so no frontend environment file is required for the
default local setup.

Optional frontend variables may be placed in
`sportzz-frontend/.env.local` or another Vite environment file:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000/ws
VITE_DEV_PORT=3000
VITE_DEV_HOST=0.0.0.0
```

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | REST API base URL. |
| `VITE_WS_BASE_URL` | WebSocket URL. |
| `VITE_DEV_PORT` | Vite development server port. Defaults to `3000`. |
| `VITE_DEV_HOST` | Vite development server host. Defaults to `0.0.0.0`. |

The Vite configuration also references `GEMINI_API_KEY`, but no Gemini SDK or
application feature in this codebase currently consumes that key.

## Database Setup

Generate a migration:

```sh
npm run db:generate
```

Apply migrations:

```sh
npm run db:migrate
```

Open Drizzle Studio:

```sh
npm run db:studio
```

The migration in `drizzle/0000_gorgeous_miss_america.sql` creates:

- A `match_status` PostgreSQL enum with `scheduled`, `live`, and `finished`
- A `matches` table
- A `commentary` table
- A cascade foreign key from commentary to matches
- Match status/start-time and commentary match/sequence indexes

## Running Locally

Start the backend in watch mode:

```sh
npm run dev
```

Or start it once:

```sh
npm start
```

The server defaults to `http://localhost:8000`. The WebSocket endpoint is
`ws://localhost:8000/ws`.

In a second terminal, start the frontend:

```sh
cd sportzz-frontend
npm run dev
```

The Vite server defaults to `http://localhost:3000`.

Build the frontend for production:

```sh
cd sportzz-frontend
npm run build
npm run preview
```

## API Documentation

### Health check

```http
GET /
```

Response:

```json
{
  "message": "Hello from the Express server!"
}
```

### List matches

```http
GET /matches?limit=50
```

`limit` is an optional positive integer with a maximum of `100`. The default is
`50`.

### Create a match

```http
POST /matches
Content-Type: application/json
```

```json
{
  "sport": "Football",
  "homeTeam": "Home",
  "awayTeam": "Away",
  "startTime": "2026-10-12T10:00:00Z",
  "endTime": "2026-10-12T11:00:00Z",
  "homeScore": 0,
  "awayScore": 0
}
```

The `endTime` must be after `startTime`. `homeScore` and `awayScore` default to
`0`. A successful request returns `201` with `{ "data": ... }`.

### List match commentary

```http
GET /matches/:id/commentary?limit=100
```

`limit` is an optional positive integer with a maximum of `100`. The default is
`10`. Results are ordered by newest first.

### Create match commentary

```http
POST /matches/:id/commentary
Content-Type: application/json
```

```json
{
  "minute": 73,
  "sequence": 20,
  "period": "Second Half",
  "eventType": "goal",
  "actor": "Player Name",
  "team": "Home",
  "message": "Goal scored.",
  "metadata": {
    "assistedBy": "Player Two"
  },
  "tags": ["goal", "home"]
}
```

Required fields are `sequence`, `eventType`, and `message`. A successful request
returns `201` with `{ "data": ... }`.

## WebSocket Protocol

Connect to `/ws`. The server sends `{ "type": "welcome" }` after a successful
connection.

Subscribe to a match:

```json
{
  "type": "subscribe",
  "matchId": 1
}
```

The server replies:

```json
{
  "type": "subscribed",
  "matchId": 1
}
```

Unsubscribe:

```json
{
  "type": "unsubscribe",
  "matchId": 1
}
```

New commentary is delivered as:

```json
{
  "type": "commentary",
  "data": {
    "id": 20,
    "matchId": 1,
    "minute": 73,
    "sequence": 20,
    "period": "Second Half",
    "eventType": "goal",
    "actor": "Player Name",
    "team": "Home",
    "message": "Goal scored.",
    "metadata": {},
    "tags": ["goal", "home"]
  }
}
```

Creating a match broadcasts:

```json
{
  "type": "match_created",
  "data": {}
}
```

## Usage Guide

1. Ensure PostgreSQL and the required environment variables are available.
2. Run the database migrations.
3. Start the Express server.
4. Start the Vite frontend.
5. Open `http://localhost:3000`.
6. Use **Watch Live**, **View Match**, or **View Recap** on a match card to load
   its commentary feed and subscribe to its WebSocket updates.
7. Use **Close** to unsubscribe from the active match.
8. Use the API or a REST client to create matches and commentary.

## Testing

Run the existing validation tests:

```sh
npm test
```

The tests cover match and list validation, including status values, ID parsing,
score constraints, time ordering, and query limits.

## Known Limitations

- The frontend and backend run on separate ports. The backend does not include
  CORS middleware and the Vite configuration does not define a proxy, so a
  browser may require additional CORS/network configuration or a same-origin
  deployment setup.
- Match status is calculated when a match is created. The server does not
  continuously synchronize status as time passes.
- There is no REST endpoint for updating scores or match status. An
  `updateScoreSchema` exists, but no corresponding route is implemented.
- The frontend includes handling for a `score_update` WebSocket event, but the
  server currently does not send that event type.
- New matches are discovered by frontend polling because the current frontend
  message switch does not handle `match_created` directly.
- The frontend also contains an unused `setSubscriptions` reconnection payload
  and several event types not currently emitted by this server.
- There is no authentication or authorization layer.
- No deployment configuration is present in the repository.

## Deployment

No Dockerfile, process manifest, platform configuration, or CI workflow is
provided. Deployments must configure PostgreSQL, environment variables,
network access, the frontend API/WebSocket URLs, and the same-origin or CORS
requirements separately.

## License

The root `package.json` declares the `ISC` license. No separate `LICENSE` file
is present in the repository.

## Contributing

Contributions should:

- Keep backend and frontend behavior covered by focused tests.
- Preserve Zod validation at API boundaries.
- Use placeholder secrets and never commit real environment values.
- Run `npm test` before submitting a change.
