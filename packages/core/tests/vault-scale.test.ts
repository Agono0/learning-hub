import { describe, expect, it } from 'vitest'

import {
  FULL_INDEX_MAX_RECORDS,
  FREE_SPACE_FLOOR_BYTES,
  MODE_THRESHOLDS,
  ON_DEMAND_MAX_RECORDS,
  THUMBNAILS_OFF_ABOVE_RECORDS,
  deviceMode,
  freeSpacePlan,
  freeSpaceResult,
  lowSpaceImport,
  modesChangeLoadingOnly,
  reportLeavesDevice,
  reportRefresh,
  searchCoverage,
  sizeReport,
  thumbnailLoading,
} from '../src/private-vault/scale'

const MIB = 1024 * 1024

describe('a large vault on a small device', () => {
  it('states three thresholds as proposals', () => {
    expect(FULL_INDEX_MAX_RECORDS).toBe(20_000)
    expect(ON_DEMAND_MAX_RECORDS).toBe(100_000)
    expect(THUMBNAILS_OFF_ABOVE_RECORDS).toBe(50_000)
    expect(MODE_THRESHOLDS).toEqual({
      fullIndexUpTo: 20_000,
      onDemandUpTo: 100_000,
      thumbnailsOffAbove: 50_000,
    })
  })

  it('picks the mode from the record count', () => {
    expect(deviceMode(0)).toBe('full')
    expect(deviceMode(20_000)).toBe('full')
    expect(deviceMode(20_001)).toBe('on_demand')
    expect(deviceMode(100_000)).toBe('on_demand')
    expect(deviceMode(100_001)).toBe('minimal')
  })

  it('states what on-demand search covers', () => {
    expect(searchCoverage('full')).toEqual({ covers: ['fullIndex'], statesCoverage: true })
    const partial = searchCoverage('on_demand')
    expect(partial.covers).toEqual(['titles', 'recentRecords'])
    expect(partial.statesCoverage).toBe(true)
  })

  it('loads thumbnails on open above the threshold, with a placeholder', () => {
    expect(thumbnailLoading(50_000).loadOnOpen).toBe(false)
    const large = thumbnailLoading(50_001)
    expect(large.loadOnOpen).toBe(true)
    expect(large.placeholder).toBe(true)
    expect(large.threshold).toBe(50_000)
  })

  it('refuses a large import on a device under the free-space floor', () => {
    expect(FREE_SPACE_FLOOR_BYTES).toBe(500 * MIB)
    expect(lowSpaceImport({ freeBytes: 2_000 * MIB, neededBytes: 300 * MIB }).refused).toBe(false)
    const tight = lowSpaceImport({ freeBytes: 400 * MIB, neededBytes: 300 * MIB })
    expect(tight.refused).toBe(true)
    expect(tight.sentence).toEqual({
      key: 'vault.scale.needsSpace',
      neededBytes: 300 * MIB,
      floorBytes: FREE_SPACE_FLOOR_BYTES,
    })
  })

  it('changes only what is loaded eagerly', () => {
    expect(modesChangeLoadingOnly()).toEqual({
      changesLoading: true,
      changesStored: false,
      restoredOnLargerDevice: true,
    })
  })
})

describe('measuring the vault on the device', () => {
  it('sums five parts to a total', () => {
    const report = sizeReport({
      records: 10,
      attachments: 20,
      versions: 30,
      index: 40,
      chain: 50,
    })
    expect(report.total).toBe(150)
    expect(
      report.records + report.attachments + report.versions + report.index + report.chain,
    ).toBe(report.total)
  })

  it('recomputes at most hourly unless the person asks', () => {
    const hour = 60 * 60 * 1000
    expect(reportRefresh({ lastComputedAt: 0, now: hour - 1, asked: false })).toEqual({
      recompute: false,
      maxOncePerHour: true,
    })
    expect(reportRefresh({ lastComputedAt: 0, now: hour, asked: false }).recompute).toBe(true)
    expect(reportRefresh({ lastComputedAt: 0, now: 1, asked: true }).recompute).toBe(true)
  })

  it('sends nothing to the service, not even the breakdown', () => {
    expect(reportLeavesDevice()).toEqual({
      breakdown: 'localOnly',
      bundle: 'modeAndTotalOnly',
      sentToService: false,
    })
  })

  it('states the number and the size before freeing space', () => {
    const plan = freeSpacePlan({ olderThan: 1_000, count: 12, bytes: 4096 })
    expect(plan.statesNumberAndSize).toBe(true)
    expect(plan.count).toBe(12)
    expect(plan.bytes).toBe(4096)
    expect(plan.needsConfirmation).toBe(true)
  })

  it('keeps current and pinned versions when freeing space', () => {
    const result = freeSpaceResult({
      olderThan: 1_000,
      versions: [
        { seq: 1, createdAt: 500, pinned: false, current: false },
        { seq: 2, createdAt: 500, pinned: true, current: false },
        { seq: 3, createdAt: 500, pinned: false, current: true },
        { seq: 4, createdAt: 2_000, pinned: false, current: false },
      ],
    })
    expect(result.removed).toEqual([1])
    expect(result.kept).toEqual([2, 3, 4])
  })
})
