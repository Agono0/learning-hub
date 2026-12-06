import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { bundleOptions, firstLoadBytes, pageFiles, routePathOf } from './check-route-bytes.mjs'

const WEB = process.cwd() + '/apps/web'
const want = (process.argv[2] || '/feedback-studio,/implementation-intentions,/pages/designer').split(',')
const pages = pageFiles()
const byRoute = new Map(pages.map((p) => [routePathOf(p), p]))
const dir = '/tmp/entry-measure'
rmSync(dir, { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const entries = {}
const routeOf = {}
for (const route of want) {
  const page = byRoute.get(route)
  if (!page) { console.log(route, 'NO_PAGE'); continue }
  const name = route.slice(1).replace(/[^a-zA-Z0-9]+/g, '_')
  const entry = join(dir, `${name}.ts`)
  writeFileSync(entry, `import * as page from ${JSON.stringify(page)}\nconsole.log(page)\n`)
  entries[name] = entry
  routeOf[name] = route
}
const res = await build(bundleOptions(entries, join(dir, 'out')))
const keys = Object.keys(res.metafile.outputs).map((k) => resolve(WEB, k))
for (const [name, route] of Object.entries(routeOf)) {
  const start = keys.find((k) => k.endsWith(`/${name}.js`))
  console.log(route, start ? firstLoadBytes(start, res.metafile.outputs) : 'NO_CHUNK')
}
