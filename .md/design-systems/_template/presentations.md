# Presentations

Source locator: `<FIGMA_URL>`. Read date: `YYYY-MM-DD`. Version: `unknown`.

## Rules
- `Sheet` renders inside the device containing block and clip, making only sibling content inert.
- `SheetActions` owns the action footer and lower safe area once.
- `ErrorPresentation` distinguishes `placement="page"` (replaces content) from `placement="sheet"` (overlays retained content).
- `FullscreenLoading` stays inside the device clip and is managed via `beginFullscreenLoading()`.
- `Skeleton` matches the layout of the screen it stands in for.

## Verification performed
- *(none yet)*

## Recheck only when
Sheet, error, loading, or safe-area presentations change in the source.
