/**
 * What a marketplace install asks for before it writes anything (MKT-030).
 *
 * AS BUILT: binding kinds and binding validation stay in designer/binding.ts, pack validation and
 * the sample row cap in designer/pack-install.ts, and the install state in marketplace/install.ts.
 * This module adds the dialog itself: the requirements a layout declares, what is missing on this
 * device, the placeholder a missing widget shows, and the data changes that need a visible
 * confirmation first.
 */

import { BINDING_KINDS, type BindingKind } from '../designer/binding'
import { MAX_SAMPLE_ROWS } from '../designer/pack-install'

export interface Requirement {
  kind: BindingKind | 'widget'
  id: string
  /** Plain-language name shown in the dialog, already translated. */
  label: string
}

export interface Available {
  widgets: readonly string[]
  sources: readonly { id: string; kind: BindingKind; label: string }[]
}

export interface RequirementCheck {
  satisfied: Requirement[]
  missing: Requirement[]
}

/** MKT-030.1: a requirement is met when the widget exists or a source of that kind is available. */
export function requirementCheck(
  requirements: readonly Requirement[],
  available: Available,
): RequirementCheck {
  const satisfied: Requirement[] = []
  const missing: Requirement[] = []
  for (const requirement of requirements) {
    const met =
      requirement.kind === 'widget'
        ? available.widgets.includes(requirement.id)
        : available.sources.some(
            (source) => source.kind === requirement.kind && source.id === requirement.id,
          )
    if (met) satisfied.push(requirement)
    else missing.push(requirement)
  }
  return { satisfied, missing }
}

/** The dialog's "needs:" lines, one per missing requirement, in declaration order. */
export function requirementLines(missing: readonly Requirement[]): string[] {
  return missing.map((requirement) =>
    requirement.kind === 'widget'
      ? `needs widget: ${requirement.label}`
      : `needs ${requirement.kind}: ${requirement.label}`,
  )
}

export interface Placeholder {
  widgetId: string
  key: 'marketplace.install.placeholder'
  label: string
}

/** MKT-030 acceptance: a missing widget shows a placeholder instead of an empty hole. */
export function missingPlaceholders(missing: readonly Requirement[]): Placeholder[] {
  return missing
    .filter((requirement) => requirement.kind === 'widget')
    .map((requirement) => ({
      widgetId: requirement.id,
      key: 'marketplace.install.placeholder' as const,
      label: requirement.label,
    }))
}

export interface DataChange {
  kind: 'database' | 'property' | 'view'
  id: string
  label: string
}

export interface DataChangePlan {
  creates: DataChange[]
  deletes: DataChange[]
  /** MKT-030 acceptance: nothing is written until the user sees and confirms this list. */
  requiresConfirm: boolean
}

/** An install never creates or deletes user data silently. */
export function dataChangePlan(
  creates: readonly DataChange[],
  deletes: readonly DataChange[],
): DataChangePlan {
  return {
    creates: [...creates],
    deletes: [...deletes],
    requiresConfirm: creates.length + deletes.length > 0,
  }
}

export interface SampleData {
  datasetId: string
  rows: number
  /** Always flagged, so the UI can mark it and offer the one action removal. */
  flagged: true
  overLimit: boolean
}

/** MKT-030.3: sample rows arrive flagged, capped, and removable in one action. */
export function sampleData(datasetId: string, rows: number): SampleData {
  return { datasetId, rows, flagged: true, overLimit: rows > MAX_SAMPLE_ROWS }
}

export interface SampleRemoval {
  datasetId: string
  deleteRows: number
  oneAction: true
}

/** The removal deletes only the sample rows of that dataset, in one call. */
export function removeSampleData(sample: SampleData): SampleRemoval {
  return { datasetId: sample.datasetId, deleteRows: sample.rows, oneAction: true }
}

/** Guard for a caller that passes an unknown kind through from stored JSON. */
export function isRequirementKind(value: string): value is Requirement['kind'] {
  return value === 'widget' || (BINDING_KINDS as readonly string[]).includes(value)
}
