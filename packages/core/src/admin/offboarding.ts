/**
 * Offboarding an organization (OFC-001 to OFC-003, spec 15.33).
 *
 * Closing an organization is a run of ordered steps that spans days, not one red
 * button. The order is the whole point: exporting before deleting is the difference
 * between an exit and a loss.
 *
 * The rules this module holds:
 *
 * - The run is a stated ordered list with each step's state visible, it can pause
 *   and resume, and it is owner-confirmed once at the start with the whole list on
 *   the confirm screen (OFC-001 rules 1 to 3).
 * - A failed step stops the run with its reason and the resume path, and later steps
 *   never run over a failed earlier one (rule 4).
 * - A second owner is named as the contact where the organization has one, and both
 *   are mailed at start and finish (rule 5).
 * - Each step does its own job through the owning machinery and reports what it did
 *   (OFC-002), the export links and their expiry dates live in the run, and the
 *   finish waits for the deletion windows to lapse.
 * - The record states what was exported, settled and deleted, and when (OFC-003).
 */

export const OFFBOARDING_STEPS = ['export', 'settle', 'delete', 'close'] as const
export type OffboardingStep = (typeof OFFBOARDING_STEPS)[number]

export const STEP_PURPOSE: Record<OffboardingStep, string> = {
  export: 'One full export per workspace, with links delivered to the owners.',
  settle: 'State what is owed and what refunds apply, with the provider references.',
  delete: 'Delete each workspace through the two-step deletion and its reversible window.',
  close: 'End the account sign-in once the deletions have completed.',
}

export type StepState = 'pending' | 'running' | 'done' | 'failed'

export interface OffboardingRun {
  id: string
  workspaces: string[]
  steps: { step: OffboardingStep; state: StepState; detail: string }[]
  startedAt: string
  confirmedAt: string
  ownerId: string
  secondOwnerId: string | null
  paused: boolean
}

/** OFC-001 rules 1 to 3: the run, from one confirmation of the whole ordered list. */
export function startOffboarding(input: {
  id: string
  workspaces: readonly string[]
  ownerId: string
  secondOwnerId: string | null
  confirmedStepList: readonly string[]
  confirmedAt: string
}):
  | { ok: true; run: OffboardingRun; mails: { to: string[]; kind: 'offboarding_started' } }
  | { ok: false; reason: string } {
  const expected = [...OFFBOARDING_STEPS]
  if (input.confirmedStepList.join(',') !== expected.join(',')) {
    return {
      ok: false,
      reason:
        'the confirm screen must show the whole ordered list, and nothing runs that was not on it',
    }
  }
  const recipients = input.secondOwnerId ? [input.ownerId, input.secondOwnerId] : [input.ownerId]
  return {
    ok: true,
    mails: { to: recipients, kind: 'offboarding_started' },
    run: {
      id: input.id,
      workspaces: [...input.workspaces],
      steps: expected.map((step) => ({
        step,
        state: 'pending' as StepState,
        detail: STEP_PURPOSE[step],
      })),
      startedAt: input.confirmedAt,
      confirmedAt: input.confirmedAt,
      ownerId: input.ownerId,
      secondOwnerId: input.secondOwnerId,
      paused: false,
    },
  }
}

/** OFC-001 rule 4: a failed step stops the run; nothing later runs over it. */
export function runStep(input: {
  run: OffboardingRun
  step: OffboardingStep
  outcome: { ok: boolean; detail: string }
  at: string
}): { ok: boolean; run: OffboardingRun; reason: string } {
  const index = OFFBOARDING_STEPS.indexOf(input.step)
  const earlier = OFFBOARDING_STEPS.slice(0, index)
  const blockedBy = input.run.steps.find((s) => earlier.includes(s.step) && s.state !== 'done')
  if (blockedBy) {
    return {
      ok: false,
      run: input.run,
      reason: `${blockedBy.step} has not finished, and deleting before exporting is the unforgivable order`,
    }
  }
  const steps = input.run.steps.map((s) =>
    s.step === input.step
      ? {
          ...s,
          state: (input.outcome.ok ? 'done' : 'failed') as StepState,
          detail: input.outcome.detail,
        }
      : s,
  )
  return {
    ok: input.outcome.ok,
    run: { ...input.run, steps, paused: !input.outcome.ok },
    reason: input.outcome.ok
      ? ''
      : `${input.step} failed: ${input.outcome.detail}. Fix it and resume from this step.`,
  }
}

/** OFC-002 rules 1 and 3: the export links and their expiry, and what the finish must wait for. */
export function exportAndDeletionTerms(input: {
  workspaces: readonly string[]
  exportLinks: readonly { workspaceId: string; url: string; expiresAt: string }[]
  deletionWindows: readonly { workspaceId: string; lapsesAt: string }[]
}): {
  links: { workspaceId: string; url: string; expiresAt: string }[]
  finishWaitsUntil: string | null
  note: string
} {
  const finishWaitsUntil =
    input.deletionWindows.length > 0
      ? (input.deletionWindows
          .map((d) => d.lapsesAt)
          .sort()
          .slice(-1)[0] ?? null)
      : null
  return {
    links: [...input.exportLinks],
    finishWaitsUntil,
    note: finishWaitsUntil
      ? `The close waits for the deletion windows to lapse, the last of them on ${finishWaitsUntil}. Erasure is not instant, and the run says so.`
      : 'No deletion window is recorded yet, so the close cannot be scheduled.',
  }
}

export interface OffboardingRecord {
  workspaces: {
    workspaceId: string
    exportRef: string
    exportExpiresAt: string
    settleOutcome: string
    deletedAt: string | null
  }[]
  finishedAt: string | null
  obligationsOutliving: string[]
}

/** OFC-002 rule 4 and OFC-003: the record, and the finish that names what outlives it. */
export function offboardingRecord(input: {
  run: OffboardingRun
  exports: readonly { workspaceId: string; ref: string; expiresAt: string }[]
  settlements: readonly { workspaceId: string; outcome: string }[]
  deletions: readonly { workspaceId: string; at: string }[]
  finishedAt: string | null
}): OffboardingRecord {
  return {
    workspaces: input.run.workspaces.map((workspaceId) => ({
      workspaceId,
      exportRef:
        input.exports.find((e) => e.workspaceId === workspaceId)?.ref ?? 'no export recorded',
      exportExpiresAt:
        input.exports.find((e) => e.workspaceId === workspaceId)?.expiresAt ?? 'unknown',
      settleOutcome:
        input.settlements.find((s) => s.workspaceId === workspaceId)?.outcome ?? 'not settled yet',
      deletedAt: input.deletions.find((d) => d.workspaceId === workspaceId)?.at ?? null,
    })),
    finishedAt: input.finishedAt,
    obligationsOutliving: [
      'member data requests keep their own rules through and after the close',
      'retention schedules keep running until they are satisfied',
    ],
  }
}
