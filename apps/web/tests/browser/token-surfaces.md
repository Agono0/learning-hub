# The token-surface render specs

Two specs, written to reproduce a defect and to prove it is fixed.

```bash
node scripts/browser-render.mjs apps/web/tests/browser/token-surfaces-control.mjs
node scripts/browser-render.mjs apps/web/tests/browser/token-surfaces.mjs
```

**Both fail today, on purpose.** Neither is a flaky test and neither should be deleted to make a run
green: they fail because importing `apps/web/src/components/OutlineProgressView.tsx` kills the entry
before React mounts.

The control imports the component and renders only a marker. It fails with
`page.waitForSelector: Timeout 30000ms exceeded ... waiting for locator('#root > *')`, which proves
the failure is module evaluation, not the component's markup. The chain, traced by the lane that owns
the fix: `@learning-hub/core` -> `ai.ts` -> `ai/index.ts` -> `ai/settings.ts` dynamic-imports
`@learning-hub/db`, and `packages/db/src/index.ts:22` imports `node:fs`. A dynamic import is not a
bundle boundary, so a client component ends up requiring a Node builtin. It is the same defect that
kills the dev server during compile.

The real spec renders the component in English and Arabic and checks the progress bar's track and
fill actually paint. It is a screen check for six custom properties that were referenced and defined
nowhere (`--bg-subtle`, `--bg-surface`, `--surface`, `--border-subtle`, `--muted`, `--accent`), so
the surfaces using them painted nothing until they were pointed at tokens that exist.

## When the closure is fixed

Both specs must pass without being edited. That is the before-and-after proof: same files, same
assertions, red before the fix and green after it.
