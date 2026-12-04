/**
 * Regenerate apps/web/tests/fixtures/undeclared-routes.json from the real route tree,
 * or check that the committed copy still matches it.
 *
 * The baseline in that fixture is generated, never hand-merged: a stale copy turns
 * route-access red for every lane, and hand resolution is how it grew duplicate entries
 * (api/auth/pair and api/auth/setup twice) and stopped agreeing with PUBLIC_ROUTES.
 *
 * Run from the repo root after any merge that adds, removes or publishes a route:
 *   npx tsx scripts/generate-undeclared-routes.ts
 *
 * Or check freshness without writing (`npm run check:route-baseline`):
 *   npx tsx scripts/generate-undeclared-routes.ts --check
 *
 * The check exists because route-access cannot see every kind of staleness: a route
 * that declares its own access is "declared" for that test, so it never appears in
 * its unlisted set, and a lane can add it without regenerating while the gate stays
 * green. The fixture is the generator's output; only the generator can tell whether
 * the committed file is that output.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GUARDED_ROUTES,
  PUBLIC_ROUTES,
  isPublicRoute,
} from '../packages/core/src/permissions/guard'

export type RouteBaseline = {
  public: string[]
  undeclared: string[]
}

export type BuiltBaseline = RouteBaseline & { routeCount: number; guardedCount: number }

function routePaths(base: string, dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routePaths(base, p, out)
    else if (name === 'route.ts') {
      out.push(relative(base, dir).split('\\').join('/'))
    }
  }
  return out
}

/** Walk the route tree and return the baseline it implies. Pure: writes nothing. */
export function buildBaseline(rootDir: string): BuiltBaseline {
  const webApp = join(rootDir, 'apps/web/app')
  const routes = routePaths(webApp, join(webApp, 'api'))
  const guarded = new Set(Object.keys(GUARDED_ROUTES))
  const pub = [...new Set(Object.keys(PUBLIC_ROUTES))].sort()
  const undeclared = [...new Set(routes.filter((r) => !isPublicRoute(r) && !guarded.has(r)))].sort()
  return { public: pub, undeclared, routeCount: routes.length, guardedCount: guarded.size }
}

/** The exact bytes the fixture file should hold for this baseline. */
export function renderBaseline(comment: string, baseline: RouteBaseline): string {
  return (
    JSON.stringify(
      { _comment: comment, public: baseline.public, undeclared: baseline.undeclared, pending: [] },
      null,
      2,
    ) + '\n'
  )
}

/** Human-readable differences between the committed baseline and the generated one. */
export function describeDrift(current: RouteBaseline, next: RouteBaseline): string[] {
  const lines: string[] = []
  for (const field of ['public', 'undeclared'] as const) {
    const have = new Set(current[field] ?? [])
    const want = new Set(next[field])
    for (const entry of [...want].sort()) if (!have.has(entry)) lines.push(`+ ${field}: ${entry}`)
    for (const entry of [...have].sort()) if (!want.has(entry)) lines.push(`- ${field}: ${entry}`)
  }
  return lines
}

function main(): void {
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
  const fixturePath = join(root, 'apps/web/tests/fixtures/undeclared-routes.json')
  const check = process.argv.includes('--check')
  const currentText = readFileSync(fixturePath, 'utf8')
  const current = JSON.parse(currentText) as { _comment: string } & RouteBaseline
  const baseline = buildBaseline(root)
  const nextText = renderBaseline(current._comment, baseline)
  const summary = `routes ${baseline.routeCount} public ${baseline.public.length} guarded ${baseline.guardedCount} undeclared ${baseline.undeclared.length}`

  if (check) {
    if (currentText !== nextText) {
      console.error(
        `route baseline is stale: the committed fixture is not what the route tree generates (${summary})`,
      )
      for (const line of describeDrift(current, baseline)) console.error(`  ${line}`)
      console.error(
        'Regenerate it, do not hand-edit it: npx tsx scripts/generate-undeclared-routes.ts',
      )
      process.exit(1)
    }
    console.log(`route baseline is fresh: ${summary}`)
    return
  }

  writeFileSync(fixturePath, nextText)
  console.log(summary)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
