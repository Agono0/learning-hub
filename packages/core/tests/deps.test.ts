/**
 * Dependency audit, updates, reproducibility, runtime rules and registry policy
 * (spec 22/11 REL-1302 … REL-1308).
 */
import { describe, expect, it } from 'vitest'
import {
  type AuditFinding,
  cacheKeyFor,
  compareBuilds,
  deployMayInstall,
  describeInstall,
  evaluateAudit,
  evaluateScans,
  isMajorUpdate,
  mayMerge,
  mayRetryFetch,
  newInstallScripts,
  reviewUpdate,
  staleDependencies,
} from '../src/deps'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 1)
const high: AuditFinding = {
  pkg: 'a',
  version: '1.0.0',
  advisory: 'GHSA-1',
  severity: 'high',
  fixedIn: '1.0.1',
}

describe('audit (REL-1302)', () => {
  it('records an unreachable source as not run, never clean', () => {
    const v = evaluateAudit({ reachedSource: false, findings: [], uncovered: ['x'] }, [], NOW)
    expect(v.state).toBe('not-run')
    expect(v.unchecked).toEqual(['x'])
  })

  it('blocks a finding at or above the threshold and keeps lower ones as findings', () => {
    expect(
      evaluateAudit({ reachedSource: true, findings: [high], uncovered: [] }, [], NOW).state,
    ).toBe('blocked')
    const low = { ...high, severity: 'low' as const }
    expect(
      evaluateAudit({ reachedSource: true, findings: [low], uncovered: [] }, [], NOW).state,
    ).toBe('findings')
    expect(evaluateAudit({ reachedSource: true, findings: [], uncovered: [] }, [], NOW).state).toBe(
      'clean',
    )
  })

  it('accepts only a finding with no fix, a reason and a future review date', () => {
    const noFix = { ...high, fixedIn: undefined }
    const accepted = [{ advisory: 'GHSA-1', reason: 'not reachable', reviewBy: NOW + DAY }]
    expect(
      evaluateAudit({ reachedSource: true, findings: [noFix], uncovered: [] }, accepted, NOW).state,
    ).toBe('clean')
    expect(
      evaluateAudit({ reachedSource: true, findings: [high], uncovered: [] }, accepted, NOW).state,
    ).toBe('blocked')
    const expired = [{ ...accepted[0], reviewBy: NOW - 1 }]
    const v = evaluateAudit({ reachedSource: true, findings: [noFix], uncovered: [] }, expired, NOW)
    expect(v.state).toBe('blocked')
    expect(v.problems.join(' ')).toMatch(/review date/)
  })

  it('caps the accepted list', () => {
    const many = Array.from({ length: 11 }, (_, i) => ({
      advisory: `a${i}`,
      reason: 'r',
      reviewBy: NOW + DAY,
    }))
    expect(
      evaluateAudit({ reachedSource: true, findings: [], uncovered: [] }, many, NOW).problems
        .length,
    ).toBe(1)
  })
})

describe('updates (REL-1304)', () => {
  it('lists dependencies older than 12 months, oldest first', () => {
    const list = staleDependencies(
      [
        { name: 'old', version: '1', lastReleaseAt: NOW - 800 * DAY },
        { name: 'older', version: '1', lastReleaseAt: NOW - 900 * DAY },
        { name: 'fresh', version: '1', lastReleaseAt: NOW - 10 * DAY },
      ],
      NOW,
    )
    expect(list.map((d) => d.name)).toEqual(['older', 'old'])
  })

  it('wants one update per change and an advisory on a security update', () => {
    const a = { name: 'a', from: '1.0.0', to: '1.1.0', reason: 'fix' }
    const b = { name: 'b', from: '1.0.0', to: '1.1.0', reason: 'fix' }
    expect(reviewUpdate([a, b]).length).toBe(1)
    expect(reviewUpdate([a, b], true)).toEqual([])
    expect(reviewUpdate([{ ...a, securityUpdate: true }]).length).toBe(1)
  })

  it('merges a major update only after the full gate', () => {
    const major = { name: 'a', from: '1.9.0', to: '2.0.0', reason: 'r' }
    expect(isMajorUpdate('1.9.0', '2.0.0')).toBe(true)
    expect(mayMerge(major, false, true)).toBe(false)
    expect(mayMerge(major, true, true)).toBe(true)
    expect(mayMerge(major, true, false)).toBe(false)
  })
})

describe('reproducible builds (REL-1306)', () => {
  const a = [
    { name: 'web-bundle', hash: '1' },
    { name: 'worker-bundle', hash: '2' },
  ]

  it('names the artefacts that differ and what was not compared', () => {
    const r = compareBuilds(a, [a[0], { name: 'worker-bundle', hash: 'x' }], [])
    expect(r.state).toBe('not-reproducible')
    expect(r.differing).toEqual(['worker-bundle'])
    expect(r.notCompared).toEqual(['android', 'windows', 'macos'])
  })

  it('excludes a named step with a reason and caps the list', () => {
    const r = compareBuilds(
      a,
      [a[0], { name: 'worker-bundle', hash: 'x' }],
      [{ name: 'worker-bundle', reason: 'timestamp' }],
    )
    expect(r.state).toBe('reproducible')
    expect(r.notCompared).toContain('worker-bundle')
    const many = Array.from({ length: 6 }, (_, i) => ({ name: `n${i}`, reason: 'r' }))
    expect(compareBuilds(a, a, many).problems.length).toBe(1)
    expect(compareBuilds(a, a, [{ name: 'x', reason: '' }]).problems.length).toBe(1)
  })

  it('records an expected change when the toolchain moved', () => {
    expect(compareBuilds(a, a, [], true).expectedChange).toBe(true)
  })
})

describe('runtime rules (REL-1307)', () => {
  it('refuses a package that breaks a rule and lists install scripts without refusing', () => {
    const v = evaluateScans([
      { name: 'spy', scanned: true, flags: ['tracking-or-analytics'] },
      { name: 'build', scanned: true, flags: ['install-script'] },
      { name: 'addon', scanned: true, flags: ['native-addon'] },
      {
        name: 'addon-ok',
        scanned: true,
        flags: ['native-addon'],
        nativeAddonReason: 'image codec',
      },
      { name: 'mystery', scanned: false, flags: [] },
    ])
    expect(v.refused.map((r) => r.name)).toEqual(['spy', 'addon'])
    expect(v.installScripts).toEqual(['build'])
    expect(v.unscanned).toEqual(['mystery'])
  })

  it('shows a new post install step', () => {
    expect(newInstallScripts(['a'], ['a', 'b'])).toEqual(['b'])
  })
})

describe('registry policy (REL-1308)', () => {
  it('retries a fetch at most twice', () => {
    expect(mayRetryFetch(1)).toBe(true)
    expect(mayRetryFetch(2)).toBe(false)
  })

  it('keys the cache on the lockfile hash', () => {
    expect(cacheKeyFor('abc', '22', 'linux')).not.toBe(cacheKeyFor('abd', '22', 'linux'))
  })

  it('states a failed install with the package and flags another registry', () => {
    const failed = describeInstall(
      { ok: false, pkg: 'left-pad', reason: 'ETIMEDOUT', servedFromCache: false, registry: 'r' },
      'r',
    )
    expect(failed.state).toContain('left-pad')
    expect(describeInstall({ ok: true, servedFromCache: true, registry: 'r' }, 'r').state).toBe(
      'ok (cache served)',
    )
    expect(
      describeInstall({ ok: true, servedFromCache: false, registry: 'other' }, 'r').problems.length,
    ).toBe(1)
    expect(deployMayInstall()).toBe(false)
  })
})
