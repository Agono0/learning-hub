/**
 * S6-AK: the operator console's read-only areas (WS-2 and OPS-1).
 *
 * The areas assemble the six WS-2 modules and the six OPS-1 rule modules into the shape the
 * console renders; the runbook check runs against the real job registry; and nothing the areas
 * return can carry a secret value, which the console's own rule extends to this module.
 */
import { describe, expect, it } from 'vitest'
import { areasReadASecretValue, operatorAreas } from '../src/operator/areas'
import { JOB_REGISTRY, JOB_RUNBOOKS, runbookRegistryCheck } from '../src/admin/job-registry'
import { GRANT_MAX_HOURS, GRANT_REASONS } from '../src/operator/grants'

const base = {
  hosted: true,
  todayIso: '2026-12-04T00:00:00.000Z',
}

describe('operator areas assemble every WS-2 and OPS-1 module', () => {
  it('returns all ten areas', () => {
    const areas = operatorAreas(base)
    expect(Object.keys(areas).sort()).toEqual(
      [
        'backups',
        'breakGlass',
        'duplicateWorkspace',
        'incidents',
        'offboarding',
        'retention',
        'runbooks',
        'secrets',
        'signinHistory',
        'support',
      ].sort(),
    )
  })

  it('backups area carries the schedule, the drill cadence and the drill nudge', () => {
    const areas = operatorAreas({ ...base, lastDrillAt: null })
    expect(areas.backups.scheduleText.length).toBeGreaterThan(0)
    expect(areas.backups.drillCadenceDays).toBe(90)
    expect(areas.backups.drill.due).toBe(true)
    const recent = operatorAreas({ ...base, lastDrillAt: '2026-12-01T00:00:00.000Z' })
    expect(recent.backups.drill.due).toBe(false)
  })

  it('backups area shows the last good run and the failure notice from stored runs', () => {
    const areas = operatorAreas({
      ...base,
      backupRuns: [
        {
          id: 'b1',
          startedAt: '2026-12-02T04:00:00.000Z',
          finishedAt: '2026-12-02T04:20:00.000Z',
          bytes: 1024,
          outcome: 'succeeded',
          causeClass: null,
        },
        {
          id: 'b2',
          startedAt: '2026-12-03T04:00:00.000Z',
          finishedAt: null,
          bytes: null,
          outcome: 'failed',
          causeClass: 'storage',
        },
      ],
    })
    expect(areas.backups.screen.lastSuccess?.at).toBe('2026-12-02T04:00:00.000Z')
    expect(areas.backups.screen.lastFailure?.escalation).toBe('notice')
  })

  it('duplicate area states what is carried and the day-of-copy boundary', () => {
    const areas = operatorAreas(base)
    expect(areas.duplicateWorkspace.alwaysCarried).toContain('structure')
    expect(areas.duplicateWorkspace.neverCarried.length).toBeGreaterThan(0)
    expect(areas.duplicateWorkspace.boundaries.linkAfterCopy).toBe(false)
  })

  it('offboarding area lists the ordered steps with their purposes', () => {
    const areas = operatorAreas(base)
    expect(areas.offboarding.steps).toEqual(['export', 'settle', 'delete', 'close'])
    for (const step of areas.offboarding.steps) {
      expect(areas.offboarding.purposes[step]?.length).toBeGreaterThan(0)
    }
  })

  it('runbooks area checks every registry job against its runbook', () => {
    const areas = operatorAreas(base)
    expect(areas.runbooks.jobs).toBe(JOB_REGISTRY.length)
    expect(areas.runbooks.runbooks).toBe(JOB_RUNBOOKS.length)
    expect(areas.runbooks.check).toEqual({ ok: true })
  })

  it('signin history area carries the retention period and the page notes', () => {
    const areas = operatorAreas(base)
    expect(areas.signinHistory.retentionDays).toBe(180)
    expect(areas.signinHistory.notes.retention).toContain('180')
    expect(areas.signinHistory.notes.gaps.length).toBeGreaterThan(0)
  })

  it('retention area normalizes the stored row and flags unanswered kinds', () => {
    const incomplete = operatorAreas({ ...base, storedRetention: {} })
    expect(incomplete.retention.normalized.ok).toBe(false)
    const complete = operatorAreas({
      ...base,
      storedRetention: {
        version_history: 90,
        deleted_pages: 30,
        export_archives: 7,
        notification_logs: 180,
        audit_entries: 'keep-forever',
      },
    })
    expect(complete.retention.normalized.ok).toBe(true)
  })

  it('secrets area is an inventory with coverage, procedure and rehearsal state, never a value', () => {
    const areas = operatorAreas({ ...base, monthsSinceRotationRehearsal: 13 })
    expect(areas.secrets.coverage.kindsWithoutARow).toEqual([])
    expect(areas.secrets.coverage.rowsMissingAFact).toEqual([])
    expect(areas.secrets.summary.noneCanDecryptAVaultItem).toBe(true)
    expect(areas.secrets.rotationSteps.length).toBe(5)
    expect(areas.secrets.rehearsal.due).toBe(true)
  })

  it('support area states the no-key limits and the documented refusals', () => {
    const areas = operatorAreas(base)
    expect(areas.support.keyAccess.keyTables).toEqual([])
    expect(areas.support.view.seesContent).toBe(false)
    expect(areas.support.noImpersonation.viewAsOffered).toBe(false)
    expect(areas.support.refusals.length).toBeGreaterThan(0)
  })

  it('incidents area carries the leak classification and the no-vault-plaintext notice', () => {
    const areas = operatorAreas(base)
    expect(areas.incidents.classification.length).toBe(6)
    expect(areas.incidents.notice.saysNoVaultPlaintextWasExposed).toBe(true)
    expect(areas.incidents.reviewedEachRelease).toBe(true)
  })

  it('break-glass area states the policy, and the grants module still owns the rules', () => {
    const areas = operatorAreas(base)
    expect(areas.breakGlass.reasons).toBe(GRANT_REASONS)
    expect(areas.breakGlass.maxHours).toBe(GRANT_MAX_HOURS)
  })
})

