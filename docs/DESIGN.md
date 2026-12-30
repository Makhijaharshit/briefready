# BriefReady: frontend design and restructure

**For:** Harshit, Nishita, Moksh, Aneesh, and any coding agent working on the frontend
**Updated:** 30 December 2026
**Save as:** `docs/DESIGN.md`
**Mockup:** https://claude.ai/artifact/BrKkjyEtbLUtx84TL544Uh (private to Harshit until he shares it)

**Which document wins:** `docs/PRD.md` decides what the app does. This file decides how it looks and where things go, and replaces the layout in PRD section 8. Every label the PRD requires still has to appear.

**If you are a coding agent:** build one step from section 10 at a time. Use only the tokens in section 3. Do not change `shared/`, `server/` or any reducer logic. If something is not covered here, ask.

---

## 1. What is wrong today

Checked on branch `ui-upgrade` (since merged into `main`), with the saved sample, at 1360 × 820.

| Screen | Problem | Effect |
|---|---|---|
| Home | An empty box and a disabled button | A new visitor cannot see what the app does |
| X-Ray | The client's message is hidden behind a button | Nobody sees the quote check, which is the best feature |
| X-Ray | Confirmed items come first | The problems are below six settled items |
| X-Ray | Every row repeats a status menu, Edit and Delete | About 45 controls compete with the content |
| Impact | The graph shows all 20 or so nodes at once | Labels are too small to read, and the payment gateway moment is lost |
| Workspace | Banner, title, summary and buttons come before the tabs | Content starts about 300 px down on every tab |

Logic is not the problem: the app builds and all 9 tests pass.

## 2. Direction

**The client's message is the interface.** People mark up a message with a highlighter before they reply to it. BriefReady does the same: it highlights what was said and what was vague, and draws dashed boxes for what was never mentioned.

Four rules follow:

1. **Be bold in one place.** The highlighted message is the memorable part. Everything around it stays plain.
2. **Colour means status, nothing else.** Blue is confirmed, yellow is unclear, a dashed red outline is missing. Buttons are dark ink, so they never look like a status.
3. **Open problems come first.** Each screen's heading says what is still open.
4. **Show one thing at a time.** Details and controls appear for the selected item only.

## 3. Tokens

Replace the `@theme` block in `client/src/index.css` with this. It was compiled with the project's Tailwind 4 setup.

```css
@theme {
  /* Surfaces and ink */
  --color-ground: #edf1f6;   /* page */
  --color-paper: #ffffff;    /* the message, forms, the brief */
  --color-ink: #14213d;      /* text and main buttons */
  --color-ink-soft: #3b4963; /* supporting text */
  --color-ink-mute: #4a5871; /* small notes; the lightest text allowed */
  --color-rule: #d5dce8;     /* dividers only */
  --color-edge: #76839d;     /* input and button outlines */
  --color-focus: #2445d8;    /* keyboard focus only */

  /* Status: one meaning each, never decoration */
  --color-said: #cfddff;       /* confirmed: highlight */
  --color-said-ink: #17318f;
  --color-vague: #ffe07a;      /* unclear: highlight */
  --color-vague-ink: #4f3b00;
  --color-gap: #c4472a;        /* missing: dashed outline */
  --color-gap-ink: #a63217;
  --color-blocked: #fbe3dc;    /* blocked: fill */
  --color-blocked-ink: #9a2c12;

  --font-sans: "Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif;
  --font-quote: "Source Serif 4", Georgia, serif; /* only the client's own words */

  --radius-mark: 4px;     /* highlighted phrase */
  --radius-control: 10px; /* buttons, inputs, dashed boxes */
  --radius-sheet: 16px;   /* large white areas */
}
```

Rename the old uses: `brand` becomes `ink` for buttons and `focus` for outlines. Remove leftover `slate-`, `teal-`, `amber-`, `rose-` and `sky-` classes as you rebuild each screen.

**Contrast, measured** (text needs at least 4.5, outlines at least 3):

