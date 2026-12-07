/**
 * Every settings route reaches a translator (spec 25, T4, #2743).
 *
 * The defect this pins is not a wrong locale - it is a page with no translator at all, whose copy
 * is English literals in the JSX. Five routes were in that state: /settings/browser, /direction,
 * /platform-failures, /policy and /windows. On main this test lists exactly those five; with the
 * five panels converted it lists none.
 *
 * It follows the route's own imports, including the `next/dynamic` ones, because most settings
 * pages are a shell that renders a panel: the copy is one file away from the route, and a check
 * that stopped at the route file would pass every one of them.
 *
 * What it cannot see: a route that reaches a translator through a sibling panel while another
 * panel on the same page is still English. /settings/updates is that case - its page renders
 * `ReleaseReadinessPanel` beside the updates panel - so the sixth panel is pinned by its own test
 * instead.
 */
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

/**
 * The app tree to scan. `SETTINGS_TRANSLATED_ROOT` exists so the red can be re-proved against
 * another checkout - `git archive origin/main apps/web/app apps/web/src | tar -x -C /tmp/maincut`
 * then `SETTINGS_TRANSLATED_ROOT=/tmp/maincut/apps/web npx vitest run tests/settings-routes-translated.test.ts`
 * lists the five routes this test was written for.
 */
const ROOT = process.env.SETTINGS_TRANSLATED_ROOT
  ? resolve(process.env.SETTINGS_TRANSLATED_ROOT)
  : resolve(__dirname, '..')
const PAGE_ROOT = join(ROOT, 'app/settings')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

/** Where a `@/…` or relative specifier lands, or null when it is a package. */
function resolveSpecifier(specifier: string, from: string): string | null {
  let base: string | null = null
  if (specifier.startsWith('@/')) base = join(ROOT, 'src', specifier.slice(2))
  else if (specifier.startsWith('.')) base = resolve(dirname(from), specifier)
  if (!base) return null
  for (const extension of ['.tsx', '.ts', '/index.tsx', '/index.ts']) {
    const candidate = base + extension
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** Every local file a module imports, static or through `next/dynamic`. */
function localImports(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const specifiers = [...text.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1])
  for (const match of text.matchAll(/import\(\s*'([^']+)'\s*\)/g)) specifiers.push(match[1])
  return specifiers
    .map((specifier) => resolveSpecifier(specifier, file))
    .filter((path): path is string => path !== null)
}

/** Whether this file, or anything it renders within three hops, calls the app translator. */
function reachesTranslator(file: string, seen = new Set<string>(), depth = 0): boolean {
  if (seen.has(file) || depth > 3) return false
  seen.add(file)
  if (/useAppTranslator\s*\(/.test(readFileSync(file, 'utf8'))) return true
  return localImports(file).some((next) => reachesTranslator(next, seen, depth + 1))
}

describe('the settings routes', () => {
  const pages = walk(PAGE_ROOT).filter((path) => path.endsWith('/page.tsx'))

  it('are all scanned, so a green run cannot mean the walk found nothing', () => {
    expect(pages.length).toBeGreaterThanOrEqual(30)
  })

  it('each reach a translator, directly or through the panel they render', () => {
    const silent = pages
      .filter((page) => !reachesTranslator(page))
      .map((page) => relative(ROOT, page))
    expect(silent).toEqual([])
  })
})
