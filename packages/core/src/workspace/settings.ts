/**
 * Workspace settings (ADX-005, spec 15.4).
 *
 * A workspace has a SMALL, TYPED set of settings. Every entry in
 * {@link WORKSPACE_SETTINGS} carries a type, a default and a stated effect
 * (rule 1): a setting with no visible effect is not added. Both the server
 * and the UI read this one registry (rule 9), so the settings screen and the
 * write path can never disagree about what a setting is called or what it
 * accepts.
 *
 * Two rules deserve their caller's attention:
 *
 * - member precedence (rule 3): the workspace default language and week
 *   start shape the UI only for members who have not chosen their own; a
 *   member's own choice always wins. {@link resolveWorkspaceSetting} takes
 *   the member's own value and applies that precedence in one place.
 * - retention (rules 5 and 6): shortening a retention period deletes data at
 *   the next scheduled run, never immediately, and the write requires a
 *   confirmation naming what will go. The write path returns
 *   `needsConfirmation` for a shortening so the handler can refuse an
 *   unconfirmed write.
 */

import { isNamedZone } from './timezone'
import { SSO_PROTOCOLS } from '../admin/sso'
import { AGREEMENT_VERSIONS } from '../admin/agreements'

/** The versions a workspace may accept, by number; the history carries a date beside each. */
const AGREEMENT_VERSION_NUMBERS: readonly number[] = AGREEMENT_VERSIONS.map((v) => v.version)
import { TIMEOUT_OPTIONS_HOURS } from '../admin/session-policy'
import { POLICY_RULES } from '../admin/password-policy'
import { TWO_FACTOR_GRACE_DAYS_OPTIONS } from '../admin/two-factor'
import { parseCidr } from '../admin/ip-allowlist'
import { normalizeWorkspaceRetention } from '../retention/settings'
import { TRASH_RETENTION_DAYS } from '../history-rules/trash'
import { publishAnnouncement, type Announcement } from './announcements'
import { HANDOVER_ACTIONS } from './handover'
import { TWO_FACTOR_GRACE_DAYS } from './two-factor-requirement'
import { isValidCidr } from './ip-allow-list'
import { POLICY_SCHEMA, parsePolicyPayload } from '../platform-policy/policy'

export type WorkspaceSettingType =
  | 'string'
  | 'locale'
  | 'weekday'
  | 'timezone'
  | 'iana-timezone'
  | 'boolean'
  | 'retention-days'
  | 'currency'
  | 'json'

export interface WorkspaceSettingDef {
  key: string
  type: WorkspaceSettingType
  /** The default a new workspace starts with (WCR-003 reads these). */
  default: unknown
  /** The stated effect (rule 1); a setting without one is not added. */
  effect: string
  /**
   * The plan that unlocks writes, or null when every plan can write (rule 8:
   * a setting the plan gates is shown disabled with the reason, not hidden).
   */
  minPlan: 'free' | 'pro' | null
  /**
   * True when a policy fixes the value and reads its own constant, so no workspace may write it
   * (#3811). The write path refuses it with the reason, and the screens state the value as a fact
   * instead of offering a number that no run reads.
   */
  fixedByPolicy?: boolean
  /**
   * For a `json` setting: the one check the value must pass, returning the refusal text or null.
   * It lives on the definition so the write path and the screen validate the same shape (rule 9),
   * and so a JSON value is never a place where a typo becomes a silent default.
   */
  validate?: (value: unknown) => string | null
}

/** Refuse a policy object that carries a key the policy does not have (a typo must not be stored). */
function unknownPolicyKey(value: object, allowed: readonly string[]): string | null {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) return `unknown field "${key}"`
  }
  return null
}

/**
 * One announcement entry, checked by the publish rule itself so the write path and the screen
 * cannot disagree about what an announcement is (ANC-001 rule 1, ANC-002 rule 4).
 */
