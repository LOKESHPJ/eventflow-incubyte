---
title: P5 — Give, Invite, and Act on Feedback
principle: P5
status: active
tags:
  - project/eventflow
  - principle
---

# P5 — Give, Invite, and Act on Feedback

> *Feedback happens daily, not once a year in a review.*

## What it means

When feedback exposes a defect, add the failing test first, fix the cause, and record what changed.

## On EventFlow

- A browser check found timezone drift; the UTC regression test came before the fix.
- A self-review found the admin view could inherit a public filter; the admin list now loads unfiltered.
- After the privacy history rewrite, every TDD commit reference went stale. The hashes were remapped
  and the verifier now passes 12/12.
- The free Render deployment exposed a database-wipe bug; the import-time drop was removed and demo
  accounts are restored on boot.

## Evidence

- [`feedback-log.md`](../feedback-log.md)
- [[07-risk-register|Risk register]]
- [[03-test-plan|Living test plan]]
- [[06-traceability|Traceability]]

## Review question

Which piece of feedback changed the architecture rather than just the code?

Back to [[Home]] · [[01a-six-principles|All six principles]]
