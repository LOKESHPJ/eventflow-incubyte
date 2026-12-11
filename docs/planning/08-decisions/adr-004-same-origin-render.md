---
title: ADR-004 — Same-origin container on Render
status: active
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - adr
---

# ADR-004 — Same-origin container on Render

## Context

The local demo used a Vite dev server and a separate API origin. That requires CORS, two processes
and a tunnel. A public demo should be one URL that survives a refresh and a deep link.

## Decision

Build the SPA in a Node stage, copy the bundle into the Python image, and serve everything from
FastAPI:

- `/api/*` — JSON API.
- `/assets/*` — hashed static assets.
- Everything else — `index.html` SPA fallback.
- One Docker image, one port, one origin.
- Render blueprint: web service + PostgreSQL (paid) or Free web with SQLite for the demo.

The current public demo runs on Render Free with `SEED_DEMO=1`, a generated `JWT_SECRET` and SQLite
inside the container.

## Consequences

Positive:

- No CORS or separate static host.
- Deep links work in production.
- One deployable artifact.

Negative:

- The web process also serves static files.
- Free hosting sleeps and the SQLite demo data resets on redeploy.
- A paid plan or PostgreSQL is needed for durable data.

## Alternatives considered

- **Netlify/Vercel + API host** — two origins and more configuration.
- **Vite preview in production** — not a hardened static host.
- **Cloudflare Quick Tunnel** — convenient, but temporary and tied to a laptop.

## Evidence

- `Dockerfile`, `render.yaml`, `DEPLOYMENT.md`.
- Live: <https://eventflow-incubyte.onrender.com>.
- `/`, `/events/4`, `/bookings` return `200`.
