# Contributing to BriefReady

## Prerequisites

- Node.js 22+
- npm

## Local Development

Install dependencies and start both the Vite client and Express server:

```bash
npm install
npm run dev
```

## Useful Commands

- `npm run dev` — Run the client and server together in development mode.
- `npm test` — Run the shared logic test suite (`node:test`).
- `npm run build` — Build the production client bundle into `client/dist`.
- `npm start` — Start the production server.

## Project Structure

- `shared/` — Pure JavaScript validation, quote verification, dependency rules, graph helpers, and brief generation.
- `server/` — Express API server and LLM provider integration.
- `client/` — React + Vite + Tailwind CSS frontend.
- `test/` — Unit and acceptance tests for `shared/`.
