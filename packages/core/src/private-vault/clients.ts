/**
 * Every client, and what each one can actually do (ENC-330 to ENC-339). Pure policy: the
 * client table, the security matrix, the refusals, the version bounds and the local-state
 * list. Each is derived from one constant, so a client cannot claim a capability it does
 * not implement, and the table the person reads is the table the code holds. Reason and
 * feature codes are handed to the UI, which owns the English and Arabic wording.
 */

const ok = <T>(value: T): Verdict<T> => ({ ok: true, value })
const no = <T = never>(denial: ClientDenial): Verdict<T> => ({ ok: false, denial })

/** The typed reasons a client step is refused. The caller maps each to its own message. */
export type ClientDenial =
  | 'operation_unsupported'
  | 'local_state_forbidden'
  | 'envelope_too_new'
  | 'client_version_refused'
  | 'extension_key_out_of_scope'

export type Verdict<T> = { ok: true; value: T } | { ok: false; denial: ClientDenial }

// ---------------------------------------------------------------------------------------
// The client table (ENC-330)
// ---------------------------------------------------------------------------------------

export type VaultClient = 'browser' | 'native' | 'cli' | 'extension'

/** ENC-330 rule 1: the four clients, in the order the table shows them. */
export const VAULT_CLIENTS: readonly VaultClient[] = ['browser', 'native', 'cli', 'extension']

/**
 * How long a client may hold the unwrapped key. `memory` is the session, `command` is one
 * CLI invocation (ENC-335 rule 1), and `activated-tab` is one person-initiated action on a
 * tab the person activated the extension on (ENC-336 rule 2).
 */
export type KeyHolding = 'memory' | 'command' | 'activated-tab'

export type VaultOperation = 'read' | 'write' | 'capture' | 'export' | 'share' | 'rotate'

export interface ClientCapability {
  client: VaultClient
  /** ENC-330 rule 2 to 4: declared per client, never inferred. */
  holdsKey: KeyHolding
  showsContent: boolean
  /** ENC-330 rule 5: the operations column, and the only source of it. */
  operations: readonly VaultOperation[]
  /** ENC-333: a client without secure storage refuses to persist a key. */
  secureStorage: boolean
  /** ENC-333 rule 3: a client that cannot block capture says so first. */
  controlsCapture: boolean
  /** ENC-333 rule 4: a time-dependent operation needs a second clock source. */
  secondClock: boolean
  /** ENC-333 rule 2: the verified badge needs chain verification. */
  verifiesChain: boolean
}

const READ_WRITE: readonly VaultOperation[] = [
  'read',
  'write',
  'capture',
  'export',
  'share',
  'rotate',
]

export const CLIENT_CAPABILITIES: Readonly<Record<VaultClient, ClientCapability>> = {
  browser: {
    client: 'browser',
    holdsKey: 'memory',
    showsContent: true,
    operations: READ_WRITE,
    secureStorage: true,
    controlsCapture: false,
    secondClock: false,
    verifiesChain: true,
  },
  native: {
    client: 'native',
    holdsKey: 'memory',
    showsContent: true,
    operations: READ_WRITE,
    secureStorage: true,
    controlsCapture: true,
    secondClock: true,
    verifiesChain: true,
  },
  cli: {
    client: 'cli',
    holdsKey: 'command',
    showsContent: false,
    operations: ['read', 'write', 'export', 'rotate'],
    secureStorage: false,
    controlsCapture: false,
    secondClock: false,
    verifiesChain: true,
  },
  extension: {
    client: 'extension',
    holdsKey: 'activated-tab',
    showsContent: false,
    operations: ['capture'],
    secureStorage: true,
    controlsCapture: false,
    secondClock: false,
    verifiesChain: false,
  },
}

/** The table as rows, built from the constant so it cannot drift from it (rule 5). */
export function clientTable(): ClientCapability[] {
  return VAULT_CLIENTS.map((client) => CLIENT_CAPABILITIES[client])
}

/** May this client perform this operation? An undeclared operation is refused, not tried. */
export function mayPerform(client: VaultClient, operation: VaultOperation): Verdict<true> {
  return CLIENT_CAPABILITIES[client].operations.includes(operation)
    ? ok(true)
    : no('operation_unsupported')
}

// ---------------------------------------------------------------------------------------
// Security features are not per client (ENC-332)
// ---------------------------------------------------------------------------------------

export type SecurityFeature =
  | 'app_lock'
  | 'screenshot_blocking'
  | 'clipboard_notice'
  | 'chain_verification'
  | 'rotation_prompts'

