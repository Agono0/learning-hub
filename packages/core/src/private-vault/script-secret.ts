/**
 * Script secrets in the vault (spec 27.100, ENC-990 to ENC-999). Pure rules with no I/O.
 *
 * 1. A script's secret is an ordinary item owned by a person. The product offers no machine
 *    credential, so a script cannot unlock a vault on its own, and no vault action accepts a
 *    service credential.
 * 2. A person unlocks the vault and hands the value over by their own action.
 * 3. The item carries a consumer note naming each job and its host, so a rotation can find
 *    every consumer, and a rotation age applies like a group secret (ENC-944).
 * 4. A secret pasted into a config file, a container image or a build log is a plain copy on
 *    a disk the vault cannot reach. The help names the host's own secret store where there is
 *    one, and the product never writes a config file itself.
 * 5. A failed rotation keeps the old value, names the service in one line and no error text
 *    from it, and marks the item as needing attention until a rotation succeeds.
 * 6. An ended contractor grant, a person leaving, and the rotation age all mark a rotation as
 *    due. The service change comes first and the vault copy follows.
 * 7. The shape rule is chosen from a short list and checked on the client before encryption.
 * 8. The note is readable without an unlock, the value needs the vault key, and the list shows
 *    the note's first line only.
 * 9. There is no bulk export of a vault, since a bulk file is every secret in one unprotected
 *    place. The one value copy path is the handoff.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export interface ScriptConsumer {
  /** The job's name, as a person would recognise it. */
  name: string
  /** The host, cluster or platform the job runs on. */
  host: string
}

/** The places a secret leaves the vault as a plain copy. All three are named in the help. */
export const SCRIPT_SECRET_LEAK_PLACES = ['config_file', 'container_image', 'build_log'] as const

export type ScriptSecretLeakPlace = (typeof SCRIPT_SECRET_LEAK_PLACES)[number]

/** Fields that would let a script authenticate to the vault on its own. None may be accepted. */
export const SERVICE_CREDENTIAL_FIELDS = [
  'serviceToken',
  'serviceAccountKey',
  'machineKey',
  'clientSecret',
] as const

/** Actions that would move a whole vault out as one file. There are none, by design. */
export const BULK_EXPORT_ACTIONS: readonly string[] = []

/** Rotation age for a script secret, shared with the group secret rule (ENC-944). */
export const SCRIPT_ROTATION_AGE_DAYS = 90

export const DAY_MS = 86_400_000

/**
 * True when a route or action would accept a service credential. Callers pass the field names
 * their surface accepts; a script secret's surface must answer false.
 */
export function acceptsServiceCredential(fields: readonly string[]): boolean {
  return fields.some((field) => (SERVICE_CREDENTIAL_FIELDS as readonly string[]).includes(field))
}

/** True when the surface offers a bulk export of the vault. */
export function hasBulkExport(actions: readonly string[]): boolean {
  return actions.some((action) => BULK_EXPORT_ACTIONS.includes(action))
}

/**
 * A script cannot unlock the vault, so the handoff always has a person in it. Returned as one
 * object so a screen cannot pick half of the rule.
 */
export const SCRIPT_HANDOFF = {
  personUnlocksFirst: true,
  scriptCannotUnlock: true,
  /** The copy path (ENC-890) is the only handoff. */
  copyPath: 'one_value_at_a_time',
} as const

export interface ShapeRule {
  id: string
  /** Inclusive. */
  minLength: number
  maxLength: number
  /** Every character of the value must appear here. */
  charset: string
}

const HEX = '0123456789abcdef'
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/='
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** A short list, not free text. A service that changes its shape is the person's to re-pick. */
export const SHAPE_RULES: readonly ShapeRule[] = [
  { id: 'hex_32', minLength: 32, maxLength: 32, charset: HEX },
  { id: 'hex_64', minLength: 64, maxLength: 64, charset: HEX },
  { id: 'base64_32_64', minLength: 32, maxLength: 64, charset: BASE64 },
  { id: 'uuid', minLength: 36, maxLength: 36, charset: `${HEX}-` },
  { id: 'jwt', minLength: 40, maxLength: 4096, charset: `${BASE64URL}.` },
  { id: 'alnum_16_128', minLength: 16, maxLength: 128, charset: `${HEX}${HEX.toUpperCase()}` },
]

export function shapeRule(id: string): ShapeRule | null {
  return SHAPE_RULES.find((rule) => rule.id === id) ?? null
}

export type ShapeFailure = 'unknown_rule' | 'too_short' | 'too_long' | 'bad_character'

export type ShapeCheck = { ok: true } | { ok: false; rule: string; reason: ShapeFailure }

/**
 * The client side check that catches a truncated paste. It runs before the value is encrypted
 * (ENC-530), never calls the service, and cannot tell a wrong secret of the right shape from a
 * right one.
 */
