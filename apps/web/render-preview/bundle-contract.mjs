/**
 * What a browser bundle of this app's code needs from the tool that builds it.
 *
 * Two harnesses bundle app code to run in a real browser with no bundler runtime:
 * `scripts/browser-render.mjs` (a spec's entry, opened in Chromium to check what a person sees and
 * feels) and `apps/web/render-preview/build.mjs` (a page's entry, photographed). They differ in what
 * they add for themselves - a spec's aliases and externals, the app's `next/*` stubs - and they must
 * not differ in this, because this is a property of the code they bundle, not of either harness.
 *
 * `process` is the case that forced it. Next replaces `process.env.NEXT_PUBLIC_*` at build time, and
 * the app's client graph reads it at module scope (`@/lib/transport` chooses the hub worker or HTTP
 * that way). esbuild replaces only what it is told to, so without the banner the reference survives
 * into the browser and throws `ReferenceError: process is not defined` before anything mounts. The
 * tree used to answer that per entry, with two near-identical shim files and a "must be the first
 * import" rule every new entry had to remember: three of fourteen entries imported one, and the
 * rest were safe only because their import graphs happened not to reach `process`.
 */
export const BROWSER_BUNDLE = {
  jsx: 'automatic',
  format: 'iife',
  // `process.env.NODE_ENV` is replaced, so a bundle reads the development branch instead of a
  // literal. The rest of `process` comes from the banner below.
  define: { 'process.env.NODE_ENV': '"development"' },
  /**
   * A stub, and worth saying so: it claims `platform: "browser"`, `version: ""` and a `cwd` of
   * `/`. A component that branches on those gets the browser branch. render-preview has shipped
   * this stub since it was written; sharing it makes both harnesses tell the same small lie
   * instead of one lying and the other crashing.
   */
  banner: {
    js: 'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;',
  },
  /**
   * A component that imports an icon or a logo gets its bytes inlined; without a loader esbuild has
   * none for `.svg` and the first entry that imports one fails to build. No client component
   * imports one today, so this half is latent - it is here so the first one that does cannot split
   * the two harnesses again.
   */
  loader: { '.svg': 'dataurl' },
}
