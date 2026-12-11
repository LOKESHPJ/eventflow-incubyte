# Contributing

This project is built with small, reviewable slices. The goal is not “more commits”; it is that a
reviewer can see what changed, why, and what proved it.

## Quick start

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
pytest -q --cov=app --cov-report=term-missing
uvicorn app.main:app --reload

cd ../frontend
npm install
npm test
npm run build
npm run dev
```

Full setup, Docker Compose and the admin bootstrap are in the [README](../README.md).

## The commit loop

Every behaviour follows the same three-step loop.

1. **Red** — write the smallest test that proves the behaviour is missing. Run it and see it fail.
   Commit it with `test:`.
2. **Green** — write the smallest implementation that passes. Run the suite. Commit it with `feat:`
   or `fix:`.
3. **Refactor** — remove duplication or improve names while the suite stays green. Commit it with
   `refactor:` only when it earns its place.

Examples from this history:

```text
test: specify admin event management and upcoming listings   # 8 failed
feat: implement event CRUD, listing and seat management     # 18 passed
refactor: centralize the event-not-found check              # still 18 passed
```

Do not squash a red test into its implementation. The red commit is the evidence.

## Commit conventions

- `test:` a failing test, no production code
- `feat:` a behaviour that turns tests green
- `fix:` a defect fixed after a failing test
- `refactor:` behaviour-preserving cleanup, tests stay green
- `docs:`, `chore:`, `ci:` supporting work

Write the subject in the imperative, explain the *why* in the body, and keep one concern per commit.

## Branches and pull requests

- Branch: `<type>/<slice>`, e.g. `feat/booking-cancellation` or `fix/expired-session`.
- One slice per PR. If the diff needs a meeting to explain, split it.
- Fill the [pull request template](../.github/pull_request_template.md): the red test, the green
  result, error cases, docs and AI disclosure.
- Review the diff before asking for review: names, error paths, tests, secrets, logs.
- Prefer a failing test over a paragraph of justification.

## Pairing

This kata was solo, but the workflow is built for remote pairing:

- Driver writes the failing test; navigator checks the requirement against the brief.
- Swap every 20–25 minutes.
- One red test at a time; no “while we are here” changes.
- The navigator runs the commands independently before approving.
- Review comments go in the PR; decisions that outlive the slice go in `docs/architecture.md` or
  `docs/feedback-log.md`.

## AI use

AI assistance is allowed and expected, but it must be disclosed:

- Add the co-author trailer to every AI-assisted commit.
- Link the public ChatGPT conversation in `prompts/chatgpt-session.md`; do not replace it with a summary.
- Do not accept code you cannot explain. If the assistant cannot justify a line, rewrite it.
- Prefer a failing test over a generated paragraph of confidence.

## Definition of done

- [ ] Red test observed and committed before implementation
- [ ] Green suite passes, including the new test
- [ ] Edge cases: validation, authorization, ownership, past dates, empty states
- [ ] No secrets, tokens or local databases committed
- [ ] Docs updated (README/API/architecture) when behaviour changes
- [ ] Frontend build passes, not just the dev server
- [ ] Related feedback recorded in `docs/feedback-log.md`

## Verifying the history

```bash
backend\.venv\Scripts\python.exe scripts\verify_tdd.py
```

The verifier checks out every red and green commit in a temporary worktree, runs the suite and
compares the failure/pass counts with [`docs/tdd-evidence.md`](../docs/tdd-evidence.md).
