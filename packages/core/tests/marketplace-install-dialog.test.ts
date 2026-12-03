/** What an install asks for before it writes anything (MKT-030). */
import { describe, expect, it } from 'vitest'
import {
  dataChangePlan,
  isRequirementKind,
  missingPlaceholders,
  removeSampleData,
  requirementCheck,
  requirementLines,
  sampleData,
} from '../src/marketplace/install-dialog'
import type { Requirement } from '../src/marketplace/install-dialog'

const requirements: Requirement[] = [
  { kind: 'widget', id: 'dueCounts', label: 'Due cards' },
  { kind: 'widget', id: 'streak', label: 'Streak' },
  { kind: 'database', id: 'db-1', label: 'Study tracker' },
  { kind: 'view', id: 'view-1', label: 'This week' },
]

const available = {
  widgets: ['dueCounts'],
  sources: [{ id: 'db-1', kind: 'database' as const, label: 'Study tracker' }],
}

describe('requirement check', () => {
  it('splits what this device has from what it lacks', () => {
    const check = requirementCheck(requirements, available)
    expect(check.satisfied.map((entry) => entry.id)).toEqual(['dueCounts', 'db-1'])
    expect(check.missing.map((entry) => entry.id)).toEqual(['streak', 'view-1'])
  })

  it('needs the exact source, not just one of its kind', () => {
    const check = requirementCheck(requirements, {
      widgets: [],
      sources: [{ id: 'db-2', kind: 'database', label: 'Other' }],
    })
    expect(check.missing.map((entry) => entry.id)).toContain('db-1')
  })

  it('writes one needs line per missing requirement, in order', () => {
    const check = requirementCheck(requirements, available)
    expect(requirementLines(check.missing)).toEqual([
      'needs widget: Streak',
      'needs view: This week',
    ])
  })

  it('has nothing to say when everything is there', () => {
    const complete = {
      widgets: ['dueCounts', 'streak'],
      sources: [
        { id: 'db-1', kind: 'database' as const, label: 'Study tracker' },
        { id: 'view-1', kind: 'view' as const, label: 'This week' },
      ],
    }
    expect(requirementLines(requirementCheck(requirements, complete).missing)).toEqual([])
  })
})

describe('placeholders', () => {
  it('gives a missing widget a placeholder and leaves a missing source alone', () => {
    const placeholders = missingPlaceholders(requirementCheck(requirements, available).missing)
    expect(placeholders).toEqual([
      { widgetId: 'streak', key: 'marketplace.install.placeholder', label: 'Streak' },
    ])
  })
})

describe('data changes', () => {
  it('asks for confirmation when the install would write or delete anything', () => {
    const plan = dataChangePlan(
      [{ kind: 'database', id: 'db-1', label: 'Study tracker' }],
      [{ kind: 'property', id: 'p-1', label: 'Old status' }],
    )
    expect(plan.requiresConfirm).toBe(true)
    expect(plan.creates).toHaveLength(1)
    expect(plan.deletes).toHaveLength(1)
  })

  it('asks for nothing when the install only adds a layout', () => {
    expect(dataChangePlan([], []).requiresConfirm).toBe(false)
  })
})

describe('sample data', () => {
  it('arrives flagged and removable in one action', () => {
    const sample = sampleData('db-1', 12)
    expect(sample).toEqual({ datasetId: 'db-1', rows: 12, flagged: true, overLimit: false })
    expect(removeSampleData(sample)).toEqual({ datasetId: 'db-1', deleteRows: 12, oneAction: true })
  })

  it('flags sample data past the cap', () => {
    expect(sampleData('db-1', 500).overLimit).toBe(true)
  })
})

describe('requirement kinds', () => {
  it('accepts the binding kinds and widget, and refuses anything else', () => {
    expect(isRequirementKind('widget')).toBe(true)
    expect(isRequirementKind('database')).toBe(true)
    expect(isRequirementKind('banana')).toBe(false)
  })
})
