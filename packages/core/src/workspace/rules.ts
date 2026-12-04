/**
 * The workspace rules, read once (WS-1, section 6 slice E).
 *
 * `/settings/admin` and the workspace settings used to restate five rule modules or ignore them.
 * This is the one documented read function: it takes the stored facts (members, a suspension, a hold,
 * a scheduled delete, the terms and who accepted them) and returns what every screen and every route
 * may say, using the rule modules and nothing else:
 *
 * - `member-activity.ts`: the coarse last-active marker, shown only to the viewers the rule names;
 * - `progress-boundary.ts`: member rows carry the admin fields only, never a study record;
 * - `suspension.ts`: whether hosted work is accepted, whether a delete may start, the banner;
 * - `public-face.ts`: what a public surface answers once a delete has started;
 * - `terms-acceptance.ts`: the terms, who accepted which version, and what the record cannot say.
 *
 * Pure, no I/O: the clock comes in as `nowMs` and `today`, so a test crosses a week or a grace date
 * without waiting. Settings screens call this through `GET /api/admin/workspace-rules`; they do not
 * re-derive any of it.
 */
import {
  ACTIVITY_TOOLTIP,
  canSeeActivity,
  readActivityMarker,
  type ActivityMarker,
  type ActivityViewer,
} from './member-activity'
import {
  MIN_AGGREGATE_SIZE,
  OVERSIGHT_ANSWER,
  leaksLearningData,
  projectAdminMemberRow,
  type AdminMemberField,
} from './progress-boundary'
import {
  PUBLIC_SURFACES,
  memberNotice,
  publicResponse,
  type PublicSurface,
  type SurfaceState,
} from './public-face'
import {
  banner,
  canRead,
  canStartDeletion,
  canWriteHosted,
  memberDeleteRefusal,
  retentionPaused,
  stateNotice,
  type LegalHold,
  type StateBanner,
  type StateNotice,
  type Suspension,
} from './suspension'
import { acceptanceRecordLimits, type WorkspaceTerms } from './terms-acceptance'

/** A member as the store holds them. Anything beyond the admin fields is dropped by the projection. */
export interface RuleMemberInput {
  id: string
  displayName: string
  email: string
  role: string
  state: string
  joinedAtMs: number | null
  /** `YYYY-MM-DD` in the workspace's zone, or null when the member has never been active. */
  lastActiveDay: string | null
}

export interface TermsAcceptanceInput {
  memberId: string
  version: number
  acceptedAt: string
  timezone: string
  invitationId: string
}

/** A delete inside its grace period (ADX-006), as the store holds it. */
export interface ScheduledDeletionInput {
  scheduledForMs: number
  /** The last moment a restore is offered; equal to the scheduled time unless the store says otherwise. */
  restoreUntilMs: number
}

export interface WorkspaceRulesInput {
  nowMs: number
  /** `YYYY-MM-DD`, the viewer's today in the workspace's zone. */
  today: string
  viewer: { memberId: string; role: ActivityViewer }
  members: readonly RuleMemberInput[]
  suspension: Suspension | null
  hold: LegalHold | null
  deletion: ScheduledDeletionInput | null
  /** Which public surfaces were public before any delete started. */
  publicSurfaces: readonly PublicSurface[]
  terms: WorkspaceTerms | null
  acceptances: readonly TermsAcceptanceInput[]
}

export interface RuleMemberRow {
  fields: Partial<Record<AdminMemberField, unknown>>
  /** Null when this viewer may not see this member's activity (peers never do). */
  activity: ActivityMarker | null
}

export interface WorkspaceRules {
  state: {
    banner: StateBanner
    notice: StateNotice | null
    /** A hosted write is refused while suspended; reads, exports and downloads never are. */
    acceptsHostedWork: boolean
    readsAndExportsWork: boolean
    deletionMayStart: boolean
    retentionPaused: boolean
    memberDeleteRefusal: string | null
  }
  deletion: {
    scheduled: boolean
    notice: string | null
    /** What every public surface answers right now: serving, or the one not-found answer. */
    publicSurfaces: { surface: PublicSurface; state: SurfaceState }[]
    publicAnswer: { status: 404; body: string } | null
  }
  members: {
    rows: RuleMemberRow[]
    activityDefinition: string
    /** The only thing an aggregate over members may say below the stated size. */
    minAggregateSize: number
    oversight: string
    /** Field names a row carried that the boundary refuses; always empty, asserted by the route test. */
    leakedFields: string[]
  }
  terms: {
    current: WorkspaceTerms | null
    acceptedCurrent: number
    activeMembers: number
    /** Members with no acceptance of the current version; empty when there are no terms. */
    pendingMemberIds: string[]
    record: ReturnType<typeof acceptanceRecordLimits>
  }
}

function toRow(input: WorkspaceRulesInput, member: RuleMemberInput): RuleMemberRow {
  const fields = projectAdminMemberRow({ ...member })
  const visible = canSeeActivity({
    viewer: input.viewer.role,
    viewerMemberId: input.viewer.memberId,
    subjectMemberId: member.id,
  })
  const activity =
    visible && member.lastActiveDay
      ? readActivityMarker({ lastActiveDay: member.lastActiveDay, today: input.today })
      : null
  return { fields, activity }
}

/** Read every workspace rule for one viewer. The one function the settings screens call. */
export function readWorkspaceRules(input: WorkspaceRulesInput): WorkspaceRules {
  const stateBanner = banner(input.suspension, input.hold)
  const deleting = input.deletion !== null

  const rows = input.members.map((m) => toRow(input, m))
  const leakedFields = rows.flatMap((r) => leaksLearningData(r.fields as Record<string, unknown>))

  const surfaceState: SurfaceState = deleting ? 'not-found' : 'serving'
  const publicSurfaces = PUBLIC_SURFACES.filter((s) => input.publicSurfaces.includes(s)).map(
    (surface) => ({ surface, state: surfaceState }),
  )

  const active = input.members.filter((m) => m.state === 'active')
  const currentVersion = input.terms?.version ?? null
  const acceptedIds = new Set(
    input.acceptances.filter((a) => a.version === currentVersion).map((a) => a.memberId),
  )
  const pendingMemberIds =
    currentVersion === null ? [] : active.filter((m) => !acceptedIds.has(m.id)).map((m) => m.id)

  return {
    state: {
      banner: stateBanner,
      notice: stateNotice(stateBanner),
      acceptsHostedWork: canWriteHosted(input.suspension),
      readsAndExportsWork: canRead(),
      deletionMayStart: canStartDeletion(input.suspension, input.hold),
      retentionPaused: retentionPaused(input.hold, input.nowMs),
      memberDeleteRefusal: memberDeleteRefusal(input.hold),
    },
    deletion: {
      scheduled: deleting,
      notice: input.deletion
        ? memberNotice({
            graceEndsAtMs: input.deletion.scheduledForMs,
            restoreUntilMs: input.deletion.restoreUntilMs,
          }).body
        : null,
      publicSurfaces,
      publicAnswer: deleting ? publicResponse() : null,
    },
    members: {
      rows,
      activityDefinition: ACTIVITY_TOOLTIP,
      minAggregateSize: MIN_AGGREGATE_SIZE,
      oversight: OVERSIGHT_ANSWER,
      leakedFields,
    },
    terms: {
      current: input.terms,
      acceptedCurrent: active.length - pendingMemberIds.length,
      activeMembers: active.length,
      pendingMemberIds,
      record: acceptanceRecordLimits(),
    },
  }
}
