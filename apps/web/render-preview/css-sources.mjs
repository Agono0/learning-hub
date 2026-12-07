import path from 'node:path'

/**
 * What Tailwind scans when it compiles the harness stylesheet.
 *
 * `app` is scanned as a whole rather than route by route. The list used to name nine route
 * directories by hand; it drifted to 11 of the app's 162 routes, and a route missing from it was
 * photographed with its own classes absent from `panel.css`, so the shot measured a page the app
 * never renders (#5136). `tests/render-preview-css-sources.test.ts` fails if that comes back.
 */
export function cssSources(web) {
  return [
    path.join(web, 'render-preview/entry.tsx'),
    path.join(web, 'src/ui'),
    path.join(web, 'src/components'),
    path.join(web, 'app'),
    path.join(web, 'render-preview/s44-entry.tsx'),
  ]
}
