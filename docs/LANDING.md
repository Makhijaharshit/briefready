# BriefReady landing page

**Updated:** 31 December 2026
**Code:** `client/src/LandingPage.jsx`, shown by `client/src/App.jsx`
**Related:** `docs/DESIGN.md` (its tokens, type and motion rules apply here)

**Goal:** within 5 seconds, a new visitor understands what BriefReady does.

## When it shows

| Visitor | Sees |
|---|---|
| Opens the plain URL with no saved result | Landing page |
| Clicks "Analyse a message" | Home (`#home`) |
| Clicks "See a sample result" | The saved sample on X-Ray (`#x-ray`) |
| Opens the plain URL with a saved result | Their result |
| Clicks "New message" in the workspace | Home |

## Copy (locked)

- **Name (top bar):** BriefReady, with the logo (`Brand.jsx`)
- **Lead (the page heading):** Turn messy client messages into clear, quote-ready project briefs.
- **Supporting:** Paste the WhatsApp or email. Get confirmed requirements, open questions, and what each decision holds up — before you quote.
- **Main button:** Analyse a message
- **Second button:** See a sample result
- **How it works:**
  1. Paste the client’s message
  2. See what was said, what’s unclear, and what’s missing
  3. Answer the blockers and copy the brief

## Layout

- Same page width and side padding as the app (`.page`).
- From 900 px: name at the top, then text on the left and cards on the right (5 to 7), then the three steps in a full-width row. It fills the first screen.
- Below 900 px: one column, in the order text, cards, steps.
- The heading is the lead line, not the product name, so the first thing read is what the product does.
- The top bar matches the one on Home.
- The main button is 48 px tall. Every control is at least 44 px tall.
- The text and cards rise into place once when the page opens. Nothing else enters or moves on scroll.

## The moving cards

| Action | Result |
|---|---|
| Page opens | First card shows |
| Every 4.5 seconds | Fades to the next card, in a loop |
| Mouse over the cards | Pauses; leaving continues from the same point |
| Click a card | Next card |
| Click a name | That card, and the 4.5 seconds start again |
| Click Pause / Play | Stops or restarts the cards, for keyboard and touch users |

- Each card shows one feature, with one small movement that explains it. Together they follow one client's message:

| Card | Shows | What moves |
|---|---|---|
| Message | The client's message | It arrives |
| X-Ray | The same message, marked up | Highlights appear, then Confirmed, Unclear and Missing |
| Questions | Two questions to send back | "Blocks Checkout flow until answered" appears |
| Impact | Payment gateway and Checkout flow | "Razorpay" is filled in and Blocked becomes Unblocked |
| Brief | A short brief under the app's own section names | The client's answer joins it, then "Copy brief" |

- Drawn in HTML with the app's own `AnnotatedMessage`, `StatusLabel` and `EffectRow`. No screenshots. The code is in `client/src/landing/`.
- The names replace dots, so people know what each one opens. The line under the current name fills over the 4.5 seconds.
- CSS only. The fade takes 280 ms, and each card finishes moving within 3 seconds.
- Under `prefers-reduced-motion` the cards do not move by themselves, and each one shows its finished state.
- Each card has a text summary for screen readers.
- This is a deliberate exception to "no looping effects" in `docs/DESIGN.md`, for this page only.

## Not included

- New packages, animation libraries, new colours, gradients or heavy shadows.
- Testimonials, invented numbers, or claims that a brief is complete.
- Sections below the hero.

## Checks

- [ ] Both buttons lead to the right screen, by mouse and by keyboard.
- [ ] Cards move every 4.5 seconds, pause on hover and with the button, and follow clicks.
- [ ] A saved result still opens on the plain URL and after a refresh.
- [ ] No sideways scrolling at 375, 768, 1024 and 1440 px.
- [ ] `npm test` and `npm run build` pass.
