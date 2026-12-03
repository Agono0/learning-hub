/** Spec 26 LSYN-011 and LSYN-012 rule 3: the sync payload carries nothing device-local. */
import { describe, expect, it } from 'vitest'
import {
  FORBIDDEN_PAYLOAD_COLUMNS,
  FORBIDDEN_PAYLOAD_TABLES,
  SESSION_BYTE_BUDGET,
  checkSyncPayload,
  sanitizePayload,
  sessionBudget,
} from '../src/local-sync/payload'

const clean = {
  tables: {
    quotes: [{ id: 1, text: 'hello' }],
    decks: [{ id: 1, name: 'Deck' }],
    trusted_peers: [],
  },
}

describe('the payload guard (LSYN-011 rules 1, 2 and 4)', () => {
  it('passes a clean payload, including an emptied device-local table', () => {
    expect(checkSyncPayload(clean)).toEqual({ ok: true })
  })

  it('refuses a payload carrying a device-local table', () => {
    const verdict = checkSyncPayload({
      tables: { trusted_peers: [{ peer_id: 'p1' }], quotes: [] },
    })
    expect(verdict.ok).toBe(false)
    if (verdict.ok) return
    expect(verdict.violations.tables).toEqual(['trusted_peers'])
    expect(verdict.message).toBe('local-sync: payload refused (tables: trusted_peers)')
  })

  it('refuses AI endpoint columns', () => {
    const verdict = checkSyncPayload({
      tables: { user_settings: [{ id: 1, ai_api_key: 'sk-live', ai_provider: 'openai' }] },
    })
    expect(verdict.ok).toBe(false)
    if (verdict.ok) return
    expect(verdict.violations.columns).toEqual(['ai_api_key', 'ai_provider'])
    expect(verdict.message).not.toContain('sk-live')
  })

  it('refuses key-shaped fields by name', () => {
    const verdict = checkSyncPayload({
      tables: { notes: [{ id: 1, session_key: 'abc', pairing_token: 'def' }] },
    })
    expect(verdict.ok).toBe(false)
    if (verdict.ok) return
    expect(verdict.violations.fields).toEqual(['pairing_token', 'session_key'])
  })

  it('lists the tables and columns the spec names', () => {
    for (const table of [
      'sync_configs',
      'online_identity',
      'push_subscriptions',
      'trusted_peers',
    ]) {
      expect(FORBIDDEN_PAYLOAD_TABLES.has(table), table).toBe(true)
    }
    for (const column of ['ai_api_key', 'ai_headers', 'ai_base_url']) {
      expect(FORBIDDEN_PAYLOAD_COLUMNS.has(column), column).toBe(true)
    }
  })
})

describe('sanitizing a wider snapshot', () => {
  it('empties device-local tables and strips AI columns, reporting what went', () => {
    const { payload, removed } = sanitizePayload({
      tables: {
        trusted_peers: [{ peer_id: 'p1' }],
        user_settings: [{ id: 1, ai_api_key: 'sk-live', theme: 'dark' }],
        quotes: [{ id: 1, text: 'hi' }],
      },
    })
    expect(removed.tables).toEqual(['trusted_peers'])
    expect(removed.columns).toEqual(['ai_api_key'])
    expect((payload.tables as Record<string, unknown[]>).trusted_peers).toEqual([])
    expect((payload.tables as Record<string, Record<string, unknown>[]>).user_settings).toEqual([
      { id: 1, theme: 'dark' },
    ])
    expect(checkSyncPayload(payload)).toEqual({ ok: true })
  })
})

describe('the session byte budget (LSYN-012 rule 3)', () => {
  it('states the 2 GB proposal', () => {
    expect(SESSION_BYTE_BUDGET).toBe(2 * 1024 * 1024 * 1024)
  })

  it('pauses at the cap and reports what is left before it', () => {
    expect(sessionBudget({ bytesIn: 100, bytesOut: 200 })).toEqual({
      paused: false,
      remainingBytes: SESSION_BYTE_BUDGET - 300,
      reason: 'within_budget',
    })
    expect(sessionBudget({ bytesIn: SESSION_BYTE_BUDGET, bytesOut: 0 })).toEqual({
      paused: true,
      remainingBytes: 0,
      reason: 'budget_reached',
    })
  })

  it('counts both directions against one budget', () => {
    expect(sessionBudget({ bytesIn: 60, bytesOut: 50, budgetBytes: 100 }).paused).toBe(true)
  })
})
