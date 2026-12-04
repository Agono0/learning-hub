/**
 * Writes apps/web/public/manifest.webmanifest from the typed manifest the route serves, so the
 * static file cannot drift from it. Run: npm run gen:manifest
 */
import { writeFileSync } from 'node:fs'
import { withAccessibleInstall } from '../packages/core/src/platform/manifest'
import { SHIPPED_MANIFEST } from '../apps/web/src/server/handlers/platform/manifest/shipped'

const doc = withAccessibleInstall(SHIPPED_MANIFEST)
writeFileSync(
  new URL('../apps/web/public/manifest.webmanifest', import.meta.url),
  `${JSON.stringify(doc, null, 2)}\n`,
)
console.log('wrote apps/web/public/manifest.webmanifest')
