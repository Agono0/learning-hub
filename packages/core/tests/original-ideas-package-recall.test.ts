import { describe, expect, it } from 'vitest'
import {
  acknowledgePackageRecall,
  applyRecallsOnReconnect,
  extendOfflinePackage,
  issuePackageRecall,
  packageExpired,
  recallNotice,
} from '../src/original-ideas/package-recall'

// AC-10 fixture: a package built from synthetic items, one device with the
// package open, and one exported file kept aside.
const HISTORY = [{ ts: '2026-11-01T10:00:00.000Z', correct: true }]
const ATTRIBUTION = { source: 'teacher recording', license: 'cc-by-4.0' }

describe('OI-OC4 package recall (AC-10)', () => {
  it('disables the item on reconnect and preserves review history under a placeholder', () => {
    const recall = issuePackageRecall({
      id: 'r1',
      packageId: 'pkg-1',
      itemIds: ['item-1'],
      reason: 'speaker withdrew consent',
      issuedAt: '2026-12-05T20:00:00.000Z',
      holdingDevices: ['device-1'],
    })
    const application = applyRecallsOnReconnect(
      [{ itemId: 'item-1', reviewHistory: HISTORY, attribution: ATTRIBUTION }],
      [recall],
    )
    expect(application.disabled).toHaveLength(1)
    const placeholder = application.disabled[0]!
    expect(placeholder.disabled).toBe(true)
    expect(placeholder.placeholder).toBe(true)
    expect(placeholder.preservedReviewHistory).toBe(HISTORY)
    expect(placeholder.preservedAttribution).toBe(ATTRIBUTION)
  })

  it('the notice distinguishes removed copies from exported files', () => {
    const recall = issuePackageRecall({
      id: 'r1',
      packageId: 'pkg-1',
      itemIds: ['item-1'],
      reason: 'license expired',
      issuedAt: '2026-12-05T20:00:00.000Z',
      holdingDevices: ['device-1'],
    })
    const [placeholder] = applyRecallsOnReconnect([{ itemId: 'item-1' }], [recall]).disabled
    const withExport = recallNotice(placeholder!, true)
    expect(withExport.removedFromDevice).toBe(true)
    expect(withExport.exportedCopyOutOfReach).toBe(true)
    expect(withExport.exportGuidance).toContain('cannot reach')
    const withoutExport = recallNotice(placeholder!, false)
    expect(withoutExport.exportedCopyOutOfReach).toBe(false)
    expect(withoutExport.exportGuidance).toBeNull()
  })

  it('tracks which devices acknowledged and which have not', () => {
    let recall = issuePackageRecall({
      id: 'r1',
      packageId: 'pkg-1',
      itemIds: ['item-1'],
      reason: 'x',
      issuedAt: '2026-12-05T20:00:00.000Z',
      holdingDevices: ['device-1', 'device-2'],
    })
    expect(recall.unacknowledgedDevices).toEqual(['device-1', 'device-2'])
    recall = acknowledgePackageRecall(recall, 'device-1')
    expect(recall.acknowledgedDevices).toEqual(['device-1'])
    expect(recall.unacknowledgedDevices).toEqual(['device-2'])
    // A second acknowledgement by the same device is a no-op.
    expect(acknowledgePackageRecall(recall, 'device-1').acknowledgedDevices).toEqual(['device-1'])
  })

  it('reports items the device never held instead of inventing them', () => {
    const recall = issuePackageRecall({
      id: 'r1',
      packageId: 'pkg-1',
      itemIds: ['item-9'],
      reason: 'x',
      issuedAt: '2026-12-05T20:00:00.000Z',
      holdingDevices: [],
    })
    const application = applyRecallsOnReconnect([{ itemId: 'item-1' }], [recall])
    expect(application.disabled).toEqual([])
    expect(application.notHeld).toEqual(['item-9'])
  })

  it('extends an expiring package with the extension recorded', () => {
    const pkg = { packageId: 'pkg-1', expiresAt: '2026-12-31T00:00:00.000Z', extensions: [] }
    const extended = extendOfflinePackage(
      pkg,
      '2027-03-31T00:00:00.000Z',
      'owner-1',
      '2026-12-05T20:00:00.000Z',
    )
    expect(extended.expiresAt).toBe('2027-03-31T00:00:00.000Z')
    expect(extended.extensions).toHaveLength(1)
    expect(extended.extensions[0]).toMatchObject({ extendedBy: 'owner-1' })
    expect(packageExpired(extended, new Date('2027-01-15T00:00:00.000Z'))).toBe(false)
    expect(packageExpired(extended, new Date('2027-04-15T00:00:00.000Z'))).toBe(true)
  })
})
