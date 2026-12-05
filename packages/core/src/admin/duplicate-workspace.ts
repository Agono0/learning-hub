/**
 * Duplicating a workspace (DWS-001 to DWS-003, spec 15.39).
 *
 * A copy of the structure, and content if the owner asks, into a new workspace with
 * exactly one member. People never carry over.
 *
 * The rules this module holds:
 *
 * - Structure and settings always carry; content is one switch; personal study
 *   history, members, open invitations, API credentials and billing state never do,
 *   and the dialog says each one aloud (DWS-001 rule 1).
 * - The new workspace starts with exactly one member, the owner who ran the copy
 *   (rule 2), and it lands on that owner's own plan, refusing before the run when
 *   content would exceed the plan, with the meter named (rule 3).
 * - The name defaults to the original's with a stated suffix and can be edited
 *   (rule 4), and only an owner sees the action (rule 5).
 * - The run reports progress, the new workspace appears only complete, and the
 *   manifest lists what was copied and what was left behind with its reason
 *   (DWS-002 rules 1 to 3).
 * - A failed run leaves no partial workspace (rule 4), the source is never locked
 *   (rule 5), and there is no ongoing link between the two afterwards (DWS-003).
 */

export const DUPLICATE_NAME_SUFFIX = ' (copy)'

export const DUPLICATE_NEVER_CARRIED = [
  'members',
  'open invitations',
  'personal study history',
  'API credentials',
  'billing state',
] as const

export const DUPLICATE_ALWAYS_CARRIED = ['structure', 'settings'] as const

export type DuplicateDecision =
  | {
      ok: true
      name: string
      carriesContent: boolean
      carried: string[]
      leftBehind: { what: string; why: string }[]
      memberCount: 1
      audit: { action: 'workspace.duplicated'; actorId: string; sourceId: string }
    }
  | { ok: false; reason: string; offendingMeter: string | null }

/** DWS-001: the dialog's promises, and the pre-run refusals. */
export function planDuplicate(input: {
  actorIsOwner: boolean
  actorId: string
  sourceId: string
  sourceName: string
  requestedName: string | null
  includeContent: boolean
  planLimits: Record<string, number>
  contentUsage: Record<string, number>
}): DuplicateDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: 'only an owner can duplicate a workspace', offendingMeter: null }
  }
  if (input.includeContent) {
    for (const [meter, limit] of Object.entries(input.planLimits)) {
      const usage = input.contentUsage[meter] ?? 0
      if (usage > limit) {
        return {
          ok: false,
          reason: `The content would not fit this plan: ${meter} would be ${usage} against a limit of ${limit}. Nothing was copied.`,
          offendingMeter: meter,
        }
      }
    }
  }
  const name = (input.requestedName ?? `${input.sourceName}${DUPLICATE_NAME_SUFFIX}`).trim()
  const carried: string[] = [...DUPLICATE_ALWAYS_CARRIED]
  if (input.includeContent) carried.push('content')
  return {
    ok: true,
    name,
    carriesContent: input.includeContent,
    carried,
    leftBehind: DUPLICATE_NEVER_CARRIED.map((what) => ({ what, why: neverCarriedWhy(what) })),
    memberCount: 1,
    audit: { action: 'workspace.duplicated', actorId: input.actorId, sourceId: input.sourceId },
  }
}

function neverCarriedWhy(what: string): string {
  switch (what) {
    case 'members':
      return 'a copied membership is an access grant nobody was asked about'
    case 'open invitations':
      return 'an invitation belongs to the workspace that sent it'
    case 'personal study history':
      return 'study history belongs to the person, not the workspace'
    case 'API credentials':
      return 'a credential is issued to one workspace and cannot be copied into another'
    default:
      return 'billing belongs to the subscription that paid for it'
  }
}

export interface DuplicateManifest {
  copied: string[]
  leftBehind: { what: string; why: string }[]
}

/** DWS-002 rules 1 to 4: the job's manifest, and the rule that a failure leaves nothing behind. */
export function duplicateRun(input: {
  manifest: DuplicateManifest
  succeeded: boolean
  stoppedAt: string | null
  visibleWorkspace: boolean
}): {
  workspaceVisible: boolean
  manifest: DuplicateManifest
  jobRecord: { outcome: 'completed' | 'failed'; stoppedAt: string | null }
  partialWorkspaceRemoved: boolean
} {
  if (!input.succeeded) {
    return {
      workspaceVisible: false,
      manifest: input.manifest,
      jobRecord: { outcome: 'failed', stoppedAt: input.stoppedAt },
      partialWorkspaceRemoved: true,
    }
  }
  return {
    workspaceVisible: input.visibleWorkspace,
    manifest: input.manifest,
    jobRecord: { outcome: 'completed', stoppedAt: null },
    partialWorkspaceRemoved: false,
  }
}

/** DWS-002 rule 5 and DWS-003 rule 1: the source stays usable, and no link survives the day. */
export function duplicateBoundaries(): {
  sourceLocked: false
  linkAfterCopy: false
  editsPropagate: false
  note: string
} {
  return {
    sourceLocked: false,
    linkAfterCopy: false,
    editsPropagate: false,
    note: 'The copy is a copy. Nothing propagates between the two workspaces after the day of the copy.',
  }
}
