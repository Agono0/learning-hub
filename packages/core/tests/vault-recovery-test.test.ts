import { describe, expect, it } from 'vitest'
import { createKeyRing, type KeyRing } from '../src/private-vault/key-ring'
import {
  DRY_RUN_PLAN,
  REMINDER_INTERVAL_DAYS,
  REHEARSAL_MINUTES,
  canReplaceRecoveryKey,
  checkRecoveryKeyText,
  compareRecoveryKeyText,
  dryRunPlan,
  failureGuide,
  isRehearsalExpired,
  lastPassRecord,
  parseLastPassDay,
  rehearsalReminder,
  runRecoveryDryRun,
} from '../src/private-vault/recovery-test'
import { formatRecoveryKey, generateRecoveryKey } from '../src/private-vault/recovery-key'

const PASS = 'a-long-enough-passphrase'
const FAST = { iterations: 10_000 }

async function vault(): Promise<{ ring: KeyRing; recoveryDisplay: string }> {
  const { ring, recoveryDisplay } = await createKeyRing(PASS, 'v1', FAST)
  return { ring, recoveryDisplay }
}

/** Flip the last character of the check suffix, keeping it inside the alphabet. */
function breakCheck(display: string): string {
  const flat = display.replace(/-/g, '')
  const last = flat.slice(-1)
  const next = last === '0' ? '1' : '0'
  return flat.slice(0, -1) + next
}

describe('recovery rehearsal plan (ENC-1168)', () => {
  it('never writes a wrap and names the network step', () => {
    const plan = dryRunPlan()
    expect(plan.length).toBe(DRY_RUN_PLAN.length)
    for (const step of plan) expect(step.touches).not.toBe('write_wrap')
    expect(plan.filter((s) => s.touches === 'network').map((s) => s.id)).toEqual([
      'read_sync_state',
    ])
    expect(plan.filter((s) => s.touches === 'settings').map((s) => s.id)).toEqual(['record_pass'])
  })

  it('matches the steps the runner actually executes', async () => {
    const { ring, recoveryDisplay } = await vault()
    const result = await runRecoveryDryRun(ring, recoveryDisplay)
    expect(result.ok).toBe(true)
    const planIds = DRY_RUN_PLAN.map((s) => s.id).filter((id) => id !== 'record_pass')
    expect(result.executed).toEqual(planIds)
  })
})

describe('checking a stored key (ENC-1166)', () => {
  it('accepts a well formed key', () => {
    const { display } = generateRecoveryKey()
    expect(checkRecoveryKeyText(display)).toEqual({ ok: true, reason: 'ok', badPositions: [] })
  })

  it('reports a character outside the alphabet by position and not by value', () => {
    const { raw } = generateRecoveryKey()
    const flat = formatRecoveryKey(raw).replace(/-/g, '')
    const broken = `${flat.slice(0, 3)}U${flat.slice(4)}`
    const res = checkRecoveryKeyText(broken)
    expect(res.ok).toBe(false)
    expect(res.reason).toBe('character')
    expect(res.badPositions).toEqual([4])
    expect(JSON.stringify(res)).not.toContain('U')
  })

  it('reports a wrong length without echoing what was typed', () => {
    const res = checkRecoveryKeyText('ABCD-EFGH')
    expect(res.reason).toBe('length')
    expect(JSON.stringify(res)).not.toMatch(/[A-H]{2}/)
  })

  it('reports a failed check suffix as check with no positions', () => {
    const { display } = generateRecoveryKey()
    const res = checkRecoveryKeyText(breakCheck(display))
    expect(res.ok).toBe(false)
    expect(res.reason).toBe('check')
    expect(res.badPositions).toEqual([])
  })

  it('compares two key texts by position', () => {
    const display = formatRecoveryKey(generateRecoveryKey().raw)
    expect(compareRecoveryKeyText(display, display)).toEqual({
      ok: true,
      reason: 'ok',
      badPositions: [],
    })
    const other = formatRecoveryKey(generateRecoveryKey().raw)
    const diff = compareRecoveryKeyText(display, other)
    expect(diff.ok).toBe(false)
    expect(diff.badPositions.length).toBeGreaterThan(0)
    // The property is that the diff reports positions and echoes neither key, not that it avoids
    // some particular character: this asserted the single character `other[0]`, which is a digit
    // whenever the other key happens to start with one, and a position index in the JSON then
    // failed it. Assert the whole key text is absent, and that the shape carries only positions.
    expect(JSON.stringify(diff)).not.toContain(other)
    expect(JSON.stringify(diff)).not.toContain(display)
    expect(Object.keys(diff).sort()).toEqual(['badPositions', 'ok', 'reason'])
  })
})

