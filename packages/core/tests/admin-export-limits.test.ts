import { describe, expect, it } from 'vitest'
import {
  AUDIT_MAX_ROWS,
  auditCsv,
  resolveAuditRange,
  type AuditRow,
} from '../src/admin-export/audit'
import { AUDIT_MAX_SPAN_DAYS, AdminExportError } from '../src/admin-export/rules'
import {
  MIN_EXPORT_PASSWORD_LENGTH,
  generateExportPassword,
  unwrapExport,
  wrapExport,
} from '../src/admin-export/wrap'

/**
 * Three admin-export limits, each read from its constant rather than typed out, because each
 * one was previously only exercised with a hardcoded number in another test: a span of 366
 * days, a 6-character password, a row count of AUDIT_MAX_ROWS + 1 with no test at the cap.
 * A hardcoded number looks covered while the constant drifts away from it.
 */

const DAY_MS = 86_400_000
const dayIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

describe('the export password floor (XEN-001)', () => {
  const atFloor = `Zq7-wm9x-kp${'k'.repeat(64)}`.slice(0, MIN_EXPORT_PASSWORD_LENGTH)
  const underFloor = atFloor.slice(0, MIN_EXPORT_PASSWORD_LENGTH - 1)

  it('refuses one character under the floor and names the floor in the message', async () => {
    const err = await wrapExport('note body', underFloor).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(AdminExportError)
    expect((err as AdminExportError).code).toBe('password_too_short')
    expect((err as AdminExportError).message).toContain(String(MIN_EXPORT_PASSWORD_LENGTH))
  })

  it('accepts a password of exactly the floor length and round-trips it', async () => {
    expect(atFloor).toHaveLength(MIN_EXPORT_PASSWORD_LENGTH)
    const { envelope, facts } = await wrapExport('note body', atFloor)
    expect(facts.enabled).toBe(true)
    expect(facts.kdf).toBeTruthy()
    expect(typeof facts.iterations).toBe('number')
    expect(typeof facts.salt).toBe('string')
    await expect(unwrapExport(envelope, atFloor)).resolves.toBe('note body')
  })

  it('keeps the password out of the envelope and the row facts (XEN-001 rule 9)', async () => {
    const { envelope, facts } = await wrapExport('note body', atFloor)
    expect(JSON.stringify(envelope)).not.toContain(atFloor)
    expect(JSON.stringify(facts)).not.toContain(atFloor)
  })

  it('separates "no password" from "too short"', async () => {
    await expect(wrapExport('note body', '')).rejects.toMatchObject({ code: 'password_required' })
    await expect(wrapExport('note body', 'a')).rejects.toMatchObject({ code: 'password_too_short' })
  })

  it('generates passwords at or above the floor, in four groups of five, with no look-alikes', () => {
    for (let i = 0; i < 20; i += 1) {
      const generated = generateExportPassword()
      expect(generated.length).toBeGreaterThanOrEqual(MIN_EXPORT_PASSWORD_LENGTH)
      expect(generated).toMatch(/^[A-Za-z2-9]{5}(?:-[A-Za-z2-9]{5}){3}$/)
      // The look-alikes a person misreads off a screen and mistypes on a phone.
      expect(generated).not.toMatch(/[0O1lI]/)
    }
  })
})

describe('the audit range span (AEX-001 rule 1)', () => {
  const from = Date.UTC(2026, 0, 1)

  it('allows exactly the stated span, counted inclusively', () => {
    const range = resolveAuditRange({
      from: dayIso(from),
      to: dayIso(from + (AUDIT_MAX_SPAN_DAYS - 1) * DAY_MS),
    })
    expect(range.days).toBe(AUDIT_MAX_SPAN_DAYS)
  })

  it('refuses one day over the span and names the constant in the message', () => {
    let caught: unknown
    try {
      resolveAuditRange({ from: dayIso(from), to: dayIso(from + AUDIT_MAX_SPAN_DAYS * DAY_MS) })
    } catch (e) {
      caught = e
    }
    expect(caught).toBeInstanceOf(AdminExportError)
    expect((caught as AdminExportError).code).toBe('range_too_long')
    expect((caught as AdminExportError).message).toContain(`at most ${AUDIT_MAX_SPAN_DAYS} days`)
  })

  it('counts the span in local days, so a Cairo offset does not shift the boundary', () => {
    const range = resolveAuditRange({
      from: dayIso(from),
      to: dayIso(from + (AUDIT_MAX_SPAN_DAYS - 1) * DAY_MS),
      utcOffsetMinutes: 120,
    })
    expect(range.days).toBe(AUDIT_MAX_SPAN_DAYS)
    expect(() =>
      resolveAuditRange({
        from: dayIso(from),
        to: dayIso(from + AUDIT_MAX_SPAN_DAYS * DAY_MS),
        utcOffsetMinutes: 120,
      }),
    ).toThrow(AdminExportError)
  })
})

describe('the audit row cap (AEX-001 rule 2)', () => {
  const rows = (count: number): AuditRow[] =>
    Array.from({ length: count }, (_, i) => ({
      at: new Date(Date.UTC(2026, 0, 1) + i * 1000).toISOString(),
      actor: 'member-1',
      action: 'member.role.changed',
      target: 'member-2',
    }))
  const range = { from: '2026-01-01', to: '2026-01-01' }

  it('carries exactly the cap', () => {
    const file = auditCsv({
      workspaceId: 'w1',
      range,
      runAt: '2026-01-02T00:00:00Z',
      rows: rows(AUDIT_MAX_ROWS),
    })
    expect(file.rowCount).toBe(AUDIT_MAX_ROWS)
  })

  it('refuses one row over the cap rather than shipping a middle-less file', () => {
    let caught: unknown
    try {
      auditCsv({
        workspaceId: 'w1',
        range,
        runAt: '2026-01-02T00:00:00Z',
        rows: rows(AUDIT_MAX_ROWS + 1),
      })
    } catch (e) {
      caught = e
    }
    expect(caught).toBeInstanceOf(AdminExportError)
    expect((caught as AdminExportError).code).toBe('range_incomplete')
    expect((caught as AdminExportError).message).toContain(String(AUDIT_MAX_ROWS))
  })
})
