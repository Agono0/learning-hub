import { describe, expect, it } from 'vitest'
import {
  LIVE_REGIONS,
  REGION_JURISDICTION,
  RESIDENCY_COVERED,
  RESIDENCY_EXCEPTIONS,
  assignedRegion,
  chooseRegion,
  residencyRow,
  supportAccessEvent,
} from '../src/admin/residency'
import { createTranslator } from '../src/i18n/index'
const en = createTranslator('en').t

describe('data residency (DRS-001 and DRS-002)', () => {
  it('pins a workspace to a region the deployment runs, with its date', () => {
    const chosen = chooseRegion({ region: 'eu-central', chosenOn: '2026-06-01' })
    if (!chosen.ok) throw new Error(chosen.reason)
    const row = residencyRow(chosen.record)
    expect(row.region).toBe('eu-central')
    expect(row.apiValue).toBe('eu-central')
    expect(row.line).toContain(REGION_JURISDICTION['eu-central'])
    expect(row.line).toContain('2026-06-01')
    expect(row.line).toContain('pinned')
  })

  it('refuses a region the deployment does not run', () => {
    const refused = chooseRegion({ region: 'mars-olympus', chosenOn: '2026-06-01' })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toContain(LIVE_REGIONS.join(', '))
  })

  it('labels a pre-regions workspace as assigned, with the date', () => {
    const row = residencyRow(assignedRegion({ measured: 'us-east', assignedOn: '2025-02-02' }))
    expect(row.line).toContain('assigned')
    expect(row.line).toContain('2025-02-02')
    // The row composes its sentence around the region and date, so only the tail of the catalog value is contiguous.
    expect(row.line).toContain(en('admin.residency.assigned').replace('assigned', '').trim())
  })

  it('states what the pin covers and every exception on the same row', () => {
    const row = residencyRow({ region: 'uk-south', chosen: true, pinnedOn: '2026-01-01' })
    expect(row.covered).toEqual(RESIDENCY_COVERED)
    expect(row.covered).toContain('backups and snapshots')
    expect(row.exceptions.map((e) => e.what)).toEqual(RESIDENCY_EXCEPTIONS.map((e) => e.what))
    expect(row.exceptions.find((e) => e.what === 'operational metrics')?.why).toContain(
      'no workspace content',
    )
  })

  it('logs an outside-region support access as an access event, not a residency claim', () => {
    const event = supportAccessEvent({
      operatorId: 'op1',
      operatorRegion: 'us-east',
      workspaceRegion: 'eu-central',
      at: '2026-06-01T09:00:00Z',
    })
    expect(event.logged).toBe(true)
    expect(event.outsideRegion).toBe(true)
    expect(event.note).toContain('Residency is about where data is stored')
  })
})
