# Pixel baselines (RV-9)

Baseline PNGs for `tests/ui/render-baseline.spec.ts`, one file per
route/width/theme: `<name>-<1280|360>-<dark|light>-chromium.png` (the
`-chromium` suffix is Playwright's default project segment).

**Status: unrun.** No baselines are committed yet, so every test in
`render-baseline.spec.ts` skips with the generation command as its reason.
A route's baseline only lands here after a person has read the PNG: a
baseline taken from a broken screen locks the bug in.

Generate against a production build (`next start`, never `next dev`, so the
`NODE_ENV`-gated readouts stay out of the shot):

```sh
npm run build --workspace @learning-hub/web
cd apps/web
LH_PROD=1 UI_SMOKE_PORT=3106 npx playwright test tests/ui/render-baseline.spec.ts --update-snapshots
```

Then open the PNGs, confirm each screen is the screen it claims to be, and
commit them. From then on the spec fails on a pixel diff bigger than
`maxDiffPixelRatio` and the CI render job uploads the diff.
