/**
 * A workflow that GitHub cannot parse runs NO jobs, and reports that as a completed run rather than
 * a red one. That is what happened from the commit that ported the release pipeline until the
 * expression fix: `UI_SMOKE_PORT: ${{ 3100 + matrix.shard }}` made the whole file invalid, so every
 * run finished in seconds having executed nothing, and the silence looked like a queue.
 *
 * These are the two things that would have caught it in a second, without a run:
 *  1. the job list is what this repo expects, so a file that parses to no jobs fails here;
 *  2. no `${{ }}` expression does arithmetic with `+`, which GitHub's parser rejects in this
 *     position even though the expression language documents the operator.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (f: string) => readFileSync(`.github/workflows/${f}`, 'utf8')

/** Job ids: two-space keys directly under the top-level `jobs:` key. */
function jobIds(src: string): string[] {
  const start = src.search(/^jobs:\s*$/m)
  if (start < 0) return []
  const rest = src.slice(start + 'jobs:'.length)
  const end = rest.search(/^\S/m)
  const block = end < 0 ? rest : rest.slice(0, end)
  return [...block.matchAll(/^ {2}([a-z0-9-]+):\s*$/gm)].map((m) => m[1]!)
}

/** Every `${{ ... }}` expression in the file. */
function expressions(src: string): string[] {
  return [...src.matchAll(/\$\{\{([^}]*)\}\}/g)].map((m) => m[1]!)
}

describe('workflow job lists', () => {
  it('ci.yml keeps the partial main pipeline', () => {
    expect(jobIds(read('ci.yml')).sort()).toEqual(['changes', 'dom', 'gate', 'static', 'unit'])
  })

  it('release-ci.yml keeps the complete pipeline', () => {
    // `plan` decides which of these run (scripts/ci-changes.mjs, releasePlan); `lint` and `checks`
    // were the second and third serial steps of `static` and are their own jobs so a release run
    // waits for the slowest of the three instead of their sum.
    expect(jobIds(read('release-ci.yml')).sort()).toEqual([
      'build',
      'checks',
      'dom',
      'e2e',
      'export',
      'lint',
      'plan',
      'prod-checks',
      'render',
      'route-sweep',
      'static',
      'ui',
      'ui-dev-a11y',
      'ui-dev-share',
      'unit',
    ])
  })

  it('release-ci.yml keeps the tag flow and adds a path-filtered main push', () => {
    // Two triggers, two amounts of work. A version tag is the release path and must stay exactly as
    // it is; a push to main exists to run the export guard (plan job -> --export-only) and must not
    // fire on a docs or workflow-only change.
    const src = read('release-ci.yml')
    const on = src.slice(src.indexOf('\non:\n'), src.indexOf('\npermissions:'))
    expect(on).toContain('workflow_dispatch:')
    expect(on).toMatch(/tags: \['v\*'\]/)
    expect(on).toContain('branches: [main]')
    expect(on).toContain("'apps/web/**'")
    expect(on).toContain("'bun.lock'")
    expect(on).toContain("'scripts/check-prerender-raw-keys.mjs'")
    expect(on).toContain("'.github/workflows/release-ci.yml'")
    expect(on).not.toContain("'docs/**'")
  })

  it.each(['ci.yml', 'release-ci.yml', 'native.yml', 'native-check.yml', 'ui-shots.yml'])(
    '%s has no arithmetic in an expression',
    (f) => {
      const bad = expressions(read(f)).filter((e) => /\s\+\s/.test(e))
      expect(bad).toEqual([])
    },
  )
})
