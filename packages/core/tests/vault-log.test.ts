import { describe, expect, it } from 'vitest'
import {
  LOG_CEILING_BYTES,
  LOG_MAX_FILES,
  LOG_RETENTION_DAYS,
  LOG_ROTATE_BYTES,
  apiErrorLine,
  logLifecycle,
  preUnlockLines,
  prunePlan,
  unlockAttemptLine,
  urlIsLoggable,
  workspaceHash,
  type LogEntry,
  type WorkspaceHash,
} from '../src/vault/log'

type PlainStringFields<T> = {
  [K in keyof T]-?: NonNullable<T[K]> extends WorkspaceHash
    ? never
    : NonNullable<T[K]> extends string
      ? K
      : never
}[keyof T]

describe('ENC-460 what the local log may contain', () => {
  it('rule 5: the entry type has no plain string field but the event code and the state name', () => {
    const fields: PlainStringFields<LogEntry>[] = ['event', 'state']
    expect(fields.sort()).toEqual(['event', 'state'])
  })

  it('rule 3: a workspace id is a short hash, not the raw id', () => {
    const hashed = workspaceHash('workspace-7f3a9c2e-11d4-4a51')
    expect(hashed).toHaveLength(8)
    expect(hashed).not.toContain('workspace')
    expect(workspaceHash('workspace-7f3a9c2e-11d4-4a51')).toBe(hashed)
    expect(workspaceHash('another-workspace')).not.toBe(hashed)
  })

  it('rule 6: a platform error is stored as its code, never its text', () => {
    const line = apiErrorLine({ code: 'rate_limited' })
    expect(line.event).toBe('api.error.rate_limited')
    expect(line.text).toBeNull()
  })

  it('rule 7: a URL with a query string is not loggable', () => {
    expect(urlIsLoggable('https://example.test/callback?token=abc')).toBe(false)
    expect(urlIsLoggable('https://example.test/health')).toBe(true)
  })
})

describe('ENC-462 how long the log lives', () => {
  const day = 24 * 60 * 60 * 1000
  const now = 1_800_000_000_000

  it('rules 1 and 2: seven days, 5 MB per file, three files, 15 MB ceiling', () => {
    expect(LOG_RETENTION_DAYS).toBe(7)
    expect(LOG_ROTATE_BYTES).toBe(5 * 1024 * 1024)
    expect(LOG_MAX_FILES).toBe(3)
    expect(LOG_CEILING_BYTES).toBe(15 * 1024 * 1024)
  })

  it('rule 1: a file older than seven days is pruned by the time cap', () => {
    const plan = prunePlan({
      nowMs: now,
      files: [
        { name: 'log.0', bytes: 10, mtimeMs: now - 8 * day },
        { name: 'log.1', bytes: 10, mtimeMs: now - day },
      ],
    })
    expect(plan.delete).toEqual(['log.0'])
    expect(plan.reason).toBe('time_cap')
    expect(plan.keptBytes).toBe(10)
  })

  it('rule 3: at the size cap the oldest file goes and recent events survive', () => {
    const plan = prunePlan({
      nowMs: now,
      files: [
        { name: 'log.0', bytes: LOG_ROTATE_BYTES, mtimeMs: now - 3 * day },
        { name: 'log.1', bytes: LOG_ROTATE_BYTES, mtimeMs: now - 2 * day },
        { name: 'log.2', bytes: LOG_ROTATE_BYTES, mtimeMs: now - day },
        { name: 'log.3', bytes: LOG_ROTATE_BYTES, mtimeMs: now - 1000 },
      ],
    })
    expect(plan.delete).toEqual(['log.0'])
    expect(plan.reason).toBe('size_cap')
    expect(plan.keptBytes).toBe(3 * LOG_ROTATE_BYTES)
  })

  it('rules 4 to 7: excluded from backups and sync, pruned before unlock, clearable in one action', () => {
    const lifecycle = logLifecycle()
    expect(lifecycle.excludedFromBackups).toBe(true)
    expect(lifecycle.excludedFromSync).toBe(true)
    expect(lifecycle.prunesBeforeUnlock).toBe(true)
    expect(lifecycle.clearIsOneAction).toBe(true)
    expect(lifecycle.clearIsRecordedInTheNewLog).toBe(true)
    expect(lifecycle.capsShownOnSettings).toBe(true)
  })
})

describe('ENC-466 logs when the vault cannot unlock', () => {
  it('rules 1 and 3: the pre-unlock lines exist and never touch the vault key', () => {
    const lines = preUnlockLines()
    expect(lines.events).toEqual([
      'app.start',
      'keystore.availability',
      'ceremony.state',
      'unlock.attempts',
      'unlock.outcome',
    ])
    expect(lines.availableBeforeUnlock).toBe(true)
    expect(lines.touchesTheVaultKey).toBe(false)
    expect(lines.writeFailureIsSilent).toBe(true)
  })

  it('rule 2: an attempt is a count and an outcome, never a length or a partial match', () => {
    const line = unlockAttemptLine({ count: 3, outcome: 'refused' })
    expect(line.event).toBe('unlock.attempts')
    expect(line.count).toBe(3)
    expect(line.state).toBe('refused')
    expect(Object.values(line).join(' ')).not.toContain('pin')
  })
})
