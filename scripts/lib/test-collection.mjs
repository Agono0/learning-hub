import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * The rules behind `check-uncollected-tests.mjs`, kept apart from the vitest calls so they can be
 * exercised on a tree with no runner in it (#6770).
 *
 * Nothing here copies a config's include globs. A package's own runner answers which files it
 * selects; these functions only decide which files that answer has to cover, and which files belong
 * to another runner. That second question is settled by what the file imports, not by where it sits:
 * a `scripts/` path is a convention, and a convention is what put 166 Playwright specs under
 * `apps/web/tests/ui/` where a directory rule would have called them uncollected vitest tests.
 */

/** A file vitest itself would look for by name. */
export const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/

/**
 * Which other runner owns this file, read from its own first lines. Null means no other runner
 * claims it, so the package's vitest runner has to.
 */
export function otherRunner(rel, head) {
  if (/@playwright\/test/.test(head)) {
    return rel.startsWith('tests/e2e/')
      ? 'Playwright through vitest.e2e.config.mjs'
      : 'Playwright through apps/web/playwright.config.ts'
  }
  if (/from ['"]node:test['"]/.test(head)) return 'node:test through scripts/run-node-tests.mjs'
  if (rel.startsWith('scripts/')) return 'node:test through scripts/run-node-tests.mjs'
  return null
}

/** The package whose runner owns a file: the nearest package directory above it. */
export function ownerOf(rel, packages) {
  let owner = null
  for (const pkg of packages) {
    if (rel !== pkg.rel && !rel.startsWith(pkg.rel + '/')) continue
    if (!owner || pkg.rel.length > owner.rel.length) owner = pkg
  }
  return owner
}

/**
 * Sort every test file into one of three answers: collected by its package's runner, uncollected
 * (the defect this gate exists for), or another runner's.
 *
 * `collected` maps a package's rel path to `{ files: Set<abs>, asked: string[] }`. A file whose
 * package is absent from that map is not dropped quietly — a package that runs vitest but was never
 * asked is a hole in the check, so it comes back as unasked and the gate says so.
 */
export function classify({ root, entries, packages, collected }) {
  const uncollected = []
  const outOfScope = []
  const unasked = []
  let checked = 0
  for (const { file, head } of entries) {
    const rel = file.startsWith(root + '/') ? file.slice(root.length + 1) : file
    const why = otherRunner(rel, head)
    if (why) {
      outOfScope.push([rel, why])
      continue
    }
    const owner = ownerOf(rel, packages)
    if (!owner) continue
    const selected = collected.get(owner.rel)
    if (!selected) {
      unasked.push([rel, owner.rel])
      continue
    }
    checked++
    if (!selected.files.has(file)) uncollected.push([rel, owner.rel, selected.asked ?? []])
  }
  return { checked, uncollected, outOfScope, unasked }
}

/** Every package under apps/ and packages/ whose scripts run vitest, with the configs they name. */
export function vitestPackages(root) {
  const out = []
  for (const group of ['apps', 'packages']) {
    const base = join(root, group)
    if (!existsSync(base)) continue
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const dir = join(base, entry.name)
      const pkgFile = join(dir, 'package.json')
      if (!existsSync(pkgFile)) continue
      const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'))
      const scripts = Object.values(pkg.scripts ?? {}).filter(
        (v) => typeof v === 'string' && /\bvitest\b/.test(v),
      )
      if (scripts.length === 0) continue
      const configs = new Set()
      for (const script of scripts) {
        const m = /--config\s+(\S+)/.exec(script)
        if (m) configs.add(m[1])
      }
      out.push({ dir, rel: relative(root, dir), configs: [...configs] })
    }
  }
  return out
}
