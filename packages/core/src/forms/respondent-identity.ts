/**
 * One response per respondent (ORP-001/ORP-002, spec 14.118).
 *
 * The honest floor of identity: an account, or a verified email address, and
 * one response per that identity. Nothing here collects an IP address, a
 * fingerprint or a user agent, because the respondent-metadata stance (RRM)
 * refuses them, and "one per device" tricks are off the table by design.
 *
 * Two things this module is careful about. A second attempt reads plainly and
 * carries no copy of the old answers: echoing them at that door would hand them
 * to anyone holding the identity. And the limit's weakness is stated where the
 * setting lives, because a determined person with a second address answers
 * twice and no response-level rule can stop that without collecting what we
 * refuse to collect.
 */
import { sha256Hex } from '../crypto-sync'

/** The three states of the setting. `off` is the default on every form. */
export const ONE_RESPONSE_MODES = ['off', 'account', 'email'] as const
export type OneResponseMode = (typeof ONE_RESPONSE_MODES)[number]

export const DEFAULT_ONE_RESPONSE_MODE: OneResponseMode = 'off'

/** Anything the URL or an old row carries that is not one of the three reads as
 * `off`: a limit nobody chose is a limit that refuses real respondents. */
export function parseOneResponseMode(value: unknown): OneResponseMode {
  const wanted = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return (ONE_RESPONSE_MODES as readonly string[]).includes(wanted)
    ? (wanted as OneResponseMode)
    : DEFAULT_ONE_RESPONSE_MODE
}

/**
 * The identity a mode actually asks for, or null when the mode is off.
 * `account` needs a signed-in account; `email` needs an address the respondent
 * proved they can read.
 */
export function identityKindFor(mode: OneResponseMode): 'account' | 'email' | null {
  return mode === 'account' ? 'account' : mode === 'email' ? 'email' : null
}

/** The normalized identity, so the same person cannot slip past the limit by
 * typing their address with a capital letter. */
export function normalizeIdentity(mode: OneResponseMode, value: string): string {
  const trimmed = (value ?? '').normalize('NFKC').trim()
  return mode === 'email' ? trimmed.toLowerCase() : trimmed
}

/**
 * The key the identity is stored under: a hash of the normalized identity,
 * never the address itself (RRM's stance, and ORP-001's data rule). A leaked
 * table must not be a list of who answered what.
 */
export function identityKey(mode: OneResponseMode, value: string): string {
  return sha256Hex(`${mode}:${normalizeIdentity(mode, value)}`)
}

/** What the submit path should do with a respondent. */
export type IdentityVerdict =
  | { kind: 'accept' }
  | { kind: 'refuse_identity_required'; mode: OneResponseMode }
  | { kind: 'refuse_already_answered'; mode: OneResponseMode }

/**
 * Decide one attempt. The caller passes what it has: the mode, the identity
 * value when the surface gave one, and whether that identity already has a
 * response on this form.
 */
export function identityVerdict(input: {
  mode: OneResponseMode
  /** The account id or the verified address, when the surface gave one. */
  identity?: string | null
  /** True when this form already holds a response for that identity. */
  alreadyAnswered?: boolean
}): IdentityVerdict {
  if (input.mode === 'off') return { kind: 'accept' }
  const value = (input.identity ?? '').trim()
  // No identity means the form cannot keep the promise it states, so the
  // attempt is refused as needing one rather than accepted unrecorded.
  if (value === '') return { kind: 'refuse_identity_required', mode: input.mode }
  if (input.alreadyAnswered === true) return { kind: 'refuse_already_answered', mode: input.mode }
  return { kind: 'accept' }
}

/**
 * Which refusal a second attempt hears when the form is also closed. The
 * form's state is the more general fact, so it wins (rule 4): a respondent
 * who arrives after the close should hear that the form is closed, not that
 * they personally already answered it.
 */
export function refusalOrder(input: {
  closed: boolean
  alreadyAnswered: boolean
}): 'closed' | 'already_answered' | null {
  if (input.closed) return 'closed'
  if (input.alreadyAnswered) return 'already_answered'
  return null
}

/** The second-attempt page's own state: the fact, and nothing else. There is
 * deliberately no field here that could carry an old answer (rule 2). */
export interface SecondAttemptPage {
  kind: 'already_answered'
  /** The mode, so the page can say which strength the owner chose. */
  mode: OneResponseMode
}

export function secondAttemptPage(mode: OneResponseMode): SecondAttemptPage {
  return { kind: 'already_answered', mode }
}

/** The catalog keys for the setting's label and its stated weakness (ORP-002
 * rule 3: the help text is present with the setting, not buried in a doc). */
export const ONE_RESPONSE_COPY_KEYS = {
  label: 'l7.forms.oneResponse.label',
  off: 'l7.forms.oneResponse.off',
  account: 'l7.forms.oneResponse.account',
  email: 'l7.forms.oneResponse.email',
  help: 'l7.forms.oneResponse.help',
  alreadyAnswered: 'l7.forms.oneResponse.already',
} as const
