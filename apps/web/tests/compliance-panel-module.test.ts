/**
 * The compliance checklist screen and the module that owns the checklist (CPL-001 to CPL-003).
 *
 * The rules this test holds, because a screen that guesses is worse than no screen:
 *
 * - every item in the closed list is on the screen, in the module's order, and an item with no
 *   reading is `unknown`, never `on`;
 * - a reading's detail survives to the row, so `unknown` always carries its reason and `partial`
 *   its named gap;
 * - there is no score and no percentage anywhere in the payload;
 * - the export says what it is not, and is dated;
 * - every state the module can produce has a label in both locales, so an Arabic page never falls
 *   back to an English state name.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'
import {
  CHECKLIST_ITEMS,
  CHECKLIST_NO_SCORE_NOTE,
  CHECKLIST_STATEMENT,
  ITEM_COPY,
  checklist,
  checklistSnapshot,
  type ControlReading,
  type ItemState,
} from '@learning-hub/core/admin/compliance'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const STATES: ItemState[] = ['on', 'off', 'partial', 'unknown', 'unavailable']

function readings(state: ItemState): ControlReading[] {
  return CHECKLIST_ITEMS.map((item) => ({ item, state }))
}

describe('the checklist is the module, not a second copy', () => {
  it('shows every item in the module order and nothing else', () => {
    const body = checklist(readings('on'))
    expect(body.rows.map((row) => row.item)).toEqual([...CHECKLIST_ITEMS])
    expect(body.rows).toHaveLength(7)
  })

  it('keeps the module statement and says there is no score', () => {
    const body = checklist(readings('on'))
    expect(body.statement).toBe(CHECKLIST_STATEMENT)
    expect(body.noScoreNote).toBe(CHECKLIST_NO_SCORE_NOTE)
    expect(body.score).toBeNull()
    expect(JSON.stringify(body)).not.toMatch(/score"\s*:\s*\d/)
  })

  it('carries the module title, cost and screen for every item', () => {
    const body = checklist(readings('on'))
    for (const row of body.rows) {
      expect(row.title).toBe(ITEM_COPY[row.item].title)
      expect(row.cost).toBe(ITEM_COPY[row.item].cost)
      expect(row.action).toBe(`open ${ITEM_COPY[row.item].screen}`)
    }
  })
})

describe('a state nobody read is unknown, with its reason', () => {
  it('reports unknown for an item with no reading at all', () => {
    const body = checklist([])
    expect(body.rows.every((row) => row.state === 'unknown')).toBe(true)
    expect(body.rows.some((row) => row.state === 'on')).toBe(false)
  })

  it('keeps the reason a read failed on the row', () => {
    const body = checklist([
      { item: 'audit_log', state: 'unknown', detail: 'The audit_log read failed: no such table' },
    ])
    const row = body.rows.find((r) => r.item === 'audit_log')
    expect(row?.state).toBe('unknown')
    expect(row?.detail).toBe('The audit_log read failed: no such table')
  })

  it('keeps the named gap on a partial item', () => {
    const body = checklist([
      { item: 'region_pin', state: 'partial', detail: 'assigned at creation, not chosen' },
    ])
    expect(body.rows.find((r) => r.item === 'region_pin')?.detail).toBe(
      'assigned at creation, not chosen',
    )
  })

  it('names the plan an unavailable item needs', () => {
    const body = checklist([
      { item: 'ip_allow_list', state: 'unavailable', planName: 'pro' },
    ])
    const row = body.rows.find((r) => r.item === 'ip_allow_list')
    expect(row?.state).toBe('unavailable')
    expect(row?.detail).toContain('pro')
  })
})

describe('the export is dated and says what it is not', () => {
  it('writes a dated file that disclaims being an attestation', () => {
    const body = checklist(readings('off'))
    const at = '2026-12-03T04:52:00.000Z'
    const snapshot = checklistSnapshot({
      workspaceName: 'A workspace',
      at,
      rows: body.rows,
      versions: { agreement: '4' },
    })
    expect(snapshot.attestation).toBe(false)
    expect(snapshot.dated).toBe(at)
    expect(snapshot.filename).toBe('compliance-snapshot-2026-12-03.txt')
    expect(snapshot.body).toContain('A workspace')
    expect(snapshot.body).toContain(at)
    expect(snapshot.body).toContain('not an attestation')
    // The version travels with the item it belongs to.
    expect(snapshot.body).toMatch(/Data processing agreement: off \(version 4\)/)
  })
})

describe('every state the module can produce has a label in both locales', () => {
  it('translates the five states, and the screen chrome, in en and ar', () => {
    for (const state of STATES) {
      const key = `compliance.state.${state}`
      expect(en(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(key)
      expect(en(key)).not.toBe(ar(key))
    }
    for (const key of [
      'compliance.title',
      'compliance.subtitle',
      'compliance.statement.title',
      'compliance.cost.label',
      'compliance.open',
      'compliance.export.action',
      'compliance.export.hint',
      'compliance.readAt',
      'compliance.error.title',
      'compliance.error.body',
    ]) {
      expect(en(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(key)
    }
  })
})