describe('the dry run (ENC-1164)', () => {
  it('passes with the real key and leaves the live ring byte for byte unchanged', async () => {
    const { ring, recoveryDisplay } = await vault()
    const before = JSON.stringify(ring)
    const result = await runRecoveryDryRun(ring, recoveryDisplay)
    expect(result.ok).toBe(true)
    expect(result.failedStep).toBeNull()
    expect(JSON.stringify(ring)).toBe(before)
  })

  it('names the check step when the key does not check out', async () => {
    const { ring, recoveryDisplay } = await vault()
    const result = await runRecoveryDryRun(ring, breakCheck(recoveryDisplay))
    expect(result.ok).toBe(false)
    expect(result.failedStep).toBe('check_key')
    expect(result.reason).toBe('check')
    expect(JSON.stringify(ring)).toContain(ring.recovery.wrapped)
  })

  it('names the unwrap step for a well formed key from another vault', async () => {
    const { ring } = await vault()
    const other = await vault()
    const result = await runRecoveryDryRun(ring, other.recoveryDisplay)
    expect(result.ok).toBe(false)
    expect(result.failedStep).toBe('unwrap_copy')
    expect(result.reason).toBe('wrong_secret')
  })

  it('returns no key material in its result', async () => {
    const { ring, recoveryDisplay } = await vault()
    const result = await runRecoveryDryRun(ring, recoveryDisplay)
    const flat = recoveryDisplay.replace(/-/g, '')
    expect(JSON.stringify(result)).not.toContain(flat.slice(0, 8))
    expect(JSON.stringify(result)).not.toContain(ring.recovery.wrapped.slice(0, 8))
  })
})

describe('the reminder to test (ENC-1165)', () => {
  const now = new Date('2026-12-01T09:00:00.000Z')

  it('is due when a pass was never recorded', () => {
    expect(rehearsalReminder({ lastPassDay: null }, now)).toEqual({ due: true, reason: 'never' })
  })

  it('is due a year after the last pass and not a day before', () => {
    const yearAgo = new Date(now.getTime() - REMINDER_INTERVAL_DAYS * 86_400_000)
    const dayShort = new Date(now.getTime() - (REMINDER_INTERVAL_DAYS - 1) * 86_400_000)
    expect(rehearsalReminder({ lastPassDay: yearAgo.toISOString().slice(0, 10) }, now)).toEqual({
      due: true,
      reason: 'year_due',
    })
    expect(rehearsalReminder({ lastPassDay: dayShort.toISOString().slice(0, 10) }, now)).toEqual({
      due: false,
      reason: 'not_due',
    })
  })

  it('is due after a device change since the last pass', () => {
    expect(
      rehearsalReminder({ lastPassDay: '2026-11-01', lastDeviceChangeDay: '2026-11-20' }, now),
    ).toEqual({ due: true, reason: 'device_changed' })
  })

  it('honours a 30 day snooze and the off switch', () => {
    expect(rehearsalReminder({ lastPassDay: null, snoozedUntilDay: '2026-12-20' }, now)).toEqual({
      due: false,
      reason: 'snoozed',
    })
    expect(rehearsalReminder({ lastPassDay: null, disabled: true }, now)).toEqual({
      due: false,
      reason: 'disabled',
    })
  })
})

describe('a rehearsal with a helper (ENC-1167)', () => {
  it('ends after its own number of minutes', () => {
    const start = Date.UTC(2026, 11, 1, 9, 0, 0)
    expect(isRehearsalExpired(start, start + REHEARSAL_MINUTES * 60_000 - 1)).toBe(false)
    expect(isRehearsalExpired(start, start + REHEARSAL_MINUTES * 60_000)).toBe(true)
  })
})

describe('after a failed rehearsal (ENC-1169)', () => {
  it('lists the steps in order and replaces only after a check passes', () => {
    expect(failureGuide()).toEqual([
      'make_new_key',
      'check_new_key',
      'replace_old_key',
      'confirm_on_second_device',
    ])
    expect(canReplaceRecoveryKey(checkRecoveryKeyText('ABCD-EFGH'))).toBe(false)
    expect(canReplaceRecoveryKey(checkRecoveryKeyText(generateRecoveryKey().display))).toBe(true)
  })
})

describe('the last pass record (ENC-1170)', () => {
  it('rounds to the day and holds nothing else', () => {
    expect(lastPassRecord(new Date('2026-12-01T23:59:59.000Z'))).toEqual({ day: '2026-12-01' })
  })

  it('refuses anything that is not a plain day', () => {
    expect(parseLastPassDay('2026-12-01')).toBe('2026-12-01')
    expect(parseLastPassDay(generateRecoveryKey().display)).toBeNull()
    expect(parseLastPassDay({ day: '2026-12-01' })).toBeNull()
    expect(parseLastPassDay('not-a-day')).toBeNull()
  })
})