function announcementRefusal(entry: unknown): string | null {
  const e = entry as Partial<Announcement> | null
  if (!e || typeof e !== 'object') return 'every entry needs an id, a title, a body and an author'
  if (typeof e.id !== 'string' || e.id.trim() === '') return 'every entry needs an id'
  if (typeof e.publishedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.publishedOn))
    return 'every entry needs publishedOn as YYYY-MM-DD'
  if (
    e.expiresOn !== null &&
    (typeof e.expiresOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.expiresOn))
  )
    return 'expiresOn is either null or YYYY-MM-DD'
  const decision = publishAnnouncement({
    actorIsOwner: true,
    actorId: 'settings-write',
    authorName: typeof e.authorName === 'string' ? e.authorName : '',
    id: e.id,
    title: typeof e.title === 'string' ? e.title : '',
    body: typeof e.body === 'string' ? e.body : '',
    publishedOn: e.publishedOn,
    expiresOn: (e.expiresOn ?? null) as string | null,
    liveAnnouncementId: null,
  })
  return decision.ok ? null : decision.reason
}

export const WORKSPACE_SETTINGS: readonly WorkspaceSettingDef[] = [
  {
    key: 'name',
    type: 'string',
    default: '',
    effect: 'The workspace name shown in the switcher, in invites and on shared links.',
    minPlan: null,
  },
  {
    key: 'defaultLanguage',
    type: 'locale',
    default: 'en',
    effect:
      'The UI language for members who have not chosen their own; a member choice always wins.',
    minPlan: null,
  },
  {
    // The seam a published page reads: whether it may be opened in guest mode, which is a
    // two-hour session that saves nothing on the device and cannot capture (privacy/guest.ts).
    key: 'guestSessions',
    type: 'boolean',
    default: false,
    effect:
      'Whether a published page may be opened in guest mode: a two-hour session that saves nothing on the device and cannot capture. Off when the key is missing, so a workspace whose settings cannot be read refuses guests rather than admitting them.',
    minPlan: null,
  },
  {
    key: 'weekStart',
    type: 'weekday',
    default: 'monday',
    effect: 'The first day of the week in calendars for members without their own choice.',
    minPlan: null,
  },
  {
    // BIL-003 rule 1: the currency is set when the workspace starts billing, and a change after the
    // first invoice is a support action, not a settings toggle. The screen shows it read-only.
    key: 'billingCurrency',
    type: 'currency',
    default: 'USD',
    effect:
      'The one currency this workspace is billed in; every invoice amount is stored in its minor units and the billing screen shows it. Changing it after the first invoice goes through support, because a converted total is not the same total.',
    minPlan: null,
  },
  {
    key: 'billingTimezone',
    type: 'timezone',
    default: 'UTC',
    effect:
      'The timezone future usage windows are counted in; past usage is never moved (USE-002 rule 5).',
    minPlan: null,
  },
  {
    // SEL-001: the seller block a generated invoice prints. Empty fields refuse an issue rather
    // than printing an invalid document (see packages/core/src/billing/seller-identity.ts).
    key: 'billingSellerLegalName',
    type: 'string',
    default: '',
    effect:
      'The legal name the invoice prints in its seller block. An invoice is refused while any seller field is empty, because a document without a seller is not a valid document.',
    minPlan: null,
  },
  {
    key: 'billingSellerAddress',
    type: 'string',
    default: '',
    effect:
      'The registered address printed in the invoice seller block, verbatim and unnormalised.',
    minPlan: null,
  },
  {
    key: 'billingSellerRegistration',
    type: 'string',
    default: '',
    effect:
      'The seller registration or tax identifier printed on the invoice; it is shown as given and never reformatted.',
    minPlan: null,
  },
  {
    key: 'billingSellerContact',
    type: 'string',
    default: '',
    effect:
      'The contact line the invoice prints for the seller, such as an address a buyer can reply to.',
    minPlan: null,
  },
  {
    key: 'defaultTimezone',
    type: 'iana-timezone',
    default: 'UTC',
    effect:
      "The one clock workspace schedules fall back to when they carry no zone of their own; it never overrides a person's own zone and never touches the billing timezone (WTZ-001).",
    minPlan: null,
  },
  {
    key: 'policyPublishing',
    type: 'boolean',
    default: true,
    effect:
      'Whether members may publish forms and sites publicly; anything already public keeps serving and nothing is taken down (C8, policy-switches).',
    minPlan: null,
  },
  {
    key: 'policyExport',
    type: 'boolean',
    default: true,
    effect:
      'Whether members may export workspace content; a member can still export their own data (C8, policy-switches).',
    minPlan: null,
  },
  {
    key: 'policyDuplication',
    type: 'boolean',
    default: true,
    effect:
      'Whether members may duplicate content into another workspace; duplicating inside this workspace still works (C8, policy-switches).',
    minPlan: null,
  },
  {
    key: 'notifyNewMember',
    type: 'boolean',
    default: true,
    effect:
      'Whether owners are told when a new member joins; applies to new members, never overrides a member setting.',
    minPlan: null,
  },
  {
    key: 'retentionTrashDays',
    type: 'retention-days',
    // The purge reads TRASH_RETENTION_DAYS and the restore window is the same number, so this is a
    // fact about the install rather than a preference a workspace sets (#3811).
    default: TRASH_RETENTION_DAYS,
    effect: `Trashed content is deleted ${TRASH_RETENTION_DAYS} days after it was deleted, and a restore is possible only inside that window; the period is fixed and no workspace setting changes it.`,
    minPlan: null,
    fixedByPolicy: true,
  },
  {
    key: 'retentionExportArchivesDays',
    type: 'retention-days',
    default: 30,
    effect:
      'Days an export archive is kept before it is deleted (RET-004); shortening deletes at the next run.',
    minPlan: 'pro',
  },
  {
    key: 'retention.settings',
    type: 'json',
    default: null,
    effect:
      'The workspace retention periods per data kind (RET-001); every kind needs a period or an explicit keep-forever, and shortening one deletes at the next run.',
    minPlan: null,
    validate: (value) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value))
        return '"retention.settings" needs an object with one period per data kind'
      const normalized = normalizeWorkspaceRetention(value as Record<string, unknown>)
      return normalized.ok ? null : normalized.problems.map((problem) => problem.detail).join(' ')
    },
  },
  {
    key: 'admin.backupRuns',
    type: 'json',
    default: [],
    effect:
      'The recent backup run outcomes the operator console reads (BKP-001); written by the backup-run job completion hook, never by hand.',
    minPlan: null,
    validate: (value) => {
      if (!Array.isArray(value)) return '"admin.backupRuns" needs a list of runs'
      for (const run of value) {
        if (
          typeof run !== 'object' ||
          run === null ||
          typeof (run as { id?: unknown }).id !== 'string' ||
          typeof (run as { startedAt?: unknown }).startedAt !== 'string' ||
          !['succeeded', 'failed'].includes(String((run as { outcome?: unknown }).outcome))
        ) {
          return 'every backup run needs an id, a start time and an outcome'
        }
      }
      return null
    },
  },
  {
    key: 'admin.lastDrillAt',
    type: 'json',
    default: null,
    effect:
      'The day the last restore drill ran (BKP-002); the 90-day cadence nudge reads it, and the drill job completion hook writes it.',
    minPlan: null,
    validate: (value) =>
      typeof value === 'string' && Number.isFinite(Date.parse(value))
        ? null
        : '"admin.lastDrillAt" needs a date string',
  },
  {
    key: 'operator.monthsSinceRotationRehearsal',
    type: 'json',
    default: 0,
    effect:
      'Months since the last service-key rotation rehearsal (ENC-173); the operator console shows the rehearsal-due state from it.',
    minPlan: null,
    validate: (value) =>
      typeof value === 'number' && Number.isInteger(value) && value >= 0
        ? null
        : '"operator.monthsSinceRotationRehearsal" needs a whole number of months',
  },
  {
    key: 'auditRetentionDays',
    type: 'retention-days',
    default: 90,
    effect:
      'Days audit events are kept, from 30 to 730; shortening deletes whole days at the next retention run (PRM-041).',
    minPlan: null,
  },
  {
    key: 'auditReads',
    type: 'boolean',
    default: false,
    effect:
      'Whether page reads by members are recorded with principal, page and time only. Owner only; anonymous link reads are never recorded (PRM-039).',
    minPlan: null,
  },
  {
    key: 'auditClientMeta',
    type: 'boolean',
    default: false,
    effect:
      'Whether events also keep a salted hash of the client address and browser. Only hashes are stored (PRM-040 rule 4).',
    minPlan: null,
  },
  {
    key: 'security.twoFactor',
    type: 'json',
    default: { required: false, graceDays: 14 },
    effect:
      'Whether members must hold a second factor, and how long an existing member has before it is enforced; sign-in refuses at the end of the grace window.',
    minPlan: null,
    validate: (value) => {
      const v = value as {
        required?: unknown
        graceDays?: unknown
        graceEndsOn?: unknown
        setBy?: unknown
      } | null
      if (!v || typeof v !== 'object') return '"security.twoFactor" needs { required, graceDays }'
      if (typeof v.required !== 'boolean')
        return '"security.twoFactor" needs required: true or false'
      const stray = unknownPolicyKey(v, ['required', 'graceDays', 'graceEndsOn', 'setBy'])
      if (stray) return `"security.twoFactor" ${stray}`
      // The grace windows are the ones the requirement rule offers, read from that rule rather
      // than restated here (TWN-001 rule 1).
      if (!(TWO_FACTOR_GRACE_DAYS as readonly unknown[]).includes(v.graceDays))
        return `"security.twoFactor" graceDays must be one of ${TWO_FACTOR_GRACE_DAYS_OPTIONS.join(', ')}`
      // Turning it on records the day the grace ends and who set it (TWN-001 rule 3); a workspace
      // that never turned it on carries neither.
      if (v.required === true) {
        if (typeof v.graceEndsOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.graceEndsOn))
          return '"security.twoFactor" needs graceEndsOn as YYYY-MM-DD once it is required'
        if (typeof v.setBy !== 'string' || v.setBy.trim() === '')
          return '"security.twoFactor" needs setBy naming who required it'
      } else {
        if (v.graceEndsOn !== undefined && v.graceEndsOn !== null)
          return '"security.twoFactor" graceEndsOn is only kept while the requirement is on'
        if (v.setBy !== undefined && v.setBy !== null)
          return '"security.twoFactor" setBy is only kept while the requirement is on'
      }
      return null
    },
  },
  {
    key: 'security.sso',
    type: 'json',
    default: { protocol: 'saml', active: false },
    effect:
      'The SSO connection members sign in through, and whether it is live; an inactive connection never redirects anyone.',
    minPlan: 'pro',
    validate: (value) => {
      const v = value as { protocol?: unknown; active?: unknown } | null
      if (!v || typeof v !== 'object') return '"security.sso" needs { protocol, active }'
      if (!(SSO_PROTOCOLS as readonly unknown[]).includes(v.protocol))
        return `"security.sso" protocol must be one of ${SSO_PROTOCOLS.join(', ')}`
      if (typeof v.active !== 'boolean') return '"security.sso" needs active: true or false'
      const stray = unknownPolicyKey(v, ['protocol', 'active'])
      if (stray) return `"security.sso" ${stray}`
      return null
    },
  },
  {
    key: 'security.ipAllowlist',
    type: 'json',
    default: { entries: [] },
    effect:
      'The addresses allowed to reach the workspace; an empty list allows everyone, and an entry that is not a valid CIDR is refused rather than stored.',
    minPlan: 'pro',
    validate: (value) => {
      const v = value as { entries?: unknown } | null
      if (!v || typeof v !== 'object' || !Array.isArray(v.entries))
        return '"security.ipAllowlist" needs { entries: [] }'
      const stray = unknownPolicyKey(v, ['entries'])
      if (stray) return `"security.ipAllowlist" ${stray}`
      const seen = new Set<string>()
      for (const entry of v.entries) {
        // An entry is a network with the label that says whose it is (IPW-001 rule 1). A bare
        // string is still accepted so a workspace that stored one before labels keeps reading.
        const cidr = typeof entry === 'string' ? entry.trim() : (entry as { cidr?: unknown })?.cidr
        if (typeof cidr !== 'string') {
          return `every allow-list entry must be a CIDR string or a { cidr, label } object, not "${String(entry)}"`
        }
        if (!isValidCidr(cidr)) {
          // The device-side parser owns the refusal text, so the screen and the push path name the
          // same problem in the same words.
          const parsed = parseCidr(cidr)
          return `"${cidr}" is not a CIDR address: ${parsed.ok ? 'write it like 203.0.113.0/24' : parsed.reason}`
        }
        if (seen.has(cidr)) return `"${cidr}" is already on the list`
        seen.add(cidr)
        if (typeof entry === 'string') continue
        const label = (entry as { label?: unknown }).label
        if (typeof label !== 'string' || label.trim() === '')
          return 'every network needs a label so it still says whose it is later'
        const strayEntry = unknownPolicyKey(entry as object, ['cidr', 'label'])
        if (strayEntry) return `"security.ipAllowlist" entry ${strayEntry}`
      }
      return null
    },
  },
  {
    key: 'security.session',
    type: 'json',
    default: { maxAgeHours: 168 },
    effect:
      'How long a signed-in session lasts before it must be renewed; 0 means the session ends when the browser closes.',
    minPlan: null,
    validate: (value) => {
      const v = value as { maxAgeHours?: unknown } | null
      if (!v || typeof v !== 'object') return '"security.session" needs { maxAgeHours }'
      const stray = unknownPolicyKey(v, ['maxAgeHours'])
      if (stray) return `"security.session" ${stray}`
      if (!(TIMEOUT_OPTIONS_HOURS as readonly unknown[]).includes(v.maxAgeHours))
        return `"security.session" maxAgeHours must be one of ${TIMEOUT_OPTIONS_HOURS.join(', ')}`
      return null
    },
  },
  {
    key: 'security.passwordPolicy',
    type: 'json',
    default: { minLength: 12, breachCheck: true, reuseHorizon: 5 },
    effect:
      'The rules a member password must pass: minimum length, the breached-password check and how many past passwords cannot be reused.',
    minPlan: null,
    validate: (value) => {
      const v = value as {
        minLength?: unknown
        breachCheck?: unknown
        reuseHorizon?: unknown
      } | null
      if (!v || typeof v !== 'object')
        return '"security.passwordPolicy" needs { minLength, breachCheck, reuseHorizon }'
      for (const rule of POLICY_RULES) {
        if (!(rule.key in v)) return `"security.passwordPolicy" is missing ${rule.key}`
      }
      for (const rule of POLICY_RULES) {
        if (!(rule.key in v)) return `"security.passwordPolicy" is missing ${rule.key}`
      }
      const stray = unknownPolicyKey(
        v,
        POLICY_RULES.map((rule) => rule.key),
      )
      if (stray) return `"security.passwordPolicy" ${stray}`
      if (
        typeof v.minLength !== 'number' ||
        !Number.isInteger(v.minLength) ||
        v.minLength < 8 ||
        v.minLength > 64
      )
        return '"security.passwordPolicy" minLength must be a whole number between 8 and 64'
      if (typeof v.breachCheck !== 'boolean')
        return '"security.passwordPolicy" needs breachCheck: true or false'
      if (
        typeof v.reuseHorizon !== 'number' ||
        !Number.isInteger(v.reuseHorizon) ||
        v.reuseHorizon < 0 ||
        v.reuseHorizon > 24
      )
        return '"security.passwordPolicy" reuseHorizon must be a whole number between 0 and 24'
      return null
    },
  },
  {
    key: 'admin.agreement',
    type: 'json',
    default: { version: 0, acceptedAt: null, acceptedBy: null, acceptedByName: null },
    effect:
      'Which version of the workspace agreement this workspace has accepted, when, and by whom. Version 0 means nothing has been accepted yet.',
    minPlan: null,
    validate: (value) => {
      const v = value as {
        version?: unknown
        acceptedAt?: unknown
        acceptedBy?: unknown
        acceptedByName?: unknown
      } | null
      if (!v || typeof v !== 'object')
        return '"admin.agreement" needs { version, acceptedAt, acceptedBy }'
      const stray = unknownPolicyKey(v, ['version', 'acceptedAt', 'acceptedBy', 'acceptedByName'])
      if (stray) return `"admin.agreement" ${stray}`
      if (v.version === 0) {
        if (v.acceptedAt !== null && v.acceptedAt !== undefined)
          return '"admin.agreement" version 0 means nothing is accepted, so acceptedAt must be null'
        if (v.acceptedBy !== null && v.acceptedBy !== undefined)
          return '"admin.agreement" version 0 means nothing is accepted, so acceptedAt and acceptedBy must be null'
        return null
      }
      if (!AGREEMENT_VERSION_NUMBERS.includes(v.version as number))
        return `"admin.agreement" version must be one of ${AGREEMENT_VERSION_NUMBERS.join(', ')}`
      if (typeof v.acceptedAt !== 'string' || Number.isNaN(Date.parse(v.acceptedAt)))
        return '"admin.agreement" acceptedAt must be an ISO date string'
      if (typeof v.acceptedBy !== 'string' || v.acceptedBy.trim() === '')
        return '"admin.agreement" acceptedBy must name who accepted it'
      // The id alone does not render on the signed copy, so the name is stored beside it.
      if (typeof v.acceptedByName !== 'string' || v.acceptedByName.trim() === '')
        return '"admin.agreement" acceptedByName must hold the accepting member\'s display name'
      return null
    },
  },
  {
    key: 'workspace.announcement',
    type: 'json',
    default: { live: null, record: [] },
    effect:
      'The announcement the owner published to everyone: the one banner that is live now and the record of every earlier one (C8, announcements).',
    minPlan: null,
    validate: (value) => {
      const v = value as { live?: unknown; record?: unknown } | null
      if (!v || typeof v !== 'object' || !Array.isArray(v.record))
        return '"workspace.announcement" needs { live, record }'
      const stray = unknownPolicyKey(v, ['live', 'record'])
      if (stray) return `"workspace.announcement" ${stray}`
      const entries = v.live === null || v.live === undefined ? v.record : [v.live, ...v.record]
      for (const entry of entries) {
        const refused = announcementRefusal(entry)
        if (refused) return `"workspace.announcement" ${refused}`
      }
      return null
    },
  },
  {
    key: 'workspace.handover',
    type: 'json',
    default: { leavingMemberId: null, resolved: {} },
    effect:
      'Whose handover is under way and which items are already resolved, so a partial handover is remembered between visits (C8, handover).',
    minPlan: null,
    validate: (value) => {
      const v = value as { leavingMemberId?: unknown; resolved?: unknown } | null
      if (!v || typeof v !== 'object')
        return '"workspace.handover" needs { leavingMemberId, resolved }'
      const stray = unknownPolicyKey(v, ['leavingMemberId', 'resolved'])
      if (stray) return `"workspace.handover" ${stray}`
      if (
        v.leavingMemberId !== null &&
        (typeof v.leavingMemberId !== 'string' || v.leavingMemberId.trim() === '')
      )
        return '"workspace.handover" leavingMemberId is a member id or null'
      if (!v.resolved || typeof v.resolved !== 'object' || Array.isArray(v.resolved))
        return '"workspace.handover" resolved is a map from item id to its resolution'
      for (const [itemId, resolution] of Object.entries(v.resolved as Record<string, unknown>)) {
        const r = resolution as { action?: unknown; byMemberId?: unknown; at?: unknown } | null
        if (!r || typeof r !== 'object')
          return `"workspace.handover" ${itemId} needs an action, who resolved it and when`
        const actionStray = unknownPolicyKey(r as object, ['action', 'byMemberId', 'at'])
        if (actionStray) return `"workspace.handover" ${itemId} ${actionStray}`
        if (!(HANDOVER_ACTIONS as readonly unknown[]).includes(r.action))
          return `"workspace.handover" ${itemId} action must be one of ${HANDOVER_ACTIONS.join(', ')}`
        if (typeof r.byMemberId !== 'string' || r.byMemberId.trim() === '')
          return `"workspace.handover" ${itemId} needs the member who resolved it`
        if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at)))
          return `"workspace.handover" ${itemId} needs an ISO date for when it was resolved`
      }
      return null
    },
  },
  {
    key: 'managed.policy',
    type: 'json',
    default: {},
    effect:
      'The organization policy this workspace is managed by: the features its code path refuses, the update channel and pause, and the sync rules (C8, managed policy).',
    minPlan: null,
    validate: (value) => {
      const v = value as Record<string, unknown> | null
      if (!v || typeof v !== 'object' || Array.isArray(v))
        return '"managed.policy" needs a map of policy keys'
      // The parser is the one the device applies, so a value the policy would reject at push time
      // is refused at write time too (PLAT-618 rules 1 and 2).
      const parsed = parsePolicyPayload(v)
      if (parsed.rejected.length > 0)
        return `"managed.policy" ${parsed.rejected.join(', ')} ${parsed.rejected.length === 1 ? 'has' : 'have'} the wrong type`
      // Own keys only: a plain `in` test counted an inherited name (`constructor`) as a known policy
      // key, so a caller-supplied key with that name was accepted instead of reported.
      const unknownKeys = Object.keys(v).filter((key) => !Object.hasOwn(POLICY_SCHEMA, key))
      if (unknownKeys.length > 0) return `"managed.policy" has no key ${unknownKeys.join(', ')}`
      const channel = v['update.channel']
      if (channel !== undefined && channel !== 'stable' && channel !== 'beta')
        return '"managed.policy" update.channel is stable or beta'
      return null
    },
  },
] as const

