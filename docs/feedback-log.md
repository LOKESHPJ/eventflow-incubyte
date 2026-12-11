# Feedback and improvement log

Feedback here comes from the assessment brief, the JD, browser checks, failing tests and
reviewer-style self-review — not invented quotes. Each row records what changed.

| Date | Source | Observation | Decision / action | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-10 | Assessment brief | The UI had no admin workspace, no search filters, a `window.prompt` for quantity and no cancellation eligibility check. Screenshots, test report and AI history were missing. | Built the admin workspace, filter deck, booking dialog and booking-state rules; added deliverables. | `8f0b356`, `300825f` |
| 2026-12-10 | JD — “write tests first”; AI discipline | The starter history was code-first, so the TDD claim would have been unsupported. | Replayed the work as red test → green implementation → refactor, then added an executable verifier. | [`tdd-evidence.md`](tdd-evidence.md), `scripts/verify_tdd.py` |
| 2026-12-10 | Browser check | An event entered as 7:00 pm rendered as 1:30 pm; each edit shifted it again. | Wrote the UTC regression test first, fixed serialization at the schema boundary, corrected demo data. | `d24e7cf`, `4c57496` |
| 2026-12-11 | Browser check | Opening Manage after a public filter showed only the filtered subset. | Load the unfiltered admin list on tab entry and restore the saved filter on return. | `8f0b356` |
| 2026-12-11 | Test run | The event-deletion test depended on booking, so the events slice could not go green. | Split event deletion from the booking-history rejection; each slice now fails for its own reason. | `c74da4e`, `4c7468c` |
| 2026-12-11 | Accessibility review | Dialogs could not be dismissed by keyboard; navigation had no skip path; notices were silent to screen readers. | Escape handlers, focus rings, skip link, labelled navigation and live regions. | `8f0b356` |
| 2026-12-11 | Browser check | An expired token left the signed-in shell with a generic error. | A 401 now clears the session and dispatches an unauthorized event; the SPA returns to sign-in. | `a6804b4` |
| 2026-12-11 | Design review | The UI read as a generic CRUD dashboard. | Editorial design system, poster cards, ticket stubs, live ticker, quick category filters, sorting, countdowns and availability signals. | `8f0b356`, `ab6ac60` |
| 2026-12-11 | Principle review | The six guiding principles were only prose in a document; GitHub did not make them visible. | Added principle mapping, issue/PR workflow, feedback log, milestone tags and the TDD verifier. | [`principles.md`](principles.md), `CONTRIBUTING.md` |
| 2026-12-11 | Self-review | A 5% production failure with no messages would be invisible in this app. | Request IDs, timing logs, `/ready` database probe, security headers and clear error codes. | `fa1ec34` (operations foundation) |

## Still open

- PostgreSQL concurrency tests for the last-seat race.
- Idempotency keys for double-submits.
- A public deployment with managed PostgreSQL and HTTPS.
- A real second reviewer for the backend; self-review is not a substitute for a pair.
