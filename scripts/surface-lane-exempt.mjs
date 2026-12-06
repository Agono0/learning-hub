/**
 * Directories the surface-lane gate does not scan, listed here and nowhere else.
 *
 * A surface-lane violation means a shipped route asks for a key whose lane its manifest does not
 * load, so the key paints as itself. These two directories ship no route. Each file is a harness
 * that renders a real component to static markup or a screenshot, and it resolves keys through the
 * full translator (`createTranslator`), which holds every lane, so a lane gap cannot show up there.
 * The component the harness renders is still scanned where it lives, under its own surface.
 *
 * `apps/web/tests/surface-lane-exempt.test.ts` holds the other side: an entry here must stay outside
 * `apps/web/app` and `apps/web/src`, hold no manifest and no Next route file, and be imported by
 * nothing that ships. Add a path only with a reason on its line, and keep the list short.
 */
export const EXEMPT_ROOTS = [
  // Node scripts that write static HTML for layout and Arabic-length measurements (RUN.md).
  'apps/web/render-preview',
  // Entry bundles for scripts/browser-render.mjs screenshots.
  'apps/web/tests/browser/entries',
]