/** ENC-332 rule 1: the five features the matrix must answer for, on every client. */
export const SECURITY_FEATURES: readonly SecurityFeature[] = [
  'app_lock',
  'screenshot_blocking',
  'clipboard_notice',
  'chain_verification',
  'rotation_prompts',
]

/** Why a feature is absent. The UI turns each code into its own sentence (rule 3). */
export type AbsenceReason =
  | 'no_session_to_lock'
  | 'no_screenshot_control'
  | 'no_clipboard_control'
  | 'no_render_surface'
  | 'no_own_unlock'
  | 'no_background_worker'

/** Present, or absent with a reason. There is no third state (rule 2). */
export type SecurityCell = { present: true } | { present: false; reason: AbsenceReason }

const present: SecurityCell = { present: true }
const absent = (reason: AbsenceReason): SecurityCell => ({ present: false, reason })

export const CLIENT_SECURITY_MATRIX: Readonly<
  Record<VaultClient, Readonly<Record<SecurityFeature, SecurityCell>>>
> = {
  browser: {
    app_lock: present,
    screenshot_blocking: absent('no_screenshot_control'),
    clipboard_notice: present,
    chain_verification: present,
    rotation_prompts: present,
  },
  native: {
    app_lock: present,
    screenshot_blocking: present,
    clipboard_notice: present,
    chain_verification: present,
    rotation_prompts: present,
  },
  cli: {
    app_lock: absent('no_session_to_lock'),
    screenshot_blocking: absent('no_screenshot_control'),
    clipboard_notice: absent('no_clipboard_control'),
    chain_verification: present,
    rotation_prompts: present,
  },
  extension: {
    app_lock: absent('no_session_to_lock'),
    screenshot_blocking: absent('no_screenshot_control'),
    clipboard_notice: absent('no_clipboard_control'),
    chain_verification: absent('no_render_surface'),
    rotation_prompts: absent('no_own_unlock'),
  },
}

export function securityCell(client: VaultClient, feature: SecurityFeature): SecurityCell {
  return CLIENT_SECURITY_MATRIX[client][feature]
}

export interface MatrixRow {
  client: VaultClient
  feature: SecurityFeature
  cell: SecurityCell
}

/** One row per client per feature, so a missing row is a bug rather than a gap (rule 5). */
export function matrixRows(): MatrixRow[] {
  const rows: MatrixRow[] = []
  for (const client of VAULT_CLIENTS)
    for (const feature of SECURITY_FEATURES)
      rows.push({ client, feature, cell: securityCell(client, feature) })
  return rows
}

/** What a person on this client must be told before relying on a feature (rule 3). */
export function absentFeatures(
  client: VaultClient,
): { feature: SecurityFeature; reason: AbsenceReason }[] {
  const out: { feature: SecurityFeature; reason: AbsenceReason }[] = []
  for (const feature of SECURITY_FEATURES) {
    const cell = securityCell(client, feature)
    if (!cell.present) out.push({ feature, reason: cell.reason })
  }
  return out
}

// ---------------------------------------------------------------------------------------
// What a degraded client must refuse (ENC-333), and who can do it instead
// ---------------------------------------------------------------------------------------

export type ClientRefusalCode =
  | 'no_secure_storage'
  | 'verification_unavailable'
  | 'capture_uncontrolled'
  | 'time_unavailable'
  | 'envelope_too_new'
  | 'client_version_refused'

/** The capability a refusal is about, or null when the answer is "update the client". */
export type RefusalCapability =
  'secureStorage' | 'controlsCapture' | 'secondClock' | 'verifiesChain'

const REFUSAL_CAPABILITY: Readonly<Record<ClientRefusalCode, RefusalCapability | null>> = {
  no_secure_storage: 'secureStorage',
  verification_unavailable: 'verifiesChain',
  capture_uncontrolled: 'controlsCapture',
  time_unavailable: 'secondClock',
  envelope_too_new: null,
  client_version_refused: null,
}

export interface ClientRefusal {
  code: ClientRefusalCode
  /** The capability the client lacks; null when no client can fix it. */
  missing: RefusalCapability | null
  /** Clients that do have the capability, so the person has somewhere to go (rule 5). */
  alternatives: VaultClient[]
  /** True when the only fix is a newer build, not another client. */
  needsUpdate: boolean
}

