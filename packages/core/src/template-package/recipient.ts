/**
 * Recipient levels for a shared template (spec 49, VTB-435).
 *
 * A level says what the person who receives a template may do with it:
 *   view     open and try it read-only; nothing is installed
 *   install  get a copy that receives the creator's updates
 *   remix    install, and (only when the creator turns remix on) copy the document into
 *            their own drafts and publish a changed version with credit
 *
 * Link channels never grant more than install. Invite channels carry the level inside the token,
 * and the level is signed with the channel secret, so editing the text of a token cannot raise it.
 * Rotating the channel secret refuses every token issued before the rotation.
 *
 * Pure rules only: no storage, no network.
 */
import { constantTimeEqual, hmacSha256, toBase64Url, utf8 } from '../crypto-sync'
import type { Licence } from './licence'

export const RECIPIENT_LEVELS = ['view', 'install', 'remix'] as const
export type RecipientLevel = (typeof RECIPIENT_LEVELS)[number]

export type RecipientAction = 'view' | 'install' | 'remix'
export type ChannelKind = 'link' | 'invite'

/** Remix is off unless the creator turns it on for the channel (VTB-435 rule 2). */
export const REMIX_DEFAULT_ON = false

/** Same minimum as the existing invite secret (`MIN_INVITE_SECRET_LENGTH` in share-channels/engine.ts). */
export const LEVELED_MIN_SECRET_LENGTH = 8

export const LEVELED_TOKEN_PREFIX = 'lh3.'
/** `lh3.<one-letter level>.<22 url-safe characters>`. The `lh2.` format is unchanged. */
export const LEVELED_TOKEN_FORMAT = /^lh3\.([vir])\.[A-Za-z0-9_-]{22}$/

const LEVEL_CODE: Record<RecipientLevel, string> = { view: 'v', install: 'i', remix: 'r' }
const CODE_LEVEL: Record<string, RecipientLevel> = { v: 'view', i: 'install', r: 'remix' }

/** True when a recipient at `level` may do `action`. Remix also needs the creator's remix setting. */
export function levelAllows(
  level: RecipientLevel,
  action: RecipientAction,
  remixOn: boolean = REMIX_DEFAULT_ON,
): boolean {
  if (action === 'view') return true
  if (action === 'install') return level === 'install' || level === 'remix'
  return level === 'remix' && remixOn
}

/** A link channel never gives more than install. An invite channel keeps the token's level. */
export function clampToChannel(kind: ChannelKind, level: RecipientLevel): RecipientLevel {
  return kind === 'link' && level === 'remix' ? 'install' : level
}

/** Issue an invite token for one level. Throws when the secret is too short. */
export function issueLeveledInviteToken(
  channelId: string,
  inviteSecret: string,
  level: RecipientLevel,
): string {
  if (inviteSecret.length < LEVELED_MIN_SECRET_LENGTH) {
    throw new Error(`invite secret must be at least ${LEVELED_MIN_SECRET_LENGTH} characters`)
  }
  const mac = hmacSha256(utf8(inviteSecret), utf8(`lh-invite/v3:${channelId}:${level}`))
  return LEVELED_TOKEN_PREFIX + LEVEL_CODE[level] + '.' + toBase64Url(mac.slice(0, 16))
}

/**
 * The level a token grants, or null when the token is malformed, is not an `lh3.` token, or was
 * not signed with this channel secret (for example, issued before a secret rotation).
 */
export function verifyLeveledInviteToken(
  channelId: string,
  inviteSecret: string,
  token: string,
): RecipientLevel | null {
  if (inviteSecret.length < LEVELED_MIN_SECRET_LENGTH) return null
  const text = token.trim()
  if (!LEVELED_TOKEN_FORMAT.test(text)) return null
  const level = CODE_LEVEL[text.charAt(LEVELED_TOKEN_PREFIX.length)]
  if (!level) return null
  const expected = issueLeveledInviteToken(channelId, inviteSecret, level)
  return constantTimeEqual(expected, text) ? level : null
}

export interface RemixCredit {
  /** Handle of the creator of the original template. */
  creatorHandle: string
  /** The original licence, shown with the credit line (VTB-440 rule 1). */
  licence: Licence | null
}

/**
 * The credit a remixed template must keep, or null when remixing is not allowed for this
 * recipient. Remix is refused unless the level is `remix` and the creator turned remix on.
 */
export function remixCredit(input: {
  level: RecipientLevel
  remixOn: boolean
  creatorHandle: string
  licence: Licence | null
}): RemixCredit | null {
  if (!levelAllows(input.level, 'remix', input.remixOn)) return null
  return { creatorHandle: input.creatorHandle, licence: input.licence }
}
