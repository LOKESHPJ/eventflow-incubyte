---
title: Project Graph
status: active
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - graph
---

# Project Graph

> [!tip] Interactive canvas
> Open the **Obsidian Canvas** version: [[10-project-graph.canvas|EventFlow project graph]].
>
> It lays out the brief, six principles, baseline spec, test plan, delivery, traceability and release
> in one visual map.

## Flow

```mermaid
flowchart LR
    B[Incubyte brief] --> S[Pre-project spec]
    P1[P1 Quality] --> S
    P2[P2 Ownership] --> S
    S --> T[Pre-project test plan]
    P3[P3 Collaboration] --> T
    T --> D[Delivery plan]
    P4[P4 Mastery] --> D
    D --> R[Traceability]
    P5[P5 Feedback] --> R
    R --> L[Release v1.7.0]
    P6[P6 Customers] --> L
    S --> A[ADRs]
    T --> C[Test cases]
    D --> U[Team update]
```

## Six principles mapped to the delivery chain

| Principle | Where it enters | Proof |
| --- | --- | --- |
| P1 Quality with Pragmatism | Baseline spec + test plan | [[05-delivery-plan#3. TDD slices (backend)]], verifier |
| P2 Extreme Ownership | Platform and operations | Health/readiness, risk register |
| P3 Proactive Collaboration | Spec, ADRs, traceability | [[06-traceability]] |
| P4 Active Pursuit of Mastery | Seating, layouts, payments | [[02-technical-spec]] |
| P5 Feedback | Browser checks, bugs, rewrites | [`feedback-log.md`](../feedback-log.md) |
| P6 Ecstatic Customers | Discovery, checkout, tickets | Screenshots, live demo |

## Clean Graph View

For the native Obsidian graph, open [[Map/00 Map|EventFlow Map]] and set the Graph View filter to:

```text
path:"Map"
```

That view keeps only the brief, six principles, spec, tests, delivery, evidence and release. The
full vault graph remains available when the filter is cleared.

## How to use the graph

1. Open [[10-project-graph.canvas|the canvas]] in Obsidian.
2. Start at **Incubyte brief**, then follow the arrows left to right.
3. Each principle arrow shows where that principle enters the delivery chain.
4. Open any file node to read the detail.

The canvas can be edited visually: drag nodes, add notes, or attach new evidence. It is plain JSON in
the vault, so it can also be reviewed in Git.

## Related

- [[00a-pre-project-spec|Pre-project spec]]
- [[03a-pre-project-test-plan|Pre-project test plan]]
- [[01a-six-principles|Six principles]]
- [[00-project-home|Project home]]