/** Clients that declare this capability, in table order. */
export function clientsWith(capability: RefusalCapability): VaultClient[] {
  return VAULT_CLIENTS.filter((client) => CLIENT_CAPABILITIES[client][capability])
}

/**
 * The refusal a client shows. A refusal names the missing capability and the clients that
 * have it, and nothing here offers a weaker path (rules 1 to 5).
 */
export function refusalFor(code: ClientRefusalCode, client: VaultClient): ClientRefusal {
  const missing = REFUSAL_CAPABILITY[code]
  return {
    code,
    missing,
    alternatives: missing ? clientsWith(missing).filter((c) => c !== client) : [],
    needsUpdate: missing === null,
  }
}

/** The verified badge is withheld rather than shown on trust (rule 2). */
export function showsVerifiedBadge(client: VaultClient): boolean {
  return CLIENT_CAPABILITIES[client].verifiesChain
}

/** ENC-333 rule 3: the capture notice is shown once per session, not on every record. */
export function captureNoticeDue(client: VaultClient, alreadyShownThisSession: boolean): boolean {
  return !CLIENT_CAPABILITIES[client].controlsCapture && !alreadyShownThisSession
}

// ---------------------------------------------------------------------------------------
// Version skew between clients (ENC-334, ENC-337)
// ---------------------------------------------------------------------------------------

/** ENC-334 rule 4: a client this many versions behind is refused at sign-in (proposal). */
export const MAX_VERSIONS_BEHIND = 2

/** ENC-337 rule 4: the refusal is a 426 with a link to the download. */
export const CLIENT_VERSION_REFUSED_STATUS = 426

/** ENC-337 rule 1: the minimum per client, raised only for a security fix. */
export const MIN_CLIENT_VERSIONS: Readonly<Record<VaultClient, string>> = {
  browser: '1.0.0',
  native: '1.0.0',
  cli: '1.0.0',
  extension: '1.0.0',
}

/**
 * An older client refuses a newer envelope by name instead of guessing (rule 1). The
 * client's supported envelope version is passed in; nothing here reads a stored value.
 */
export function canReadEnvelope(
  supportsEnvelopeVersion: number,
  envelopeVersion: number,
): Verdict<true> {
  return envelopeVersion <= supportsEnvelopeVersion ? ok(true) : no('envelope_too_new')
}

/** A newer client never downgrades its write for an older peer (rule 2). */
export function writesCurrentEnvelope(
  supportsEnvelopeVersion: number,
  currentVersion: number,
): boolean {
  return supportsEnvelopeVersion >= currentVersion
}

function parseVersion(version: string): [number, number, number] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim())
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/** -1, 0 or 1; an unparseable version sorts below everything, so it is refused, not trusted. */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const pa = parseVersion(a)
  const pb = parseVersion(b)
  if (pa === null && pb === null) return 0
  if (pa === null) return -1
  if (pb === null) return 1
  for (let i = 0; i < 3; i++) {
    if (pa[i]! !== pb[i]!) return pa[i]! < pb[i]! ? -1 : 1
  }
  return 0
}

/** ENC-337 rules 2 and 3: below the minimum is refused at sign-in and on the next request. */
export function meetsMinimumVersion(client: VaultClient, version: string): Verdict<true> {
  return compareVersions(version, MIN_CLIENT_VERSIONS[client]) >= 0
    ? ok(true)
    : no('client_version_refused')
}

/** ENC-334 rule 4: how far behind a client may be, in major.minor.patch terms. */
export function skewWithinBound(clientVersion: string, currentVersion: string): Verdict<true> {
  if (compareVersions(clientVersion, currentVersion) >= 0) return ok(true)
  const [cm, cmin] = parseVersion(clientVersion) ?? [0, 0, 0]
  const [nm, nmin] = parseVersion(currentVersion) ?? [0, 0, 0]
  const behind = (nm - cm) * 100 + (nmin - cmin)
  return behind < MAX_VERSIONS_BEHIND ? ok(true) : no('client_version_refused')
}

// ---------------------------------------------------------------------------------------
// The CLI (ENC-335)
// ---------------------------------------------------------------------------------------

/** ENC-335 rule 4: the exit code when the chain does not verify and no override was given. */
export const CLI_CHAIN_REFUSED_EXIT = 3

export interface CliVerificationResult {
  exitCode: number
  /** The audit action written when the person overrode a failed verification, else null. */
  audit: 'cli.chain_override' | null
  /** True when the command may continue. */
  proceeds: boolean
}

