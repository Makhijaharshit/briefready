# UI audit, 30 December 2026

Checked in headless Chrome with the saved sample and an extended test copy (contradiction, exclusion, answer, edited brief), at 1440, 1280, 1024, 768 and 390 px. API replies were faked, so no live AI calls were made.

**Status:** items marked "Fixed" are in `App.jsx` and `BriefTab.jsx`. The "Fix first" problems were in Nishita's and Moksh's files and were fixed with Harshit's permission; both should review them. Everything else is still open.

## Update: visual upgrade

After this audit, Harshit asked for the whole frontend to be upgraded. That covered most of the open points below, in every screen file, so **Nishita and Moksh should review their files**. Logic, rules and API calls did not change.

- **Design idea:** the client's own words are in a serif face; a full, half or empty circle shows confirmed, unclear or missing, always next to the text label.
- **Shared styles:** `.btn`, `.btn-primary`, `.btn-quiet`, `.field`, `.panel` and `.quote` in `index.css`. One teal for main actions. No purple.
- **Still open:** `ItemCard.jsx` and `ItemForm.jsx` are unused and can be deleted; an answer recorded in Impact can only be cleared in Questions or X-Ray; the layout of the graph on phones is small.

The sections below describe the app before the upgrade.

## Fix first: all fixed

| # | Problem | Fix | Owner to review |
|---|---|---|---|
| 1 | Typing in **New request** also changed "Show original request", so quotes no longer matched it | The box keeps its own text; the analysed message changes only with a new analysis (`InputScreen.jsx`) | Nishita |
| 2 | The Impact graph turned black when the computer was in dark mode | The graph library follows the computer's theme; it is now fixed to light (`ImpactGraph.jsx`) | Moksh |
| 3 | Impact: the result appeared below the whole list | It opens under the clicked row, and scrolls into view in list and graph (`ImpactTab.jsx`) | Moksh |
| 4 | Impact: the selected row looked the same as the others | It is dark with white text (`ImpactTab.jsx`) | Moksh |
| 5 | X-Ray on phones: details opened 4,599 px down the page | They open in a panel at the bottom of the screen (`XRayTab.jsx`) | Nishita |
| 6 | Questions: a half-typed answer was lost when changing tab | It is kept, also after a refresh (`state.js`, `QuestionsTab.jsx`) | Nishita |

**Team note:** number 6 adds the state field `answerDrafts` and the action `DRAFT_ANSWER` (`id`, `text`). They are not yet in PRD sections 10 and 13.

## Screen by screen

### Shell (Harshit): Fixed

| What was wrong | Effect | Change |
|---|---|---|
| "Server: connected" was always shown | Developer information that customers cannot use | Shown only on failure: "Cannot reach the server. New requests may fail." |
| Five tabs were shown before any analysis | Five ways to reach "nothing here yet" | Tabs appear once there is a result |
| The first screen did not say what the app does | New users had to guess | One line: "Paste a client message to see what is confirmed, what is unclear and what to ask." |
| The selected tab became bold | Other tabs moved sideways | Same weight for all tabs; underline and colour show the selection |
| Tabs wrapped onto two rows on phones | Wasted space, unclear grouping | One row at 390, 375 and 320 px |
| The open tab was lost on refresh | The user returned to X-Ray every time | The tab is in the URL (`#questions`); refresh, Back and links work |

### Brief (Harshit): Fixed

| What was wrong | Effect | Change |
|---|---|---|
| **Reset to latest** deleted the user's text at once, beside **Edit** | One wrong click lost work | Asks first, then moves keyboard focus to **Edit** |
| Larger text than the other tabs | Long page, inconsistent | Same 14 px text and 16 px headings as X-Ray; page is about 7% shorter on desktop and 9% on phones |
| Wrapped list lines ran into the next point | Hard to scan | Wrapped list lines are indented |
| Its own text box style | Inconsistent, grey background | Uses the shared `.field` style |

### Input (Nishita)

- "Reading the request…" appears twice while loading. Keep the button text and make the second one screen-reader only.
- Remove the uppercase project type above the title. The title and summary already say it.
- The three buttons drop below the summary even at 1440 px. Add `flex-1` to the text block.
- Remove "Error code: …" from the error box.
- Fixed with number 1: "Paste your own request" no longer opens with the sample text in it.
- Keep the privacy note. It is required by the PRD.

### X-Ray (Nishita)

- Each status appears three times: section heading, badge and dropdown. Remove the badge; the dropdown keeps the status visible as text.
- The counts bar repeats the section headings. Remove it, or make the counts jump to each section.
- The title and **Details** do the same thing. Keep one.
- Shorten "The client said this (not client approval)." to "The client said this. It is not approval."
- Every contradiction has a "Contradiction" badge under a "Contradictions" heading. Remove the badge.
- One column of full-width cards makes a 3,500 px page. See the layout decision below.
- The add form saves a question priority but has no field to choose it.

### Questions (Nishita)

- The clearest screen. The question is the main thing on each card and the action is beside it.
- Use the shared `PriorityBadge` instead of a second priority style.

### Impact (Moksh)

- List/Graph and Direct/Full look like one group of four. Separate them, and label the second "Show effects".
- The line legend also shows in list view, where there are no lines. Show it only with the graph.
- Buttons and inputs do not use `.btn` and `.field`, and **Record answer** looks the same when disabled.
- An answer can be recorded here but not cleared.
- Bold on selection makes the buttons change width.

### Simulator (Nishita)

- Boxes inside a box inside the page. Remove the outer one.
- "Automatic discounts" and "Campaigns" must stay disabled (PRD section 7), but each can be one line without a description.
- "To be confirmed" appears on the preview and again on every row. The PRD requires it on items, so remove it from the heading.
- **Refresh preview** does nothing visible. Hide it while a preview is open. This also leaves one main button.
- "Simulated links (dashed / proposed)" with "impacts" is internal wording. Use "What this would affect" and "affects".

### Shared (Nishita)

- There are two main button colours (`black` and `slate-900`), two greys (`gray` and `slate`) and three button sizes. `.btn`, `.btn-primary` and `.field` exist but five files hand-write their own. Use the shared classes.
- `ItemCard.jsx` and `ItemForm.jsx` are not used by any screen. Delete them.
- The "analyse a request first" messages in the four other tabs can no longer be reached and can go.

## Layout decision for the team

The fixes above bring details next to what was clicked. X-Ray is still a long page of full-width cards, and X-Ray and Impact show details in different ways.

| Direction | Good | Cost |
|---|---|---|
| **A. List and details side by side** (recommended) | Shorter page, same pattern in both tabs; matches PRD section 8 | Compact rows needed; phones need the details inline |
| **B. Open details inside the row** | Simplest, same on every screen size | Hard to compare items; the graph still needs its own panel |
| **C. Three columns: Confirmed, Unclear, Missing** | Scope visible at a glance | Narrow text; poor on phones and for uneven lists |

These are written options only. No mock-ups were made.

## Test results

- `npm test`: 9 of 9 pass. `npm run build`: succeeds.
- No sideways scrolling in 60 captures. No console errors.
- Passed: tab clicks, refresh, Back, keyboard, focus ring, unknown URL; edit, reset, checklist, copy and the clipboard fallback; loading, error, retry; saving an answer; adding a simulation to the brief.
- All six "Fix first" problems were reproduced before the fix and pass after it.
- Still failing: the loading text appears twice.

**Not checked:** a real screen reader, a physical phone, Safari or Firefox, measured colour contrast, the live URL and the live AI.