export function checkShape(ruleId: string, value: string): ShapeCheck {
  const rule = shapeRule(ruleId)
  if (!rule) return { ok: false, rule: ruleId, reason: 'unknown_rule' }
  if (value.length < rule.minLength) return { ok: false, rule: rule.id, reason: 'too_short' }
  if (value.length > rule.maxLength) return { ok: false, rule: rule.id, reason: 'too_long' }
  for (const char of value) {
    if (!rule.charset.includes(char)) return { ok: false, rule: rule.id, reason: 'bad_character' }
  }
  return { ok: true }
}

/** The line a field shows so a person sees what the rule expects. */
export function shapeRuleHint(
  ruleId: string,
): { key: string; params: Record<string, string | number> } | null {
  const rule = shapeRule(ruleId)
  if (!rule) return null
  return {
    key: 'vault.scriptSecret.shapeRule',
    params: { rule: rule.id, min: rule.minLength, max: rule.maxLength },
  }
}

export type ConsumerNoteResult =
  | { ok: true; note: string; consumers: ScriptConsumer[] }
  | {
      ok: false
      error: 'no_consumers' | 'missing_name' | 'missing_host' | 'duplicate' | 'too_long'
    }

export const CONSUMER_NOTE_MAX = 400

/**
 * The consumer note: every job's name and host, which is what a rotation needs to reach the
 * people who must update their own copies.
 */
export function consumerNote(consumers: readonly ScriptConsumer[]): ConsumerNoteResult {
  if (consumers.length === 0) return { ok: false, error: 'no_consumers' }
  const seen = new Set<string>()
  const parts: string[] = []
  for (const consumer of consumers) {
    const name = consumer.name.trim()
    const host = consumer.host.trim()
    if (!name) return { ok: false, error: 'missing_name' }
    if (!host) return { ok: false, error: 'missing_host' }
    const key = `${name.toLowerCase()}@${host.toLowerCase()}`
    if (seen.has(key)) return { ok: false, error: 'duplicate' }
    seen.add(key)
    parts.push(`${name} @ ${host}`)
  }
  const note = parts.join('; ')
  if (note.length > CONSUMER_NOTE_MAX) return { ok: false, error: 'too_long' }
  return {
    ok: true,
    note,
    consumers: consumers.map((c) => ({ name: c.name.trim(), host: c.host.trim() })),
  }
}

/** The list shows the note's first line only, so a person finds the consumer without opening it. */
export function listLine(note: string): string {
  const line = note.split('\n')[0] ?? ''
  return line.length > 120 ? `${line.slice(0, 117)}...` : line
}

export type ScriptDueReason =
  'rotation_age' | 'contractor_grant_ended' | 'person_left' | 'rotation_failed'

export interface ScriptSecretState {
  consumers: ScriptConsumer[]
  /** Epoch ms of the last successful rotation, or null when it never rotated. */
  lastRotatedAt: number | null
  /** Set when a contractor's grant carries an end date (PRM-1060). */
  contractorGrantEndsAt: number | null
  /** Contractors and leavers who had the value stay listed until a rotation lands. */
  formerConsumers: string[]
  dueReasons: ScriptDueReason[]
  needsAttention: boolean
}

export function initialScriptSecret(consumers: readonly ScriptConsumer[]): ScriptSecretState {
  return {
    consumers: consumers.map((c) => ({ name: c.name, host: c.host })),
    lastRotatedAt: null,
    contractorGrantEndsAt: null,
    formerConsumers: [],
    dueReasons: [],
    needsAttention: false,
  }
}

function withReason(state: ScriptSecretState, reason: ScriptDueReason): ScriptSecretState {
  if (state.dueReasons.includes(reason)) return state
  return { ...state, dueReasons: [...state.dueReasons, reason] }
}

/** The moment the rotation age is reached, or null when the item never rotated. */
export function rotationDueAt(state: ScriptSecretState): number | null {
  if (state.lastRotatedAt === null) return null
  return state.lastRotatedAt + SCRIPT_ROTATION_AGE_DAYS * DAY_MS
}

export function isRotationDue(state: ScriptSecretState, now: number): boolean {
  const dueAt = rotationDueAt(state)
  if (dueAt !== null && now >= dueAt) return true
  return state.dueReasons.length > 0
}

/** The age mark is computed, not stored, so a clock change cannot hide it. */
export function applyAge(state: ScriptSecretState, now: number): ScriptSecretState {
  const dueAt = rotationDueAt(state)
  if (dueAt !== null && now >= dueAt) return withReason(state, 'rotation_age')
  return state
}

/**
 * An ended contractor grant marks a rotation due. The grant's end stops the grant; it does not
 * unlearn the value, so the service rotation is the real remedy.
 */
export function contractorGrantEnded(state: ScriptSecretState, at: number): ScriptSecretState {
  if (state.contractorGrantEndsAt === null || at < state.contractorGrantEndsAt) return state
  return withReason(state, 'contractor_grant_ended')
}

/**
 * A person leaving the workspace loses their wrap (PRM-993) and the item marks a rotation due,
 * naming the consumers from the note.
 */