const REGISTRY: ReadonlyMap<string, WorkspaceSettingDef> = new Map(
  WORKSPACE_SETTINGS.map((s) => [s.key, s]),
)

export function workspaceSettingDef(key: string): WorkspaceSettingDef | null {
  return REGISTRY.get(key) ?? null
}

const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

/**
 * Validate a value against its setting's type (rule 10: an invalid value is
 * refused at write time with the field named, never stored and repaired
 * later). Returns the refusal, or null when the value is acceptable.
 */
export function validateSettingValue(key: string, value: unknown): string | null {
  const def = workspaceSettingDef(key)
  if (!def) return `unknown workspace setting "${key}"`
  switch (def.type) {
    case 'string':
      return typeof value === 'string' && value.trim().length > 0
        ? null
        : `"${key}" needs a non-empty string`
    case 'locale':
      return typeof value === 'string' && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(value)
        ? null
        : `"${key}" needs a locale tag like "en" or "ar-EG"`
    case 'weekday':
      return typeof value === 'string' && (WEEKDAYS as readonly string[]).includes(value)
        ? null
        : `"${key}" needs a weekday name`
    case 'timezone':
      if (typeof value !== 'string') return `"${key}" needs an IANA timezone name`
      try {
        new Intl.DateTimeFormat('en', { timeZone: value })
        return null
      } catch {
        return `"${key}" needs an IANA timezone name`
      }
    case 'iana-timezone':
      return isNamedZone(value)
        ? null
        : `"${key}" needs a named IANA timezone like "Africa/Cairo", not an offset`
    case 'boolean':
      return typeof value === 'boolean' ? null : `"${key}" needs true or false`
    case 'currency':
      // A three-letter code the formatter accepts, so a typo is refused at write time rather than
      // stored and printed on an invoice (BIL-003 rule 2).
      if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value))
        return `"${key}" needs a three-letter ISO currency code such as "EGP"`
      try {
        new Intl.NumberFormat('en', { style: 'currency', currency: value })
        return null
      } catch {
        return `"${key}" is not a currency code this build can format`
      }

    case 'json':
      return def.validate ? def.validate(value) : null
    case 'retention-days':
      if (key === 'auditRetentionDays') {
        return typeof value === 'number' && Number.isInteger(value) && value >= 30 && value <= 730
          ? null
          : `"${key}" needs a whole number of days between 30 and 730`
      }
      return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 3650
        ? null
        : `"${key}" needs a whole number of days between 1 and 3650`
  }
}

