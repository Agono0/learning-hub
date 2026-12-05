import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_ITEMS,
  CHECKLIST_STATEMENT,
  ITEM_COPY,
  checklist,
  checklistSnapshot,
  type ControlReading,
} from '../src/admin/compliance'

const readings: ControlReading[] = [
  { item: 'agreement', state: 'on' },
  { item: 'region_pin', state: 'unknown', detail: 'the region setting could not be read' },
  { item: 'retention', state: 'off' },
  { item: 'two_factor', state: 'off' },
  { item: 'ip_allow_list', state: 'partial', detail: 'two entries have outstanding exceptions' },
  { item: 'audit_log', state: 'on' },
  { item: 'export_path', state: 'unavailable', planName: 'Business' },
]

describe('the owner compliance checklist (CPL-001 to CPL-003)', () => {
  it('reads every stated item from the controls and keeps no score', () => {
    const screen = checklist(readings)
    expect(screen.rows).toHaveLength(CHECKLIST_ITEMS.length)
    expect(screen.score).toBeNull()
    expect(screen.statement).toBe(CHECKLIST_STATEMENT)
    expect(screen.statement).toContain('not a legal determination')
    expect(screen.noScoreNote).toContain('no score')
  })

  it('shows an off item with its cost and the screen that owns it', () => {
    const row = checklist(readings).rows.find((r) => r.item === 'two_factor')
    expect(row?.state).toBe('off')
    expect(row?.cost).toContain('stolen password')
    expect(row?.action).toBe(`open ${ITEM_COPY.two_factor.screen}`)
  })

  it('names the gap on a partial item and the reason on an unknown one', () => {
    const rows = checklist(readings).rows
    expect(rows.find((r) => r.item === 'ip_allow_list')?.detail).toContain('outstanding exceptions')
    expect(rows.find((r) => r.item === 'region_pin')?.state).toBe('unknown')
    expect(rows.find((r) => r.item === 'region_pin')?.detail).toContain('could not be read')
  })

  it('treats a plan boundary as unavailable with the plan named, not a failure', () => {
    const row = checklist(readings).rows.find((r) => r.item === 'export_path')
    expect(row?.state).toBe('unavailable')
    expect(row?.detail).toContain('Business')
  })

  it('marks an item with no reading as unknown rather than green', () => {
    const row = checklist([{ item: 'agreement', state: 'on' }]).rows.find(
      (r) => r.item === 'retention',
    )
    expect(row?.state).toBe('unknown')
  })

  it('exports a dated snapshot that says it is not an attestation', () => {
    const screen = checklist(readings)
    const snapshot = checklistSnapshot({
      workspaceName: 'Atlas Study',
      at: '2026-06-10T09:00:00Z',
      rows: screen.rows,
      versions: { agreement: '2026-01' },
    })
    expect(snapshot.attestation).toBe(false)
    expect(snapshot.body).toContain('Atlas Study')
    expect(snapshot.body).toContain('Data processing agreement: on (version 2026-01)')
    expect(snapshot.body).toContain('not an attestation')
    expect(snapshot.filename).toBe('compliance-snapshot-2026-06-10.txt')
  })
})
