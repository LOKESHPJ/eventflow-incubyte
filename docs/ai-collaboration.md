# How I Worked With AI

This is the honest account of the AI collaboration on EventFlow. The short version: AI wrote fast, I decided what was true, and the tests settled the arguments.

## Tools

| Tool | Where it helped |
| --- | --- |
| **ChatGPT** | The original scaffold: first FastAPI/React structure, models, routes and a starter test file. |
| **ChatGPT** | The assessment pass: gap analysis, admin UI, filters, booking dialog, accessibility, the UTC fix, expanded tests, CI, documentation and the browser verification. |

Every AI-assisted commit carries a co-author trailer, and the public ChatGPT conversation is linked in [`prompts/chatgpt-session.md`](../prompts/chatgpt-session.md).

## What AI was genuinely good at

- **Boilerplate velocity.** Schemas, CRUD handlers, React forms and CSS scaffolding appeared in minutes. That gave me time to think about the rules instead of typing them.
- **Breadth.** It suggested edge cases I had not listed: duplicate event codes, overbooking, cancellation after start, timezone drift, missing React types.
- **A second pair of eyes.** Turning the PDF into a requirement matrix exposed gaps faster than reading it alone.
- **Mechanical repetition.** Fifty-eight tests, CI YAML and documentation are exactly the kind of work that benefits from a tireless assistant.

## What I rejected, changed or caught

These are the moments I would talk about in an interview.

### 1. "It works" was not the same as "it meets the brief"

The starter looked complete, but the frontend had no admin workspace, no filters, a `window.prompt` for ticket quantity, and no cancellation eligibility check. It also had no screenshots, test report, AI history or meaningful Git history.

I compared the application to the PDF line by line and wrote [`docs/assessment-compliance.md`](assessment-compliance.md). AI was useful for drafting the matrix; the judgement about what counted as done was mine.

### 2. AI introduced a timezone bug, and a test caught it

When I created a 7:00 pm event through the admin form, the page showed **1:30 pm**. SQLite was storing naive datetimes, so the API returned a timestamp without a UTC offset and the browser interpreted it in local time. Each edit shifted it again.

I did not patch the display. I wrote a failing test that required every API timestamp to end in `+00:00` or `Z`, watched it fail, then fixed serialization at the boundary. That test (`test_event_timestamps_are_utc_aware`) still protects the fix. This is the clearest example of why "the AI wrote it" is not an answer to "is it correct?"

### 3. The admin list silently inherited public filters

Applying a venue filter and then opening **Manage** showed only the filtered events. The screenshot looked fine; the behaviour was wrong. I caught it while clicking through the real UI, changed tab navigation to reload the unfiltered admin list, and verified that returning to Discover restored the filter.

### 4. The frontend did not actually build

`npm run build` failed because the starter omitted `@types/react`, `@types/react-dom` and `vite-env.d.ts`. The dev server hid the problem because Vite transpiles without type-checking. Fixing the build also fixed the Tailwind warning and made the production bundle a real deliverable.

### 5. The first "TDD" history was not TDD

The original history had one test-first commit and a lot of code-first ones. That is not what the assessment asks for. I replayed the work as feature slices where each `test:` commit is executable and red, and the next `feat:` commit turns it green. I verified this by checking out commits in isolated worktrees:

- `c74da4e` → 8 failed, 10 passed
- `0c194e5` → 18 passed

The same pattern holds for auth, search, booking, cancellation, details/UTC and the frontend helpers. Refactors follow green states, not red ones.

## How I verified instead of trusting

- Ran the backend suite after every slice; the final suite has 58 tests and 92% line coverage.
- Ran `npm test` and `npm run build`, not just the dev server.
- Used browser automation for the real flows: sign-in, filters, booking, cancel, admin create/edit/delete/add-seats, Escape-to-close, role-based navigation.
- Re-ran the red commits to confirm they fail for the intended reason.
- Checked status codes and error messages, not only the happy path.

## My rules for AI-assisted work

1. **Write the failing test first** when the behaviour matters.
2. **Never accept code I cannot explain** line by line.
3. **Small slices, one commit at a time** — easier to review and revert.
4. **Verify at the boundary** (HTTP status, JSON shape, browser rendering), not just in the unit test.
5. **Disclose the tool** in the commit and in the linked conversation. Hiding it would misrepresent the work.
6. **Keep the boring parts boring.** The interesting part is the seat rule, not a custom state machine.

## Reflection

AI made me faster, but it also made wrong code look finished. The useful skill was not prompting; it was **reviewing**: reading the diff, asking what happens on the 20th concurrent request, checking the timestamp offset, opening the page and clicking the thing. Those habits are what I want to carry into a team.

If I had another day, I would add PostgreSQL concurrency tests, idempotency keys for double-submits, and a real APM trace around the booking path. Those are in [`architecture.md`](architecture.md#future-work).

