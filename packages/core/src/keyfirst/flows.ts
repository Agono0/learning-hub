/**
 * Learning HUB — full keyboard path for each core flow (KLM-001).
 *
 * A flow is a list of steps, and each step says how it is done with a keyboard
 * alone. The checklist is data, so a flow that gains a pointer-only step fails
 * a test instead of waiting for someone to notice.
 *
 * Owner note: the keys themselves come from the existing command layer
 * (`packages/core/src/commands/`) and the shortcut layer
 * (`packages/core/src/platform-input/shortcuts.ts`); this module does not
 * declare a keybinding and does not resolve one.
 */

export const CORE_FLOWS = ['capture', 'file', 'read', 'annotate', 'review'] as const
export type CoreFlow = (typeof CORE_FLOWS)[number]

export interface FlowStep {
  /** Stable step id, used in the gap report. */
  id: string
  /** Catalog key for what the step does. */
  labelKey: string
  /** The keys that complete it. Empty means the step is a gap. */
  keys: readonly string[]
}

export interface FlowDefinition {
  flow: CoreFlow
  steps: readonly FlowStep[]
}

/**
 * The checklist. Every step names the keys that do it; a step with no keys is
 * a gap and is reported rather than hidden.
 */
export const KEYBOARD_FLOWS: readonly FlowDefinition[] = [
  {
    flow: 'capture',
    steps: [
      { id: 'capture.open', labelKey: 'klm.flow.capture.open', keys: ['Mod+N'] },
      { id: 'capture.type', labelKey: 'klm.flow.capture.type', keys: ['Enter'] },
      { id: 'capture.save', labelKey: 'klm.flow.capture.save', keys: ['Mod+Enter'] },
    ],
  },
  {
    flow: 'file',
    steps: [
      { id: 'file.open', labelKey: 'klm.flow.file.open', keys: ['Mod+K'] },
      { id: 'file.pick', labelKey: 'klm.flow.file.pick', keys: ['ArrowDown', 'ArrowUp', 'Enter'] },
      { id: 'file.confirm', labelKey: 'klm.flow.file.confirm', keys: ['Enter'] },
    ],
  },
  {
    flow: 'read',
    steps: [
      { id: 'read.next', labelKey: 'klm.flow.read.next', keys: ['Space', 'PageDown'] },
      { id: 'read.marks', labelKey: 'klm.flow.read.marks', keys: ['Mod+M'] },
      { id: 'read.exit', labelKey: 'klm.flow.read.exit', keys: ['Escape'] },
    ],
  },
  {
    flow: 'annotate',
    steps: [
      { id: 'annotate.select', labelKey: 'klm.flow.annotate.select', keys: ['Shift+ArrowRight'] },
      { id: 'annotate.note', labelKey: 'klm.flow.annotate.note', keys: ['Mod+Enter'] },
      { id: 'annotate.save', labelKey: 'klm.flow.annotate.save', keys: ['Mod+S'] },
    ],
  },
  {
    flow: 'review',
    steps: [
      { id: 'review.show', labelKey: 'klm.flow.review.show', keys: ['Space'] },
      { id: 'review.grade', labelKey: 'klm.flow.review.grade', keys: ['1', '2', '3', '4'] },
      { id: 'review.undo', labelKey: 'klm.flow.review.undo', keys: ['Mod+Z'] },
    ],
  },
]

export interface FlowGap {
  flow: CoreFlow
  stepId: string
}

/** Steps that cannot be done from the keyboard, in flow order. */
export function flowGaps(flows: readonly FlowDefinition[] = KEYBOARD_FLOWS): FlowGap[] {
  const gaps: FlowGap[] = []
  for (const flow of flows) {
    for (const step of flow.steps) {
      if (step.keys.length === 0) gaps.push({ flow: flow.flow, stepId: step.id })
    }
  }
  return gaps
}

/** The keys a flow needs, in step order, for the menu hint (rule 3). */
export function flowShortcuts(flow: CoreFlow): string[] {
  const found = KEYBOARD_FLOWS.find((f) => f.flow === flow)
  if (!found) return []
  return found.steps.flatMap((step) => [...step.keys])
}

/** True when every core flow has at least one step and no gap. */
export function flowsComplete(flows: readonly FlowDefinition[] = KEYBOARD_FLOWS): boolean {
  const covered = new Set(flows.map((f) => f.flow))
  const missing = CORE_FLOWS.some((flow) => !covered.has(flow))
  return !missing && flowGaps(flows).length === 0
}
