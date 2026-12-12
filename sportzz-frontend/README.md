# Sportzzz Frontend

The Sportzzz frontend is a React 19 and TypeScript dashboard for browsing
sports matches and viewing a selected match's commentary feed. It is served by
Vite and communicates with the Express backend through REST and WebSockets.

The backend setup and API reference are documented in the
[project README](../README.md).

## Features

- Displays match cards with sport, teams, score, status, and start time.
- Supports scheduled, live, and finished match states.
- Paginates the match list with six matches per page.
- Polls `GET /matches?limit=100` every five seconds.
- Shows a temporary notification when polling discovers newly added matches.
- Preserves live score updates when matches are being watched.
- Loads recent commentary with `GET /matches/:id/commentary?limit=100`.
- Subscribes to one match at a time through the WebSocket connection.
- Automatically unsubscribes and clears the selected feed when a match finishes.
- Renders connection status and handles WebSocket reconnection with exponential backoff.
- Highlights home or away score changes for 900 milliseconds.
- Displays commentary metadata, minute, sequence, period, event type, actor,
  team, and tags.
- Includes retry and loading states for REST and commentary requests.

## Technology

- React 19
- React DOM 19
- TypeScript 5.8
- Vite 6
- Native browser `fetch`
- Native browser `WebSocket`
- Tailwind CSS loaded from the CDN in `index.html`
- Google Outfit font loaded in `index.html`

The frontend is a standalone Vite application. It has no router or state-management
library of its own; application state is composed from React hooks and component
props.

## Architecture

```text
sportzz-frontend/
├── index.html                 HTML entry point and Tailwind browser configuration
├── index.tsx                  React DOM entry point
├── App.tsx                    Dashboard layout, pagination, and page state
├── constants.ts               REST, WebSocket, and reconnect configuration
├── types.ts                   Match, commentary, and WebSocket message types
├── vite.config.ts             Vite port, host, plugin, alias, and env setup
├── components/
│   ├── MatchCard.tsx          Match details, score pulses, and watch controls
│   ├── LiveFeed.tsx           Selected-match commentary display
│   └── StatusIndicator.tsx    WebSocket connection indicator
├── hooks/
│   ├── useMatchData.ts        Match polling and REST/commentary state
│   └── useWebSocket.ts        WebSocket lifecycle and match subscriptions
├── services/
│   └── api.ts                 REST API request helpers
├── .env                       Default local frontend environment values
└── package.json               Frontend dependencies and npm scripts
```

## Data Flow

1. `useMatchData` fetches the match list on mount and every five seconds.
2. `App` slices the returned matches into pages of six cards.
3. Selecting a match with **Watch Live**, **View Match**, or **View Recap**
   sends a REST request for existing commentary.
4. `useMatchData` tells `useWebSocket` to subscribe to the selected match ID.
5. The WebSocket receives `commentary` events for that match and prepends them
   to the live feed.
6. `score_update` events update the score in the relevant match card.
7. Selecting another match unsubscribes the previous match first.
8. **Close** unsubscribes the active match and clears its feed.

The WebSocket connects to `${VITE_WS_BASE_URL}?all=1`. On reconnection, the
hook resubscribes to IDs stored in its in-memory subscription set. Reconnect
delay starts at one second and is capped at 30 seconds.

## Setup

Prerequisites:

- Node.js and npm
- The Sportzzz backend running and reachable
- PostgreSQL and backend environment variables configured for the backend

Install the frontend dependencies from this directory:

```sh
npm install
```

## Environment Variables

The included `.env` uses the default local backend:

```dotenv
VITE_API_BASE_URL="http://localhost:8000"
VITE_WS_BASE_URL="ws://localhost:8000/ws"
```

Optional Vite server settings may be added to `.env.local` or another Vite
environment file:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000/ws
VITE_DEV_PORT=3000
VITE_DEV_HOST=0.0.0.0
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | REST API base URL |
| `VITE_WS_BASE_URL` | `ws://localhost:8000/ws` | WebSocket base URL |
| `VITE_DEV_PORT` | `3000` | Vite development server port |
| `VITE_DEV_HOST` | `0.0.0.0` | Vite development server host |

