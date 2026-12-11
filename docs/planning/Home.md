---
title: Home
aliases:
  - EventFlow Home
  - Project Map
status: active
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - home
---

# EventFlow — Home

The map of the project. Every node below is a real note with evidence behind it.

## Blueprint

- [[00a-pre-project-spec|Pre-project specification]] — the baseline scope and acceptance criteria
- [[03a-pre-project-test-plan|Pre-project test plan]] — the quality strategy agreed before coding
- [[01a-six-principles|Six Incubyte principles]] — the operating rules
- [[10-project-graph|Project graph notes]] — the reading guide
- [[10-project-graph.canvas|Project graph canvas]] — the visual board

## Six principles

- [[P1-quality-with-pragmatism|P1 — Quality with Pragmatism]]
- [[P2-extreme-ownership|P2 — Extreme Ownership]]
- [[P3-proactive-collaboration|P3 — Proactive Collaboration]]
- [[P4-active-pursuit-of-mastery|P4 — Active Pursuit of Mastery]]
- [[P5-feedback|P5 — Give, Invite, and Act on Feedback]]
- [[P6-ecstatic-customers|P6 — Create Ecstatic Customers]]

## Specification

- [[01-product-spec|Product specification]] — users, journeys, FR-01 → FR-36
- [[02-technical-spec|Technical specification]] — architecture, API and state machines
- [[03-test-plan|Test plan]] — living strategy and results
- [[04-test-cases|Test cases]] — TC IDs mapped to requirements
- [[05-delivery-plan|Delivery plan]] — slices, milestones and definition of done
- [[06-traceability|Traceability]] — requirement → code → test → evidence

## Operations

- [[07-risk-register|Risk register]]
- [[09-team-update|Team update]]
- [[00-project-home|Project dashboard]]

## Decisions

- [[08-decisions/adr-001-react-router|ADR-001 — Real URLs with React Router]]
- [[08-decisions/adr-002-server-side-holds|ADR-002 — Server-side seat holds]]
- [[08-decisions/adr-003-simulated-payments|ADR-003 — Simulated payments]]
- [[08-decisions/adr-004-same-origin-render|ADR-004 — Same-origin Render deployment]]
- [[08-decisions/adr-005-position-pricing|ADR-005 — Position-based pricing]]

## Evidence

- [Test report](../test-report.md)
- [TDD evidence](../tdd-evidence.md)
- [Assessment compliance](../assessment-compliance.md)
- [Live demo](https://eventflow-incubyte.onrender.com)
- [Repository](https://github.com/LOKESHPJ/eventflow-incubyte)

## Clean graph map

The full vault graph is intentionally rich. For a clean review graph, use the curated map:

- [[Map/00 Map|EventFlow Map]]
- Graph View filter: `path:"Map"`

It shows only:

```text
Brief → Principles (6) → Spec → Tests → Delivery → Evidence → Release
```

## How to use the graph

1. Open **Graph View**.
2. In **Filters**, paste `path:"Map"`.
3. Start at **00 Map** and follow the branches.
4. Remove the filter to explore the full vault.
