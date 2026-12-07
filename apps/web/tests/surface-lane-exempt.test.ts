/**
 * The surface-lane gate's exemption list cannot swallow a shipped route.
 *
 * `scripts/surface-lane-exempt.mjs` names directories `check-surface-lanes.mjs` does not scan.
 * That is only sound while each one is a harness: outside the app and src trees, no manifest, no
 * Next route file, and imported by nothing that ships.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain .mjs module with no type declarations
import { EXEMPT_ROOTS } from '../../../scripts/surface-lane-exempt.mjs'

const REPO = resolve(__dirname, '../../..')
const SHIPPED = ['apps/web/app', 'apps/web/src']
const ROUTE_FILE =
  /^(route|page|layout|loading|error|not-found|middleware|template|default)\.[cm]?[jt]sx?$/

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (name === 'node_modules') return []
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

const roots = EXEMPT_ROOTS as string[]

describe('the surface-lane exemption list', () => {
  it('is short and has no duplicates', () => {
    expect(roots.length).toBeGreaterThan(0)
    expect(roots.length).toBeLessThanOrEqual(4)
    expect(new Set(roots).size).toBe(roots.length)
  })

  for (const root of roots) {
    describe(root, () => {
      it('is a real directory outside the shipped trees', () => {
        expect(existsSync(join(REPO, root)), `${root} does not exist`).toBe(true)
        for (const shipped of SHIPPED) {
          expect(root === shipped || root.startsWith(`${shipped}/`)).toBe(false)
          expect(shipped.startsWith(`${root}/`) || shipped === root).toBe(false)
        }
      })

      it('holds no lane manifest and no Next route file', () => {
        const files = walk(join(REPO, root)).map((f) => f.slice(REPO.length + 1))
        const bad = files.filter((f) => {
          const base = f.split('/').pop() ?? ''
          return /-lanes\.ts$/.test(base) || ROUTE_FILE.test(base)
        })
        expect(bad).toEqual([])
      })

      it('is imported by nothing that ships', () => {
        const hits: string[] = []
        for (const shipped of SHIPPED) {
          for (const file of walk(join(REPO, shipped))) {
            if (!/\.[cm]?[jt]sx?$/.test(file)) continue
            const text = readFileSync(file, 'utf8')
            const leaf = root.split('/').slice(-2).join('/')
            if (new RegExp(`from\\s+['"][^'"]*${leaf}/`).test(text))
              hits.push(file.slice(REPO.length + 1))
          }
        }
        expect(hits).toEqual([])
      })
    })
  }

  it('the gate skips a violation in an exempt directory and still fails one in a shipped route', () => {
    const exempt = join(REPO, roots[0], '__lane-probe__.tsx')
    const shipped = join(REPO, 'apps/web/src/server/handlers/__lane-probe__.ts')
    const body = "export const x = (t: (k: string) => string) => t('l7.embed.open')\n"
    const gate = () => {
      try {
        const out = execFileSync('node_modules/.bin/tsx', ['scripts/check-surface-lanes.mjs'], {
          cwd: REPO,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        })
        return { code: 0, out }
      } catch (error) {
        const e = error as { status: number; stdout: string }
        return { code: e.status, out: e.stdout }
      }
    }
    try {
      writeFileSync(exempt, body)
      const skipped = gate()
      expect(skipped.code).toBe(0)
      expect(skipped.out).not.toContain('__lane-probe__')
      writeFileSync(shipped, body)
      const caught = gate()
      expect(caught.code).toBe(1)
      expect(caught.out).toContain('handlers/__lane-probe__.ts')
    } finally {
      rmSync(exempt, { force: true })
      rmSync(shipped, { force: true })
    }
  }, 90_000)
})
