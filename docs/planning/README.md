# EventFlow — Planning Vault

This folder is a self-contained **Obsidian vault** for the EventFlow project. It holds the product
spec, technical spec, test plan, delivery plan, decisions and traceability in one place.

## Open it in Obsidian

1. Open Obsidian.
2. Choose **Open folder as vault**.
3. Select:

   ```text
   C:\Users\acer\eventflow-incubyte\docs\planning
   ```

4. Start at [[00-project-home|Project home]].

Obsidian will create a local `.obsidian/` settings folder. Its workspace/cache files are ignored by
Git, so the vault stays clean.

## Clean Graph View

The curated map is [`Map/00 Map.md`](Map/00%20Map.md). The repository tracks
`.obsidian/graph.json` with the filter:

```text
path:"Map"
```

That produces the readable graph shown in the
[README screenshot](../screenshots/27-obsidian-graph.png): brief, six principles, spec, tests,
delivery, evidence and release. Clear the filter to explore the full vault.

## What is inside

| Note | Purpose |
| --- | --- |
| [[Home|Home]] | The graph hub: every spec, principle, test and evidence note |
| [[Map/00 Map|Clean graph map]] | Curated graph used by Obsidian Graph View (`path:"Map"`) |
| [[00-project-home|Project home]] | Status, metrics, links and a 10-minute review path |
| [[00a-pre-project-spec|Pre-project spec]] | The project-start baseline: scope, requirements and success criteria |
| [[01a-six-principles|Six principles]] | Incubyte’s principles mapped to requirements, tests and evidence |
| [[03a-pre-project-test-plan|Pre-project test plan]] | The quality strategy agreed before implementation |
| [[10-project-graph.canvas|Project graph (Canvas)]] | Visual brief → principles → spec → tests → release |
| [[10-project-graph|Project graph (notes)]] | Mermaid version and reading guide |
| [[01-product-spec|Product spec]] | Users, journeys, functional and non-functional requirements |
| [[02-technical-spec|Technical spec]] | Architecture, data model, API, state machines and security |
| [[03-test-plan|Test plan]] | Living strategy, environments, entry/exit criteria and coverage |
| [[04-test-cases|Test cases]] | Requirement-linked manual and automated cases |
| [[05-delivery-plan|Delivery plan]] | Slices, milestones, definition of done and release checklist |
| [[06-traceability|Traceability]] | Requirement → code → test → evidence |
| [[07-risk-register|Risk register]] | Risks, impact, mitigation and owner |
| [[08-decisions/adr-001-react-router|Decision records]] | The “why” behind the main technical choices |
| [[09-team-update|Team update]] | Current status, review path and next steps |

## Principle nodes

The graph has one node per principle:

- [[P1-quality-with-pragmatism|P1 — Quality with Pragmatism]]
- [[P2-extreme-ownership|P2 — Extreme Ownership]]
- [[P3-proactive-collaboration|P3 — Proactive Collaboration]]
- [[P4-active-pursuit-of-mastery|P4 — Active Pursuit of Mastery]]
- [[P5-feedback|P5 — Give, Invite, and Act on Feedback]]
- [[P6-ecstatic-customers|P6 — Create Ecstatic Customers]]

## Conventions

- `FR-*` functional requirements, `NFR-*` non-functional requirements.
- `TC-*` test cases, `ADR-*` architecture decision records.
- `#status/active`, `#status/done`, `#risk/open` tags keep the graph filterable.
- Commit references are the source of truth for TDD evidence.
- Mermaid diagrams render natively in Obsidian reading mode.

## Provenance

This dossier is a **living specification**. It was assembled from the Incubyte assessment brief, the
shipped implementation and the actual Git history, then kept alongside the code. It is not a
retroactive claim that every note existed before the first commit; it is the specification and test
plan the project is held to now, with executable evidence behind each claim.

## Related repository docs

- [README](../../README.md)
- [Architecture](../architecture.md)
- [Test report](../test-report.md)
- [TDD evidence](../tdd-evidence.md)
- [Assessment compliance](../assessment-compliance.md)
