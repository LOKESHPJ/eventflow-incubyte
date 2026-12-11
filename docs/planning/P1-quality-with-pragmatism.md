---
title: P1 — Relentless Pursuit of Quality with Pragmatism
principle: P1
status: active
tags:
  - project/eventflow
  - principle
---

# P1 — Relentless Pursuit of Quality with Pragmatism

> *High standards, without analysis paralysis.*

## What it means

Choose the smallest correct solution that protects the important invariants. Quality is proven by
tests and evidence, not by adding layers or ceremony.

## On EventFlow

- Every brief rule has a test, including overbooking, duplicate codes, expired holds, declined cards
  and owner-only access.
- Concurrency uses one conditional `UPDATE` and a checked `rowcount`, not a speculative locking layer.
- The TDD verifier checks out each red and green commit and reproduces the counts.
- Coverage is 92% because the rules are covered, not because a number was chased.

## Evidence

- [[00a-pre-project-spec|Pre-project spec]] — acceptance criteria
- [[03a-pre-project-test-plan|Pre-project test plan]] — quality gates
- [[05-delivery-plan#3. TDD slices (backend)|TDD slices]]
- [[06-traceability|Traceability]]
- `scripts/verify_tdd.py` — 12/12 states

## Review question

Where would a shortcut be acceptable, and where would it create a customer-visible defect?

Back to [[Home]] · [[01a-six-principles|All six principles]]
