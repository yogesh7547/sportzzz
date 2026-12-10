# Sportzzz Frontend

This directory contains the React and TypeScript frontend for the Sportzzz
full-stack match dashboard. It lists matches from the Express API, refreshes
the list periodically, and displays match-scoped commentary in a real-time feed.

For backend setup, database migrations, API endpoints, WebSocket behavior, and
environment variables, see the [project README](../README.md).

## Features

- Match card list with live, scheduled, and finished status labels
- Six-match pagination
- Five-second REST polling for match updates
- WebSocket connection status and automatic reconnection
- Match selection and unsubscribe controls
- Existing and live commentary feed
- Score change visual highlighting
- Vite development server and production build

## Technology

- React 19
- TypeScript
- Vite 6
- Native Fetch API
- Native browser WebSockets
- Tailwind CSS browser configuration in `index.html`

## Setup

From this directory:

```sh
npm install
```

The default configuration connects to:

- REST API: `http://localhost:8000`
- WebSocket: `ws://localhost:8000/ws`
- Vite: `http://localhost:3000`

Create `.env.local` only when custom URLs or development host settings are
needed:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000/ws
VITE_DEV_PORT=3000
VITE_DEV_HOST=0.0.0.0
```

`GEMINI_API_KEY` is referenced by `vite.config.ts`, but no Gemini integration
is implemented in the frontend.

## Run

Start the backend from the repository root:

```sh
npm run dev
```

Then start the frontend:

```sh
npm run dev
```

Build and preview:

```sh
npm run build
npm run preview
```

## Main Source Files

- `App.tsx` - dashboard layout and page state
- `components/MatchCard.tsx` - match details and watch controls
- `components/LiveFeed.tsx` - selected-match commentary
- `components/StatusIndicator.tsx` - WebSocket status
- `hooks/useMatchData.ts` - REST polling, match selection, and commentary state
- `hooks/useWebSocket.ts` - WebSocket connection and reconnection
- `services/api.ts` - REST API calls
- `constants.ts` - API, WebSocket, and reconnect configuration
- `types.ts` - frontend match, commentary, and WebSocket types
