# Rereading external sources

Read-only protocol for rechecking `<FIGMA_URL>` and `<KNOWLEDGE_SOURCE_URL>`.

1. Start with the narrow question. Given a screenshot page id, resolve it with `npm run page-ref -- <ID>`. Read the feature record's origin, verdict, competing evidence, and open questions before searching remotely.
2. Name the uncertainty (visual variant, entry/return path, prerequisite, data condition, availability, motion, or deployed version). Read only what resolves it; prefer a known locator over broad search.
3. Use only tools attached to this session, read-only. Report missing tools or permissions rather than working around them. A failed search is not proof of absence.
4. For an existing screen, inspect its active design file and current spec, state, error, offline, and flow pages first. Follow cross-file links only when the active file delegates.
5. A knowledge-base summary is a lead; open the original before deciding.
6. Check audience, platform, locale, variant, and version. Design-role labels like "Master" or "current spec" are not proof of rollout.
7. Trace canvas arrows as well as prototype links: endpoints, arrowheads, conditions, hotspots, and destination version.
8. For icons, inspect the actual instance and rendered glyph, not just file name or box size.
9. On a contradiction, reopen the narrow original, record version and read date (or `unknown`), keep the old verdict as superseded history, and update the record and code links.

## Recheck only when

The source recheck workflow itself changes.