| Pair | Ratio |
|---|---|
| Ink on ground | 14.1 |
| Soft ink on ground | 8.0 |
| Mute ink on ground | 6.3 |
| Confirmed text on its highlight | 8.3 |
| Unclear text on its highlight | 8.3 |
| Missing text on ground | 6.0 |
| Blocked text on its fill | 6.2 |
| Missing outline on ground | 4.3 (outline only) |
| Input outline on white | 3.8 (outline only) |

### Type

Add to `client/index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500&display=swap">
```

| Use | Font | Size / line height | Weight |
|---|---|---|---|
| Home heading | Sans | `clamp(38px, 5vw, 64px)` / 1.04 | 700 |
| Screen heading | Sans | `clamp(30px, 3.4vw, 44px)` / 1.1 | 700 |
| Selected item title | Sans | 28 / 1.15 | 700 |
| Section heading | Sans | 18 / 1.4 | 600 |
| Body | Sans | 17 / 1.5 | 400 |
| Small notes | Sans | 14–15 / 1.5 | 400 |
| Client's message | Quote | 28 / 1.75, smaller for long messages (section 5) | 400 |

- The serif is **only** for the client's own words. If it is serif, the client wrote it.
- Headings use -0.02 to -0.03em letter spacing. No capitals-only labels.
- Hindi text falls back to the device's own font. That is expected.

### Space and shape

- Steps: 4, 8, 12, 16, 24, 32, 40, 56, 64 px.
- Page width 1232 px, with 24 px at each side (16 px on phones). Everything lines up on the same left and right edges.
- White means "a place to read or write": the message, the selected item, forms, the brief. Lists sit directly on the ground.
- No shadows or gradients. The one exception is the phone details panel, which needs a shadow to separate it.

## 4. New structure

```text
Home (#home)          message box, example result
  |
  v  Analyse message
Workspace             one 64 px bar: name, tabs, New message
  |- X-Ray (#x-ray)           what was said, what is missing
  |- Questions (#questions)   what to send, where to record answers
  |- Impact (#impact)         what each decision holds up
  |- Simulator (#simulator)   what coupon codes would add
  |- Brief (#brief)           the document to send
```

| Change | Before | After |
|---|---|---|
| Top of workspace | Banner, title, summary, three buttons, then tabs | One bar with tabs. Project name and "Saved sample result" sit beside the screen heading |
| Original request | Hidden behind a button on every tab | Always visible on X-Ray. Links on other tabs lead there |
| New request | Opens a form above the current results | "New message" goes to Home, after the existing "lose your edits?" check |
| Questions tab | Plain label | Shows the open count: "Questions 9" |
| Item controls | On every row | In the details panel, for the selected item |

**Keep:** the hash links, the refresh behaviour, the sample label, the server-down message and the "lose your edits?" check.

## 5. Screens

### Home

```text
BriefReady                              See a sample result
Project briefs from messy client messages.
Paste the message before you quote...
+-- Client's message ----+  +-- What you get back ----+
| [text box]             |  | highlighted example     |
| [ Analyse message ]    |  | Confirmed / Unclear /   |
| privacy note           |  | Missing, one line each  |
+------------------------+  +-------------------------+
```

- The example is real HTML using the same highlight styles, not a picture.
- The privacy note stays word for word as in the PRD.
- **Message box:** the text area, character count and button share one box, as in an AI chat (section 9, pick 1).
- **Loading:** keep the message in place and disabled. The button reads "Reading the message…" and the example is replaced by the progress steps (section 9, pick 2). No fake percentage.
- **Error:** shown under the box. Say what happened, that the text is still there, and offer "Try again" and "View saved sample result".

### X-Ray

```text
9 things to settle before you quote           Online store. Saved sample...
+-- What the client said ---------+   +-- Selected item ---------+
| We need an [online store with   |   | Unclear     Found by AI  |
| browsing] and [a cart]...       |   | Admin management scope   |
+---------------------------------+   | why it is unclear        |
6 missing  The client never mentioned...  question, answer box   |
+ - - - - +  + - - - - +  + - - - - +  | Edit   Change status    |
```

