# BriefReady: rules for coding agents

BriefReady turns a messy client message into a project brief that separates what the client said from what is undecided. The full specification is `docs/PRD.md`. Read it before writing code.

## Before you start

1. Ask which team member you are working for, if they have not said.
2. Read their work card and the step they name in PRD section 13.
3. Show a short plan listing the files you will change. Then build only that step.

## Who owns which files

Edit only the files of the person you are working for. If another file must change, stop and say what is needed and who owns it.

| Person | Owns |
|---|---|
| Harshit | all `package.json` files, `vite.config.js`, `server/index.js`, `server/llm.js`, `shared/brief.js`, `client/src/App.jsx`, `client/src/api.js`, `client/src/tabs/BriefTab.jsx` |
| Aneesh | `server/prompt.js`, `shared/schema.js`, `client/src/sample.json`, `test/samples/`, `scripts/run-samples.js`, `README.md` |
| Moksh | `shared/verifyQuote.js`, `shared/rules.js`, `shared/graph.js`, `shared/normalise.js`, `test/*.test.js`, `client/src/tabs/ImpactTab.jsx`, `client/src/components/ImpactGraph.jsx` |
| Nishita | `client/src/state.js`, `InputScreen`, `XRayTab`, `QuestionsTab` and `SimulatorTab` in `client/src/tabs/`, `client/src/index.css`, the rest of `client/src/components/` |

Exceptions: in step 1 Harshit creates placeholders for every file. In step 3 Moksh creates `shared/schema.js`, which Aneesh then owns.

## Stack

JavaScript ES modules on Node 22, React 19, Vite 8, Tailwind CSS 4, `@xyflow/react` 13, `@dagrejs/dagre`, Express 5, Zod 4, `@google/genai`. Exact versions are in PRD section 11.

- No TypeScript, Next.js, Redux, router, component library or database.
- Do not install packages. Ask Harshit.
- Tailwind 4 has no `tailwind.config.js`. Use `@import "tailwindcss"` and the Vite plugin.
- Use `@xyflow/react`, not `reactflow`. Use `@google/genai`, not `@google/generative-ai`.

## Commands

- `npm run dev`: client and server together
- `npm test`: shared logic tests
- `npm run build`: production build

Run `npm test` and `npm run build` before saying a step is finished. Report any failure honestly.

## Rules that must not be broken

- Use the field names in `shared/schema.js` and the handoffs in PRD section 13 exactly.
- Never show a quote that `verifyQuote` did not return.
- Never put simulated items in Confirmed scope. They always show "To be confirmed".
- Impact, rules and simulation are pure functions in `shared/`. Do not copy that logic into React components or add endpoints for it.
- API keys stay in `.env` on the server. Never print, log, commit or ask for them.
- Never log the client's request text or the AI's output.
- Never use `dangerouslySetInnerHTML`.
- Show status as text, not only colour.
- Do not weaken or delete a test to make it pass.
- Do not call the live AI API in tests or while building screens. Use `client/src/sample.json`.

Keep the code simple. The person you are working for must be able to explain it to judges.
