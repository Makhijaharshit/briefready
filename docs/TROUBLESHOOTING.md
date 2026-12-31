# Troubleshooting

## The server starts but live analysis fails

- Verify `.env` contains valid `LLM_PROVIDER`, `LLM_MODEL`, and `LLM_API_KEY` values (see `.env.example` for the expected keys).
- For offline testing without an API key, set `LLM_PROVIDER=fake`.
- If you hit rate or daily limits, wait a minute or use **View saved sample result** on the home screen.

## `npm run build` or `npm test` issues

- Confirm you are running Node.js 22 (`node --version`).
- Run `npm install` from the repository root so workspace links (`client`, `server`) are up to date.

## Port conflicts in development

- Check if another process is already listening on the default Vite or Express port and stop it before running `npm run dev`.