The application also imports `GEMINI_API_KEY` in `vite.config.ts`, but no Gemini
SDK or Gemini feature is currently implemented. Do not add a Gemini secret
unless a corresponding integration is added.

## Running

Start the backend from the repository root:

```sh
npm run dev
```

Then start the frontend from this directory:

```sh
npm run dev
```

The default frontend URL is `http://localhost:3000`.

Create a production build:

```sh
npm run build
```

Preview the built application locally:

```sh
npm run preview
```

## Source Guide

- [App.tsx](App.tsx) composes the dashboard and owns the six-card pagination
  state.
- [components/MatchCard.tsx](components/MatchCard.tsx) formats statuses,
  displays scores, animates changed scores, and exposes watch/close controls.
- [components/LiveFeed.tsx](components/LiveFeed.tsx) renders commentary
  timestamps, event details, metadata, and tags.
- [components/StatusIndicator.tsx](components/StatusIndicator.tsx) maps
  WebSocket states to labels and indicator colors.
- [hooks/useMatchData.ts](hooks/useMatchData.ts) owns polling, match discovery,
  active match state, REST loading/error state, and live commentary state.
- [hooks/useWebSocket.ts](hooks/useWebSocket.ts) manages socket creation,
  reconnection, cleanup, and match subscriptions.
- [services/api.ts](services/api.ts) performs match and commentary requests.
- [constants.ts](constants.ts) centralizes API, WebSocket, and backoff settings.
- [types.ts](types.ts) defines all frontend data and WebSocket message shapes.
- [vite.config.ts](vite.config.ts) defines the dev server and the `@` source alias.

## REST and WebSocket Behavior

The frontend currently consumes:

- `GET /matches?limit=100`
- `GET /matches/:id/commentary?limit=100`
- WebSocket `commentary`
- WebSocket `score_update`
- WebSocket `welcome`, `subscribed`, `unsubscribed`, and `error`

The WebSocket hook sends:

```json
{ "type": "subscribe", "matchId": 1 }
```

and:

```json
{ "type": "unsubscribe", "matchId": 1 }
```

Match creation and all-client subscriptions are also supported by the backend,
but the match list is discovered through frontend polling and the current
frontend handler does not maintain a separate `match_created` state flow.

## Manual Verification

1. Start PostgreSQL and the backend.
2. Start the frontend.
3. Open `http://localhost:3000`.
4. Confirm the top-right status indicator becomes `Live Connected`.
5. Select a match and confirm `Live Commentary` loads existing entries.
6. Create a commentary event for the selected match and confirm it appears
   immediately.
7. If the backend emits a `score_update`, confirm the corresponding score
   pulses and changes.
8. Select another match and confirm the first match is unsubscribed.
9. Use **Close** and confirm the live feed returns to its empty state.

The REST and WebSocket endpoints shown in the dashboard's **Testing &
Verification** section are resolved from `constants.ts`.

## Known Limitations

- The frontend and backend run on separate origins by default. Configure CORS
  or use a same-origin/deployment proxy if the browser cannot reach both URLs.
- The Vite configuration does not currently define a REST or WebSocket proxy.
- The frontend has no test script or test suite in `package.json`.
- A `score_update` handler exists, but score updates depend on the backend
  emitting that event.
- Match statuses are not recalculated continuously by the frontend.
- Commentary and match data are held in memory and are not persisted across
  page reloads.
- The Tailwind browser CDN requires network access and is not a bundled
  Tailwind build pipeline.

## Production Deployment

Set the two `VITE_*` URL variables before building so they are embedded into
the Vite bundle:

```dotenv
VITE_API_BASE_URL=https://api.example.com
VITE_WS_BASE_URL=wss://api.example.com/ws
```

Then run `npm run build`. Deploy the generated `dist/` directory with the
Sportzzz backend or an equivalent static hosting setup. The backend must allow
the frontend origin and its WebSocket endpoint must be reachable over the
network.
