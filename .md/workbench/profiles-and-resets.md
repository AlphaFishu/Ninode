# Profiles, in-place edits, and reset scopes

Local architecture contract for `src/platform/engine/previewData.ts`, `src/platform/engine/resets.ts`, and `InspectorPanel.vue`.

## In-place data edits

`editPreviewData(mutate)` increments `requestEpoch`, applies changes directly to mounted data, snapshots and restores scroll positions of surviving scroll containers before paint (scoped to viewport and edit revision), and suppresses transition motion for update frames.

## Profiles

- Built-in presets are protected; `Save` updates custom presets only; `Save as new` creates a custom preset capturing current value fields.
- Changing Starting data preserves the selected Profile. Applying a Profile preserves history records and values not owned by the capability change.

## Reset controls

- **Refresh page:** cancels pending work, remounts current view from top; keeps all data, history, conditions, profile.
- **Run from start:** navigates to start page; keeps data, conditions, profile.
- **Previous step:** restores prior navigation + presentation checkpoint; never undoes data or replays a completed step.
- **Clear cache › only interaction cache (default):** calls `clearTransientState()` (closes sheets, cancels pending operations and `waitFor` timers, clears toasts and transient OS overlays), calls `pack.data.clearInteractions` and `pack.sessionState.clear()`; keeps authored values, capabilities, history, setups, preferences, and Journey/State switches; returns to start page.
- **Clear cache › all cache:** runs everything above, restores selected starting data and saved Profile, discards unsaved overrides, resets all Journey and State switches back to defaults, and resets page-reference origin to direct entry; keeps saved Profile library, project files, language, device/scale, and OS settings.

## Recheck only when

Cache scopes, Profile persistence, or in-place scroll preservation semantics change.
