/**
 * Regenerate apps/web/tests/fixtures/undeclared-routes.json from the real route tree.
 *
 * The baseline in that fixture is generated, never hand-merged: a stale copy turns
 * route-access red for every lane, and hand resolution is how it grew duplicate entries
 * (api/auth/pair and api/auth/setup twice) and stopped agreeing with PUBLIC_ROUTES.
 *
 * Run from the repo root after any merge that adds, removes or publishes a route:
 *   npx tsx scripts/generate-undeclared-routes.ts
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GUARDED_ROUTES,
  PUBLIC_ROUTES,
  isPublicRoute,
} from '../packages/core/src/permissions/guard'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const API = join(root, 'apps/web/app/api')
const fixturePath = join(root, 'apps/web/tests/fixtures/undeclared-routes.json')

function routePaths(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routePaths(p, out)
    else if (name === 'route.ts') {
      const rel = relative(join(root, 'apps/web'), dir).split('\\').join('/')
      out.push(rel.replace(/^app\//, ''))
    }
  }
  return out
}

const routes = routePaths(API)
const guarded = new Set(Object.keys(GUARDED_ROUTES))
const pub = [...new Set(Object.keys(PUBLIC_ROUTES))].sort()
const undeclared = [...new Set(routes.filter((r) => !isPublicRoute(r) && !guarded.has(r)))].sort()

const old = JSON.parse(readFileSync(fixturePath, 'utf8')) as { _comment: string }
writeFileSync(
  fixturePath,
  JSON.stringify({ _comment: old._comment, public: pub, undeclared, pending: [] }, null, 2) + '\n',
)
console.log(
  `routes ${routes.length} public ${pub.length} guarded ${guarded.size} undeclared ${undeclared.length}`,
)