- **Heading:** counts open questions with `getOpenQuestions(state)`. At zero: "Every question is answered".
- **On load,** select the first high-priority open question.
- **Message size:** 28 px up to 400 characters, 22 px up to 1,200, 18 px above that. Do not cut long messages.
- **Highlights** come from `highlightMessage` (section 6). Colour follows the item's current status, so changing a status recolours the phrase. Each highlight is a real button or link that can be reached with Tab.
- **Missing** items are dashed boxes in a grid. An answered one shows "Answered".
- **Details panel:** status, origin, title, explanation, reason, question, answer box, then Edit, Change status and Delete. Reuse the current edit form and delete confirmation.
- **"Also in this project"**, below Missing, only when needed. It holds everything that has no highlight:
  - items the user added or confirmed, with "Confirmed by you, no client quote"
  - items marked "Needs review"
  - items in `unplacedIds`, with their quote
  - contradictions, showing both quotes and the question
  - exclusions
- **"Add item"** sits beside that heading, or below Missing if the section is empty.

### Questions

```text
9 questions to send the client              [ Copy questions ]
High priority
1  Which payment gateway do you want...?    [ answer      ][Save]
   Blocks checkout until answered
Medium priority
...
Answered (2)   question, answer, Clear answer
```

- Group by priority instead of repeating a priority label on every row.
- "Copy questions" is the main button. After copying it reads "Copied" for 2 seconds.
- Show "Blocks …" where the item has an active `blocks` edge.
- After saving, the row moves to Answered and focus goes to the next question.

### Impact

```text
Checkout is blocked until the client picks a payment gateway
Pick a decision        +-- Missing ----------+   Waiting on this decision
[Payment gateway  B1]  | Payment gateway     | - [Checkout flow   Blocked]
 Discount rules   10   | question            | - [Payment methods Affected]
 Customer accounts 9   | [ answer ] [Save]   | - [Payment testing Affected]
                       +---------------------+          Show the full graph
```

- **The left list** holds unresolved items that affect something: active blockers first, then by number affected using `getImpact(edges, id, "full")`.
- **The right side** shows direct effects. "Show everything affected" switches to full.
- **On load,** select the first active blocker, or the top of the list if there is none.
- **After an answer:** the red line and "Blocked" change to blue and "Unblocked", and the heading changes to match. This is the demo moment.
- **The full graph** (the existing React Flow graph) is open by default below the decision, with a "Hide the full graph" button. Zoom it to the selected node and its neighbours so labels are at least 12 px. Keep solid lines for rules and dashed for AI-suggested.
- For projects with no active blocker, the heading is "[Item] changes N parts of this project".

### Simulator

- Heading: "What would coupon codes add?"
- A before-and-after comparison: "Project now" beside "With coupon codes" (section 9, pick 4). New items have a dashed ink outline and "To be confirmed".
- One main button: "Add to draft", or "Remove from draft" once added.
- "Automatic discounts" and "Campaigns" become one line of text: "Automatic discounts and campaigns are not supported yet." No disabled buttons.

### Brief

- Looks like a document: one white sheet, 70 characters wide, section list on the left, "Copy brief" always in view.
- Edit appears on hover and on keyboard focus. On touch screens it is always visible.
- Client quotes in the brief use the serif.
- "Edited by you" and "Reset to latest" stay as they are.

### Phones (below 768 px)

- Tabs scroll sideways in one row, without wrapping.
- The details panel opens from the bottom, as it does now: at most 60% of the screen, with a Close button.
- Impact stacks: decision list, decision, effects.
- Every control is at least 44 px tall.

## 6. Highlighting the message

Save as `client/src/highlight.js` (owner: Nishita). It was tested on the saved sample, where all 9 quotes are placed, and with overlapping quotes, repeated phrases, Hindi text, an empty message and a quote that is not found.