/** A failed chain verification stops the command unless the person passes the override. */
export function cliVerification(verified: boolean, override: boolean): CliVerificationResult {
  if (verified) return { exitCode: 0, audit: null, proceeds: true }
  if (override) return { exitCode: 0, audit: 'cli.chain_override', proceeds: true }
  return { exitCode: CLI_CHAIN_REFUSED_EXIT, audit: null, proceeds: false }
}

/** ENC-335 rule 2: nothing the CLI persists may be one of these, in a file or the environment. */
export const CLI_NEVER_PERSISTS = ['vault-key', 'passphrase', 'recovery-key'] as const

// ---------------------------------------------------------------------------------------
// The browser extension (ENC-336)
// ---------------------------------------------------------------------------------------

export interface ExtensionKeyRequest {
  /** The person clicked the extension on this tab. */
  personInitiated: boolean
  /** The tab the person activated it on. */
  tabActivated: boolean
  /** The call comes from the background worker rather than the popup. */
  backgroundWorker: boolean
}

/** ENC-336 rules 2 and 3: the key is available only during a person-initiated tab action. */
export function extensionMayReadKey(req: ExtensionKeyRequest): Verdict<true> {
  if (req.backgroundWorker) return no('extension_key_out_of_scope')
  if (!req.personInitiated || !req.tabActivated) return no('extension_key_out_of_scope')
  return ok(true)
}

/** ENC-336 rule 5: the extension never unlocks on its own; it asks for an unlocked session. */
export function extensionMayUnlock(): false {
  return false
}

/** ENC-336 rule 4: a capture goes through the app's encryption path, never its own. */
export const EXTENSION_CAPTURE_PATH = 'app-encryption-path'

// ---------------------------------------------------------------------------------------
// What a client may keep locally (ENC-338)
// ---------------------------------------------------------------------------------------

export type LocalStateKind =
  | 'device-key-handle'
  | 'unlock-record'
  | 'encrypted-database'
  | 'encrypted-index'
  | 'chain-file'
  | 'ui-preferences'
  | 'plaintext-record'
  | 'unwrapped-vault-key'
  | 'passphrase'
  | 'plaintext-search-history'

/** ENC-338 rule 1: the six things a client may keep. */
export const CLIENT_LOCAL_STATE_ALLOWED: readonly LocalStateKind[] = [
  'device-key-handle',
  'unlock-record',
  'encrypted-database',
  'encrypted-index',
  'chain-file',
  'ui-preferences',
]

/** ENC-338 rule 2: the four things no client keeps. */
export const CLIENT_LOCAL_STATE_FORBIDDEN: readonly LocalStateKind[] = [
  'plaintext-record',
  'unwrapped-vault-key',
  'passphrase',
  'plaintext-search-history',
]

/** Anything not on the allowed list is refused, so a new kind cannot slip in unnamed. */
export function mayKeepLocally(kind: LocalStateKind | string): Verdict<true> {
  return (CLIENT_LOCAL_STATE_ALLOWED as readonly string[]).includes(kind)
    ? ok(true)
    : no('local_state_forbidden')
}

/**
 * ENC-338 rule 3: a temporary plaintext file exists only for a plaintext export the person
 * asked for, and the warning names the path before the write starts.
 */
export function plaintextFileAllowed(requestedPlaintextExport: boolean): Verdict<true> {
  return requestedPlaintextExport ? ok(true) : no('local_state_forbidden')
}

export function exportWarningRequired(requestedPlaintextExport: boolean): boolean {
  return requestedPlaintextExport
}

/** ENC-338 rule 4: a client that keeps extra state declares it with a reason. */
export function extraStateDeclared(reason: string | null | undefined): Verdict<true> {
  return typeof reason === 'string' && reason.trim().length > 0
    ? ok(true)
    : no('local_state_forbidden')
}

// ---------------------------------------------------------------------------------------
// What parity cannot promise (ENC-339)
// ---------------------------------------------------------------------------------------

export type ParityLimit =
  | 'intent-not-build'
  | 'platform-drift'
  | 'device-compromise'
  | 'parity-is-not-strength'
  | 'untested-is-a-claim'

/** ENC-339 rule 6: the five limits the page shows under the table. */
export const PARITY_LIMITS: readonly ParityLimit[] = [
  'intent-not-build',
  'platform-drift',
  'device-compromise',
  'parity-is-not-strength',
  'untested-is-a-claim',
]

/** ENC-339 rule 5: a feature without a test is a claim, so the table says so. */
export function featureIsClaim(tested: boolean): boolean {
  return !tested
}
