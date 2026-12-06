/**
 * The bundle contract both render harnesses carry, proven at the layer that matters.
 *
 * `apps/web/render-preview/build.mjs` has always defined `process` for its bundles; the spec harness
 * defined `process.env.NODE_ENV` only, and answered the rest of `process` with two hand-written
 * shim files that three of fourteen entries imported and the others did not need only by luck. The
 * contract now lives in one module both harnesses spread into their esbuild options.
 *
 * This spec is the proof: its entry imports `@/lib/transport` and no shim. Without the contract the
 * bundle throws `ReferenceError: process is not defined` and `#mounted` never appears; with it the
 * entry mounts.
 *
 *   node scripts/browser-render.mjs apps/web/tests/browser/transport-without-a-shim.mjs
 */
export default {
  entry: 'apps/web/tests/browser/entries/transport-no-shim.tsx',
  viewport: { width: 800, height: 600 },
  steps: [
    {
      name: 'the transport mounts with no process shim in the entry',
      run: async ({ page, check }) => {
        const text = await page.evaluate(
          () => document.getElementById('mounted')?.textContent ?? null,
        )
        check(
          text === 'transport imported',
          `#mounted reads ${JSON.stringify(text)}, expected "transport imported"`,
        )
      },
    },
  ],
}
