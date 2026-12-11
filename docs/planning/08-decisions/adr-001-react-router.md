---
title: ADR-001 — React Router for real URLs
status: accepted
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - adr
---

# ADR-001 — React Router for real URLs

## Context

The initial SPA kept screen state in memory. Back left the app, refresh lost the screen and deep
links such as `/events/4` did not exist. The booking flow is modal-heavy, so naive routing would
either duplicate state or fight the browser history.

## Decision

Use React Router with real browser URLs:

| Route | Screen |
| --- | --- |
| `/` | Discover |
| `/events/:id` | Event detail |
| `/events/:id/book` | Booking flow |
| `/bookings` | My bookings |
| `/bookings/:id` | Booking detail and tickets |
| `/manage` | Admin workspace |

FastAPI serves the SPA fallback for non-API paths, so refreshes and deep links work in production.

## Consequences

Positive:

- Browser Back behaves like a normal website.
- Event and booking screens are linkable and refresh-safe.
- The URL is a readable description of the current screen.

Negative:

- Modal state must be synchronised with the route.
- The server needs an SPA fallback that does not swallow `/api/*`.

## Alternatives considered

- **Hash routing** — simpler server, ugly URLs, weaker sharing.
- **Keep in-memory tabs** — no deep links and Back exits the app.

## Evidence

- Routing section in the README.
- Manual checks: `/events/4`, `/bookings`, `/manage`.
- Render serves the SPA fallback.
