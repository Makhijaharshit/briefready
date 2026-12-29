# BriefReady

Clarity before development.

BriefReady turns a client message into a project brief that separates stated requirements from unclear or missing decisions. It is intended for freelancers, small teams and agencies preparing to scope a project.

## How it works

1. Paste a request and analyse it, or open the saved sample.
2. Review the X-Ray items and their supporting words from the request.
3. Record answers to open questions and inspect their impact.
4. For an online store, preview proposed coupon-code additions.
5. Edit and copy the draft brief for discussion.

The AI interprets the request. Shared JavaScript functions check quotes and apply the written dependency rules. Brief sections are generated from the current state.

## Project setup

Use Node.js 22.12 or later within the Node 22 release line. Dependency setup is owned by Harshit. Once dependencies are available:

1. Copy `.env.example` to `.env` and configure the server's provider, model and API key locally.
2. Optionally configure a fallback provider and the daily analysis limit.
3. Run `npm run dev` to start the client and server together.
4. Open the local address printed by Vite.

Keep `.env` local and out of Git. The provider receives request text during live analysis. Remove confidential information before submitting it.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development client and server |
| `npm test` | Run shared logic tests |
| `npm run build` | Build the production client |
| `npm start` | Serve the built client and API from the Node server |
| `node scripts/run-samples.js --check` | Check sample lengths, the saved analysis schema, quotes and node references offline |
| `node --env-file-if-exists=.env scripts/run-samples.js` | Run the sample requests through the configured live provider and shared analysis |
| `node --env-file-if-exists=.env scripts/run-samples.js --sample A-store.txt` | Tune the prompt using one live sample |
| `node --env-file-if-exists=.env scripts/run-samples.js --save-starter` | Replace the saved demo after one successful, validated live store analysis |

The sample runner uses live API quota. Run it manually when tuning the prompt, after the provider and shared analysis integrations are ready. It reports status counts and checks the sample-specific expectations in PRD section 14 without logging request text or model output. A mismatch sets a nonzero exit code for review.

The saved demo remains unchanged if the live store analysis or validation fails, including when the store result misses the PRD expectations.

## Repository guide

- `client/` contains the React interface.
- `server/` contains the Express API, provider integration and prompt.
- `shared/` contains the data contract, quote verification, rules, impact and brief logic.
- `test/samples/` contains sample request texts.
- `scripts/` contains the manual sample runner.
- `docs/PRD.md` contains the specification and team handoffs.

## Limits

- A verified quote proves the words occur in the request. It does not prove the AI understood them correctly.
- Confirmed means the client stated something. It does not mean they approved an agreement.
- Dependency rules and the coupon simulator currently cover online stores.
- Results can vary between AI runs. The saved sample is labelled separately.
- Live analysis sends text to a third-party AI provider.
- The brief is a draft for discussion and is not an approved agreement.
