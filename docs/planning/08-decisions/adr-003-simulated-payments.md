---
title: ADR-003 — Simulated payments
status: accepted
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - adr
---

# ADR-003 — Simulated payments

## Context

The assessment needs a believable checkout and receipt. Real card processing requires a PSP,
merchant onboarding, PCI scope, webhooks, refunds and test credentials that are not appropriate for
a kata demo.

## Decision

Implement a deliberately simulated provider:

- Test card `4242 4242 4242 4242` succeeds.
- Test card `4000 0000 0000 0002` declines.
- The API validates format, Luhn, expiry and CVV.
- Only the last four digits, amount, status and reference are stored.
- A payment row is created for a successful booking.
- The UI labels checkout as simulated and never asks for real card data.

## Consequences

Positive:

- The full booking → payment → ticket → admin payment-record flow is demonstrable.
- No real money, card data or PCI obligations.
- The decline path is testable and visible.

Negative:

- Not a substitute for a real PSP integration.
- No 3-D Secure, webhooks, refunds or reconciliation.

## Alternatives considered

- **Stripe test mode** — more realistic, but requires keys, network and account setup.
- **No payment step** — simpler, but the product story and admin payments view are weaker.
- **Fake “always success”** — hides the failure path.

## Evidence

- `test_api.py` payment tests.
- `frontend/src/lib/payment.test.ts`.
- Payment screenshot and admin payments table.
- [[02-technical-spec#7. Payment simulation]].