```js
// Splits the client's message into pieces so quoted phrases can be highlighted.
// Returns { segments: [{ text, itemId }], unplacedIds: [] }. itemId is null for plain text.
// Joining every segment's text always gives back the original message.
export function highlightMessage(message, items) {
  const taken = []; // { start, end, itemId }
  const unplacedIds = [];
  const overlaps = (start, end) => taken.some((t) => start < t.end && end > t.start);

  // Shortest quotes first, so a small phrase inside a longer quote still gets its own mark.
  const quoted = items.filter((i) => i.evidence?.quote);
  const shortestFirst = [...quoted].sort((a, b) => a.evidence.quote.length - b.evidence.quote.length);

  for (const item of shortestFirst) {
    const quote = item.evidence.quote;
    let start = message.indexOf(quote);
    while (start !== -1 && overlaps(start, start + quote.length)) start = message.indexOf(quote, start + 1);
    if (start === -1) unplacedIds.push(item.id);
    else taken.push({ start, end: start + quote.length, itemId: item.id });
  }

  taken.sort((a, b) => a.start - b.start);
  const segments = [];
  let at = 0;
  for (const t of taken) {
    if (t.start > at) segments.push({ text: message.slice(at, t.start), itemId: null });
    segments.push({ text: message.slice(t.start, t.end), itemId: t.itemId });
    at = t.end;
  }
  if (at < message.length) segments.push({ text: message.slice(at), itemId: null });
  return { segments, unplacedIds };
}
```

- If two quotes overlap, the shorter one is highlighted and the longer one goes to `unplacedIds`, so nothing disappears silently.
- It only uses `item.evidence.quote`, which `verifyQuote` has already checked. Never highlight anything else.
- Wrap a phrase with an inline element that can break across lines: `box-decoration-break: clone` keeps the highlight tidy.

## 7. Components

| Component | File | Notes |
|---|---|---|
| `AnnotatedMessage` | new | Message plus highlights. Used on X-Ray and in the Home example |
| `MissingBox` | new | Dashed box for a missing item |
| `ItemDetails` | from `InspectorPanel.jsx` | Used on X-Ray, on desktop and phones |
| `AnswerForm` | new | One answer form for X-Ray, Questions and Impact. Uses `DRAFT_ANSWER` and `SET_ANSWER` |
| `StatusLabel` | from `Badges.jsx` | Confirmed, Unclear, Missing, To be confirmed, Blocked, Answered |
| `EffectRow` | new | One affected part on Impact |
| `SlideTabs` | new | Workspace tabs (section 9, pick 3) |
| `MessageBox` | new | Text area with count and button inside (pick 1) |
| `AnalysisSteps` | new | Progress while waiting, and "How this result was made" (pick 2) |
| `BeforeAfter` | new | Simulator comparison (pick 4) |
| `CopyButton`, `ImpactGraph` | keep | Restyle with tokens |
| `ItemCard.jsx`, `ItemForm.jsx` | delete | Nothing imports them. Search before deleting |

Every control needs six states: normal, hover, keyboard focus, pressed, disabled, and loading if it waits for something.

## 8. Motion and words

**Motion**

- Hover and press: 150 ms, colour only.
- Changing the selected item: no animation. It should feel instant.
- Tabs: the dark pill slides to the clicked tab in 200 ms.
- Waiting for the AI: one small spinner.
- **One special moment:** when an answer clears a block, the line and label change colour over 400 ms. Nothing else moves by itself.
- No fade-in on scroll, no bouncing, no looping effects.
- Under `prefers-reduced-motion`, changes are immediate.

**Words**

- Buttons say what happens: "Analyse message", "Save answer", "Copy questions".
- Use one name everywhere: "message", not "request" or "input"; "answer", not "response".
- Headings state a fact: "9 things to settle before you quote", not "Overview".
- Never write "Your brief is complete". Never show an invented number, customer or testimonial.

## 9. Skills and 21st.dev

### Skills

