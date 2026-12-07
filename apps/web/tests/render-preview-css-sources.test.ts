import { readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve as pathResolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cssSources } from '../render-preview/css-sources.mjs'

/**
 * The harness stylesheet must cover every route it photographs (#5136).
 *
 * `build-css.mjs` compiles the app's real Tailwind output into `panel.css`, but only over the
 * paths `cssSources` names. When that list was kept by hand it named 11 of the app's 162 route
 * directories, so a shot of any other route was styled without that route's own classes: the
 * "Move to today" pill on /schedule lost its `text-(--ac-deep)` and measured 1.65:1 against a
 * palette that actually gives 7.82:1. These tests are the lock on the list, not on the routes.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const APP = join(WEB, 'app')

const dirsIn = (parent) =>
  readdirSync(parent).filter((name) => {
    try {
      return statSync(join(parent, name)).isDirectory()
    } catch {
      return false
    }
  })

const covers = (roots, target) => {
  const withSep = target.endsWith(sep) ? target : target + sep
  return roots.some((root) => root === target || withSep.startsWith(root.endsWith(sep) ? root : root + sep))
}

describe('render-preview stylesheet sources', () => {
  it('finds the app routes it is checking against', () => {
    // A guard on the guard: if this ever returns nothing, the coverage test below would pass
    // vacuously and stop protecting anything.
    expect(dirsIn(APP).length).toBeGreaterThan(100)
  })

  it('scans every route directory under app', () => {
    const roots = cssSources(WEB)
    const uncovered = dirsIn(APP).filter((dir) => !covers(roots, join(APP, dir)))
    expect(uncovered).toEqual([])
  })

  it('scans the components and ui the shells render', () => {
    const roots = cssSources(WEB)
    expect(covers(roots, join(WEB, 'src/components'))).toBe(true)
    expect(covers(roots, join(WEB, 'src/ui'))).toBe(true)
  })
})