export function personLeft(state: ScriptSecretState, person: string): ScriptSecretState {
  const name = person.trim()
  const formerConsumers =
    name && !state.formerConsumers.includes(name)
      ? [...state.formerConsumers, name]
      : state.formerConsumers
  return withReason({ ...state, formerConsumers }, 'person_left')
}

/** The consumers who need the new value, which is the checklist a person works through. */
export function rotationChecklist(state: ScriptSecretState): ScriptConsumer[] {
  return state.consumers.map((c) => ({ name: c.name, host: c.host }))
}

/** Two activity lines for a leaver: the removal, then the rotation. */
export function leaverActivity(person: string): { key: string; params: Record<string, string> }[] {
  return [
    { key: 'vault.scriptSecret.activity.memberRemoved', params: { person } },
    { key: 'vault.scriptSecret.activity.rotationStarted', params: { person } },
  ]
}

export type RotationOutcome = { ok: true; at: number } | { ok: false; service: string }

export interface RotationResult {
  state: ScriptSecretState
  /** One line naming the service and carrying no error text from it. */
  line: { key: string; params: Record<string, string> } | null
  keptOldValue: boolean
}

/**
 * A successful rotation clears the due marks and the attention mark. A failure keeps the old
 * value and marks the item as needing attention, which only a later success clears.
 */
export function applyRotation(state: ScriptSecretState, outcome: RotationOutcome): RotationResult {
  if (outcome.ok) {
    return {
      state: { ...state, lastRotatedAt: outcome.at, dueReasons: [], needsAttention: false },
      line: { key: 'vault.scriptSecret.rotationDone', params: {} },
      keptOldValue: false,
    }
  }
  return {
    state: withReason({ ...state, needsAttention: true }, 'rotation_failed'),
    line: { key: 'vault.scriptSecret.rotationFailed', params: { service: outcome.service.trim() } },
    keptOldValue: true,
  }
}

/** Shown in the item list while the item needs attention. A dismissal does not clear it. */
export function attentionLine(state: ScriptSecretState): { key: string } | null {
  return state.needsAttention ? { key: 'vault.scriptSecret.needsAttention' } : null
}

/** The rotation is due line, with the consumers a person must update. */
export function rotationDueLine(
  state: ScriptSecretState,
): { key: string; params: Record<string, string> } | null {
  if (!state.needsAttention && state.dueReasons.length === 0) return null
  return {
    key: 'vault.scriptSecret.rotationDue',
    params: { consumers: state.consumers.map((c) => `${c.name} @ ${c.host}`).join('; ') },
  }
}

/**
 * The help for a secret a person pastes into a config file. The three places are the whole
 * answer, and the host's own secret store is the alternative where it has one.
 */
export const COPY_HELP = {
  places: SCRIPT_SECRET_LEAK_PLACES,
  hostStoreAlternative: true,
  writesConfigFile: false,
  registryReachable: false,
  copyEventRecorded: true,
} as const

export const COPY_HELP_KEYS = [
  'vault.scriptSecret.help.configFile',
  'vault.scriptSecret.help.containerImage',
  'vault.scriptSecret.help.buildLog',
  'vault.scriptSecret.help.hostStore',
  'vault.scriptSecret.help.registry',
  'vault.scriptSecret.help.environment',
] as const

export interface ExportRefusal {
  allowed: false
  reason: 'bulk_export_is_a_plain_file'
  nextStep: 'copy_one_value'
}

/** There is no export of a vault for a script. The refusal names the one value path instead. */
export function requestBulkExport(): ExportRefusal {
  return { allowed: false, reason: 'bulk_export_is_a_plain_file', nextStep: 'copy_one_value' }
}

/** An item's text copy is allowed for one item (ENC-897); a vault-wide file is not. */
export function canCopyOneItem(itemId: string): boolean {
  return itemId.trim().length > 0
}

/** The note is metadata and is protected like the item; the list line is its only exposure. */
export const NOTE_VISIBILITY = {
  readableWithoutUnlock: true,
  valueNeedsVaultKey: true,
  listShowsOneLine: true,
  encryptedWithItem: true,
} as const

/** A person with the item grant and no unlock sees this offer instead of the value. */
export function unlockOffer(): { key: string } {
  return { key: 'vault.scriptSecret.unlockToRead' }
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const SCRIPT_SECRET_LIMITS = [
  'vault.scriptSecret.limit.personInTheLoop',
  'vault.scriptSecret.limit.plainCopy',
  'vault.scriptSecret.limit.noServiceCheck',
  'vault.scriptSecret.limit.cannotVerifyConsumers',
  'vault.scriptSecret.limit.noServiceRotation',
  'vault.scriptSecret.limit.noExport',
  'vault.scriptSecret.limit.securityWins',
] as const

/** A conflict between automation convenience and a security rule resolves for the security rule. */
export const SCRIPT_SECRET_CONFLICT_RULE = {
  resolvesFor: 'security',
  recordedAs: 'decision',
} as const
