# SHARED-EDITS (S4-S58)

Registry: new lane pair `packages/core/src/i18n/catalogs/lanes/s58-hud-states.ts` (en) and
`s58-hud-states.ar.ts` (ar, MSA). The lane registry (`files.ts`, `en-lanes.ts`, `ar-lanes.ts`) is
generated and NOT edited in this patch. At merge run `node scripts/gen-lane-catalogs.mjs` and commit
its output. Until then the two keys below render as their key names.

Keys, 2, present in en and ar (both used by `SystemDynamicsHUD`, archetype panel):

- s58.hud.systemdynamics.noData (score is 0 or absent: no diagnosis to map)
- s58.hud.systemdynamics.unconfirmed (no discrepancy listed, but the archetype score is under 90)

The existing "Canonical archetype perfectly mapped" sentence is unchanged; it now shows only when
the score supports it.

Registry lines the generator will add:

- `files.ts`: `en_s58_hud_states` / `ar_s58_hud_states` pair for lane `s58-hud-states`
- `en-lanes.ts`: import of `./s58-hud-states` `en`
- `ar-lanes.ts`: import of `./s58-hud-states.ar` `ar`