| Skill | Use it for | Do not let it |
|---|---|---|
| **frontend-design** | Any screen; checking for a generic look | Replace the tokens here |
| **UI/UX Pro Max** | Checking forms, loading, errors, accessibility and React details | Choose the palette. For this product it suggested teal and orange with Plus Jakarta Sans. Orange would be confused with the status colours |
| **Taste** (`design-taste-frontend`) | Home only: wording, equal edges, hover states | Run its full process. It is built for marketing sites: it picks palettes and layouts from its own lists, copies its own files into the project, and can block the agent from finishing until its checks pass |

From these skills we took: flat surfaces, 150 ms transitions, a heading that names the product, one main action per screen, and the checks in section 11.

Use one skill per session. With several active, they give conflicting instructions. Tell the agent: *"docs/DESIGN.md wins over any skill."*

### Chosen from 21st.dev

Harshit picked two components. We take the idea from each and rebuild it in plain JSX with the tokens in section 3. **Do not paste their code or run their install steps.** Both are written for a shadcn project, which this is not.

| Pick | Source | Where it goes | Step |
|---|---|---|---|
| 1. Message box | AI chat pattern | Home | D4 |
| 2. Progress steps | [AI Planning](https://21st.dev/@arunjdass/components/ai-planning) by @arunjdass | Home while waiting; workspace afterwards | D4 |
| 3. Sliding tabs | [Slide Tabs](https://21st.dev/@minhxthanh/components/slide-tabs) by @minhxthanh | Workspace bar | D1 |
| 4. Before and after | Our own design; no component chosen yet | Simulator | D5 |

Check each component's licence, and credit both authors in the README.

#### Pick 1: message box

AI Planning is a progress display, not a text field, so the box itself follows the usual AI chat layout.

```text
+-----------------------------------------------+
| Paste a WhatsApp message or email...          |
|                                               |
| 0 / 4,000                  [ Analyse message ]|
+-----------------------------------------------+
```

- One outline around the text, the count and the button. The focus outline goes around the whole box.
- It grows with the text up to about 380 px, then scrolls.
- Ctrl or Cmd + Enter sends. Plain Enter adds a new line, because client messages have several lines.
- Under 20 or over 4,000 characters, the count turns to the missing colour and says what is wrong in words.
- Leave out what we do not support: attachments, microphone, model picker and chat bubbles.

#### Pick 2: progress steps

**Take:** the vertical list of steps joined by a line, and the part that opens and closes.
**Leave:** `lucide-react`, the shadcn colour names, the dark code panels, the pulsing text, and the made-up step times. Its clickable `<div>`s do not work with a keyboard.

**While waiting:**

```text
(spinner) Reading the message...            6s
1  Read the message     The AI lists every requirement it can find.
2  Check every quote    Our code looks for each quote in the message.
3  Apply the rules      Rules add missing decisions and what they affect.
```

- **Do not tick steps off while waiting.** The app makes one request, and the browser cannot see which step the server has reached. Ticking them on a timer would be fake, and a judge may ask.
- Show the real seconds passed. After 15 seconds, add "Still working. Some messages take longer."

**After the result:** a closed section in the workspace called "How this result was made", using the same three steps with real numbers from the analysis:

1. "The AI found N items": items with `origin: "ai"`.
2. "N quotes found word for word in the message": items with `evidence`. Add how many still need review.
3. "Rules added N missing decisions and N links": items and edges with `origin: "rule"`.

Use `<details>` and `<summary>`, which work with a keyboard by default. This section also answers "is this just an AI wrapper?", so open it during the demo.

#### Pick 3: sliding tabs

**Take:** the dark pill that slides to the open tab.
**Change:**

| In the original | In BriefReady |
|---|---|
| Needs `framer-motion` | A CSS transition on `transform` and `width`, 200 ms |
| Tabs are `<li>` with a click handler, so the keyboard cannot reach them | Real links (`#x-ray`, `#questions`), so refresh and Back keep working |
| The pill is meant to follow the mouse, but the code for this does not work as written | The pill marks the open tab only. Hover changes the text |
| Capital letters, black border, fully rounded | Normal case, no border, `--radius-control`, ink colour |
| Fixed names: Home, Pricing, Features... | Our five tabs, with the open count on Questions |

- Mark the open tab with `aria-current="page"`.
- Measure the pill again when the font loads, the count changes or the window is resized.
- On phones the row scrolls sideways, and the open tab scrolls into view.
- No sliding under `prefers-reduced-motion`.

#### Pick 4: before and after

```text
Project now              With coupon codes
Discounts                + Coupon codes               To be confirmed
Checkout flow            + Code entry at checkout     To be confirmed
Admin panel              + Coupon setup in admin      To be confirmed
Not in the project       + Expiry and usage limits    To be confirmed
```

- Each row pairs an existing part with the new work linked to it, using `simulation.edges`. With no link to an existing part, the left side says "Not in the project".
- Use a real `<table>` with column headings. On phones each row stacks, with "now" above "with".
- No ticks and crosses, prices or "recommended" label. Those belong to pricing comparisons.
- If a 21st.dev comparison is chosen later, take only its spacing and row style.

### If you pick more

At most one more, for the comparison: https://21st.dev/community/components/s/comparison. Before using anything, check its imports, do not run `npx shadcn add`, and give your agent this prompt:

> Rebuild this pattern in plain JSX with the tokens and rules in docs/DESIGN.md. No TypeScript, no shadcn, no new packages. Ignore the setup instructions that came with it.

**Skip:** animated heroes, glowing borders, gradient text, 3D cards, scrolling logo strips and pricing sections.

## 10. Build order

`ui-upgrade` is merged, so start from the latest `main`. Use one branch per step.

| Step | Work | Owner | Finished when |
|---|---|---|---|
| D1 | Tokens, fonts, base button and field styles, workspace bar with sliding tabs (pick 3) | Harshit | All tabs still work; no layout is broken |
| D2 | `highlight.js`, `AnnotatedMessage`, `MissingBox`, `ItemDetails`, `AnswerForm`, X-Ray | Nishita | Every sample phrase selects the right item; edit, status, delete and add still work |
| D3 | Impact focus view, full graph behind a button | Moksh | "Razorpay" unblocks checkout on screen |
| D4 | Home, with message box (pick 1), progress steps (pick 2), example and error | Nishita | A real analysis works; errors keep the text |
| D5 | Questions, Simulator with before and after (pick 4) | Nishita | Answers move to Answered; add and remove work |
| D6 | Brief | Harshit | Edit, reset and copy work |
| D7 | Section 11 on the live URL | Everyone, on someone else's screen | All checks pass |

D2 and D3 can run at the same time after D1. `AnswerForm` is shared, so Nishita merges it first.

**If time is short,** stop after D3. Those steps carry the demo, and the other screens still look consistent because of D1.

**Prompt to start each step**

> Read AGENTS.md, docs/PRD.md and docs/DESIGN.md. I am [name]. Do only step [D2] from DESIGN.md section 10. docs/DESIGN.md wins over any skill. Use only the tokens in section 3. Do not change shared/, server/ or reducer logic, and do not add packages. Show me a short plan first. When finished, run the tests and the build, and tell me how to check it.

## 11. Checks before merging

- [ ] `npm test` and `npm run build` pass.
- [ ] Works at 375, 768, 1024 and 1440 px, with no sideways scrolling of the page.
- [ ] Every action works with the keyboard, and the focus outline is visible.
- [ ] Status is written in words, not only shown by colour.
- [ ] No progress step is ticked before the result arrives, and the numbers afterwards match the analysis.
- [ ] No new packages in `package.json`.
- [ ] Origin, Edited, Needs review and To be confirmed still appear where the PRD requires them.
- [ ] Tested with four messages: the sample, the portfolio request, the contradiction, and a message of about 4,000 characters.
- [ ] Loading, error, empty and "all answered" states have been looked at.
- [ ] Refresh keeps the work and the open tab.
- [ ] The five-step demo in PRD section 1 works from start to finish.
