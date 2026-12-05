# Shared edits for slice S52 (HUD sweep, second half)

No new user-facing strings. No lane pair was added, and no lane registry, catalog baseline, or
`docs/render-shots.json` entry was touched.

Changes are confined to 14 HUD components under `apps/web/src/ui` plus a render harness:

- 14 `*HUD.tsx` files: wrapping and spacing only (header rows, truncate to wrap, badge whitespace, one
  light-mode alert colour, one 4-column to 2-column grid on small screens). No prop or type changes.
- `apps/web/render-preview/s52-entry.tsx`, `s52.html`, `shoot-s52.mjs`: new harness used for the shots in
  `docs/render-verdicts/s52-hud-b.md`. It is self-contained and does not touch the older `hud-entry.tsx`.
- `docs/render-verdicts/s52-hud-b.md`: new.

One copy change is behavioural, not a new string: `ThresholdLiminalHUD` no longer falls back to
"Portal crossed: ..." when `canCrossPortal` is false. The existing sentence is only shown when the
diagnostic reports the portal crossed, and the guidance banner is hidden when there is no summary to show.
