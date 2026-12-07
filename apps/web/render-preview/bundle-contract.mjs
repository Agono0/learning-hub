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
/**
 * What esbuild may resolve an extensionless import to.
 *
 * esbuild's default list has no `.mjs`, and the i18n registry imports its lane table as
 * `./lanes/lane-loaders`, a generated `.mjs` module with a `.d.ts` beside it (#4531 renamed it from
 * `.ts`). Without this entry every bundle that reaches the registry fails with
 * `Could not resolve "./lanes/lane-loaders"` and the harness dies before it measures anything. That
 * one rename darkened three instruments at once - the render sweep, the page bundles `shoot.mjs`
 * builds, and the route-bytes gate - so the list lives here rather than in each of them.
 * TypeScript and Next already resolve `.mjs`; this only teaches the bundler what they know. `.css`
 * and `.json` keep a page that imports a stylesheet or a catalog bundling as it did.
 */
export const RESOLVE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.css', '.json']

export const BROWSER_BUNDLE = {
  jsx: 'automatic',
  format: 'iife',
  resolveExtensions: RESOLVE_EXTENSIONS,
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
   *
   * `.css` is that case arriving: `app/global-error.tsx` imports `./globals.css`, which reaches
   * katex's stylesheet, and without a loader esbuild reads it as a stylesheet of its own and then
   * fails 61 times over - once for `tailwindcss`, which only the app's build resolves, and once per
   * font file katex references. `empty` drops the bytes instead of parsing them, so an imported
   * stylesheet contributes nothing to a bundle that never needed it: the shell links `panel.css`
   * for the styles a frame actually shows (#6071). No entry in the tree imports a stylesheet it
   * expects to ship, and this is the loader that keeps it that way.
   */
  loader: { '.svg': 'dataurl', '.css': 'empty' },
}
