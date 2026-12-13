# Product requirements (PRD)

## Purpose

Ninode Studio is a local environment where a designer builds and tries new app features with an AI coding session on top of a faithful working copy (the Master) of one or more products. The designer asks in chat; the workbench is where they open the result to **see it, walk through it, test it and decide**.

## Users

| Person | Role |
| --- | --- |
| Owner / maintainer | Builds and corrects each product Master and the workbench with one or more coding agents. |
| Designer | Asks a coding agent in chat to build inside a Project, then opens Ninode Studio to see, walk, test and decide. Does not author screens or flows in the workbench. |
| AI coding session | Reads a Project folder and builds what it describes, inside that folder only. |

## Core requirements

1. **Master:** Each product's standard app and authored flows are read-only in the workbench.
2. **Project (branch):** Designers branch a Master into `workspace/profiles/<profile>/projects/<slug>/` (or `workspace/author-samples/<sample>/projects/<slug>/`), readable by coding agents and Git.
3. **Project capabilities:** Set conditions (start page, profile, data, step outcomes, page states), add new pages, and fork Master pages without modifying Master files.
4. **Unified workbench:** Controls product, project, flow, conditions, profile, data, device and language.
5. **Harmonized workbench:** One name, one home, one implementation per concept. Clutter is a defect.
6. **Flow archive (Ninode):** Compact node flowchart drawn by general rule for any flow without per-flow tweaks.
7. **Two independent design systems:** App design systems and workbench UI are strictly isolated.
8. **See and decide:** Browse the full app or crop one path, run Journey / State / Data tests, and navigate via mini map and full overview.
9. **Multi-product, multi-DS:** Adding a product or design system adds one contract-compliant folder; the platform does not change.
10. **Portable knowledge:** Small linked shards live in the repository alongside code.

## Out of scope

Real backend submissions, real user accounts, device hardware permissions (camera, NFC, biometrics, location), edits to external design files/wikis/repos, production-rollout claims, and multi-user server hosting.