export interface SettingWriteDecision {
  allowed: boolean
  /** Why a write is refused (unknown key, invalid value, plan gate). */
  reason: string | null
  /**
   * True when the write SHORTENS a retention period (rule 5): the caller must
   * collect a confirmation naming what the next run will delete before it
   * writes. Lengthening never asks.
   */
  needsConfirmation: boolean
}

/**
 * Decide a settings write. `planId` gates `minPlan` settings (rule 8); the
 * reason names the plan needed so the screen can show the setting disabled
 * with that reason rather than hiding it.
 */
export function decideSettingWrite(input: {
  key: string
  value: unknown
  currentValue: unknown
  planId: string
}): SettingWriteDecision {
  const def = workspaceSettingDef(input.key)
  if (!def)
    return {
      allowed: false,
      reason: `unknown workspace setting "${input.key}"`,
      needsConfirmation: false,
    }
  if (def.fixedByPolicy) {
    return {
      allowed: false,
      reason: `"${input.key}" is fixed at ${String(def.default)} days by the deletion policy: the purge and the restore window read that constant, so a workspace value would change nothing`,
      needsConfirmation: false,
    }
  }
  const invalid = validateSettingValue(input.key, input.value)
  if (invalid) return { allowed: false, reason: invalid, needsConfirmation: false }
  if (def.minPlan === 'pro' && input.planId === 'free') {
    return {
      allowed: false,
      reason: `"${input.key}" changes on the pro plan; the workspace is on free`,
      needsConfirmation: false,
    }
  }
  const shortening =
    def.type === 'retention-days' &&
    typeof input.currentValue === 'number' &&
    typeof input.value === 'number' &&
    input.value < input.currentValue
  return { allowed: true, reason: null, needsConfirmation: shortening }
}

/**
 * Resolve one setting for one member (rule 3): the member's own choice wins;
 * the workspace value applies only when the member never chose; the registry
 * default backs both, so a fresh workspace with no rows still reads.
 */
export function resolveWorkspaceSetting<T>(input: {
  key: string
  workspaceValue: T | undefined
  memberValue: T | undefined
}): T {
  if (input.memberValue !== undefined && input.memberValue !== null) return input.memberValue
  if (input.workspaceValue !== undefined && input.workspaceValue !== null)
    return input.workspaceValue
  const def = workspaceSettingDef(input.key)
  if (!def) throw new Error(`resolveWorkspaceSetting: unknown key "${input.key}"`)
  return def.default as T
}