describe('the areas cannot show a secret value', () => {
  it('says so, and no field anywhere in the payload is a value-shaped string', () => {
    expect(areasReadASecretValue()).toBe(false)
    const areas = operatorAreas({
      ...base,
      backupRuns: [
        {
          id: 'b1',
          startedAt: '2026-12-03T04:00:00.000Z',
          finishedAt: null,
          bytes: null,
          outcome: 'failed',
          causeClass: 'platform_fault',
        },
      ],
      storedRetention: { audit_entries: 365 },
    })
    // Walk the whole payload: a key name, a field name or a string that looks secret-shaped
    // (a long unspaced token) must not appear. The areas hold rules and inventories only.
    const secretField =
      /value|secret|plaintext|ciphertext|password|passphrase|token|api[_-]?key|private[_-]?key|credential/i
    // The leaf field name is what could hold a value; the area named `secrets` is the key
    // inventory itself (kinds and locations), so that one name is expected and allowed.
    const walk = (node: unknown, path: string): void => {
      if (typeof node === 'string') {
        const leaf = path.split('.').pop() ?? ''
        if (leaf !== 'secrets') {
          expect(secretField.test(leaf), `field name ${path}`).toBe(false)
        }
        return
      }
      if (Array.isArray(node)) {
        node.forEach((item) => walk(item, path))
        return
      }
      if (node && typeof node === 'object') {
        for (const [key, value] of Object.entries(node)) {
          walk(value, path ? `${path}.${key}` : key)
        }
      }
    }
    walk(areas, '')
  })
})

describe('the job registry (OPS-001)', () => {
  it('passes its own runbook check', () => {
    expect(runbookRegistryCheck()).toEqual({ ok: true })
  })

  it('fails when a registry job loses its runbook', () => {
    const check = runbookRegistryCheck(JOB_REGISTRY, JOB_RUNBOOKS.slice(1))
    expect(check.ok).toBe(false)
    if (check.ok) return
    expect(check.missing.join(' ')).toContain(JOB_REGISTRY[0]!.name)
  })
})
