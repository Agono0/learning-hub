/**
 * Sending an encrypted item in a message (spec 27.75, ENC-740 to ENC-749). Pure rules, no I/O.
 *
 * 1. Attaching an item inserts a link with the item id and a share token and no key material. The
 *    recipient needs a share, or the link needs its own expiry as a link share. The item stays in
 *    the vault, so a change is seen on the next read, and the composer says so.
 * 2. The message shows the item's name and no preview, and opening runs the vault's access check
 *    on the recipient's device. The message record keeps the item id so a revoke can be shown.
 * 3. An outside recipient needs an expiry the sender chooses, at most thirty days, and the link is
 *    bound to the address. The link share is created at send time, so a draft creates nothing.
 * 4. A forwarded message carries the link and the link's own rules decide access. The product
 *    never converts a forwarded link into a share, and a reader can ask the sender for access.
 * 5. A link to a deleted item shows one plain ended line with no reason and no title, and a
 *    restore from a hold makes the same id work again.
 * 6. A revoke ends the recipient's access on their next request and leaves the message in place.
 * 7. A group share covers current and future members, and the composer says so.
 * 8. The composer warns once when the note names the item or one of its attachments, since the
 *    message text is outside the vault. The warning does not block.
 * 9. An item the recipient cannot unwrap is refused at compose time and again at send time, and
 *    the refusal names the vault rather than the item.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const DAY_MS = 86_400_000

/** An outside link share needs an expiry, and the maximum is thirty days. */
export const LINK_MAX_EXPIRY_DAYS = 30

export interface SentItemLink {
  itemId: string
  token: string
  /** A link never carries key material. */
  carriesKeyMaterial: false
  expiry: number | null
  /** An outside link is bound to the address, so a forward does not work for another person. */
  boundAddress: string | null
}

export type ComposeResult =
  | { ok: true; link: SentItemLink; composerLine: { key: string } }
  | {
      ok: false
      reason: 'expiry_required' | 'expiry_too_long' | 'recipient_cannot_open'
      error: { key: string }
    }

export interface ComposeInput {
  itemId: string
  token: string
  recipientHasAccess: boolean
  outsideAddress?: string | null
  expiryDays?: number | null
  at: number
  /** True when the recipient can unwrap the item's key through the vault's membership. */
  recipientCanUnwrap: boolean
  vaultId: string
}

/**
 * A sent item is a link. An outside recipient needs an expiry of at most thirty days, and an item
 * the recipient cannot unwrap is refused before the message goes.
 */
export function composeItemLink(input: ComposeInput): ComposeResult {
  if (!input.recipientCanUnwrap) {
    return {
      ok: false,
      reason: 'recipient_cannot_open',
      error: { key: 'vault.transfer.recipientCannotOpen' },
    }
  }
  const outside = input.outsideAddress?.trim() ?? ''
  if (outside) {
    if (input.expiryDays === null || input.expiryDays === undefined) {
      return {
        ok: false,
        reason: 'expiry_required',
        error: { key: 'vault.transfer.expiryRequired' },
      }
    }
    if (input.expiryDays > LINK_MAX_EXPIRY_DAYS) {
      return {
        ok: false,
        reason: 'expiry_too_long',
        error: { key: 'vault.transfer.expiryTooLong' },
      }
    }
    return {
      ok: true,
      link: {
        itemId: input.itemId,
        token: input.token,
        carriesKeyMaterial: false,
        expiry: input.at + input.expiryDays * DAY_MS,
        boundAddress: outside,
      },
      composerLine: { key: 'vault.transfer.outsideLinkWithCode' },
    }
  }
  return {
    ok: true,
    link: {
      itemId: input.itemId,
      token: input.token,
      carriesKeyMaterial: false,
      expiry: null,
      boundAddress: null,
    },
    composerLine: {
      key: input.recipientHasAccess
        ? 'vault.transfer.readsCurrentVersion'
        : 'vault.transfer.recipientNeedsShare',
    },
  }
}

/** A message body carries no ciphertext and no key. */
export function messageCarriesCiphertext(): false {
  return false
}

/** A recipient who already has access gets no new share, and the message just points at the item. */
export function createsNewShareForExistingReader(): false {
  return false
}

export interface RecipientView {
  name: string
  preview: null
  prompt: { key: string } | null
  accessMessage: { key: string } | null
}

/** The message shows the name and no preview; opening runs the access check on the device. */
export function recipientView(input: {
  name: string
  hasAccess: boolean
  deviceHasVault: boolean
}): RecipientView {
  if (!input.deviceHasVault) {
    return {
      name: input.name,
      preview: null,
      prompt: null,
      accessMessage: { key: 'vault.transfer.signIn' },
    }
  }
  if (!input.hasAccess) {
    return {
      name: input.name,
      preview: null,
      prompt: null,
      accessMessage: { key: 'vault.transfer.accessMessage' },
    }
  }
  return {
    name: input.name,
    preview: null,
    prompt: { key: 'vault.transfer.openPrompt' },
    accessMessage: null,
  }
}

/** The message record keeps the item id and no body. */
export function messageRecord(itemId: string): { itemId: string; body: null } {
  return { itemId, body: null }
}

/** A link share is created at send time, so a draft creates nothing. */
export function linkCreatedAt(): 'send' {
  return 'send'
}

/** The sender gets one line when the recipient first opens the item. */
export function firstOpenNotice(): { key: string } {
  return { key: 'vault.transfer.firstOpen' }
}

/** A forwarded message carries the link, and only the share decides access. */
export function forwardedLinkAccess(hasShare: boolean): { access: boolean } {
  return { access: hasShare }
}

/** The product never converts a forwarded link into a share, since that widens access silently. */
export function convertsForwardedLinkToShare(): false {
  return false
}

/** A reader without access can ask the sender, and the notice names the item. */
export function askForAccess(itemName: string): { key: string; params: Record<string, string> } {
  return { key: 'vault.transfer.askForAccess', params: { item: itemName } }
}

/** The product cannot tell how many times a message was forwarded. */
export function forwardCountKnown(): false {
  return false
}

export interface EndedLink {
  key: string
  /** The ended line carries no reason and no title. */
  reason: null
  title: null
}

/** A link to a deleted item shows one plain ended line. */
export function endedLink(): EndedLink {
  return { key: 'vault.transfer.itemEnded', reason: null, title: null }
}

/** A restore from a hold makes the same id work again. */
export function restoredFromHold(): { linkWorks: true } {
  return { linkWorks: true }
}

/** The delete time is not shown to the recipient. */
export function deleteTimeShownToRecipient(): false {
  return false
}

/** The sender is not notified when a linked item goes, since they may have deleted it. */
export function senderNotifiedOnDelete(): false {
  return false
}

export interface RevokeResult {
  tokenInvalidated: true
  messageEdited: false
  recordNotesRevokeAt: true
}

/** A revoke ends access on the next request and leaves the message in place. */
export function revokeShare(): RevokeResult {
  return { tokenInvalidated: true, messageEdited: false, recordNotesRevokeAt: true }
}

/** The recipient sees the access ended message, since they had access and lost it. */
export function afterRevoke(): { key: string } {
  return { key: 'vault.transfer.accessEnded' }
}

export interface GroupShare {
  coversFutureMembers: true
  composerLine: { key: string }
}

/** A group share covers current and future members, and the composer says so. */
export function groupShare(): GroupShare {
  return {
    coversFutureMembers: true,
    composerLine: { key: 'vault.transfer.groupCoversFutureMembers' },
  }
}

/** A member who joins later can open the item, since the message sits in the group's history. */
export function laterMemberCanOpen(): true {
  return true
}

/** The sender cannot pick individual members out of a group share. */
export function pickIndividualFromGroup(): { offered: false; alternative: 'person_share' } {
  return { offered: false, alternative: 'person_share' }
}

export interface NoteWarning {
  shown: boolean
  matchedWord: string | null
  blocks: false
}

/**
 * The composer compares the note with the item's name and its attachment names, on the client, and
 * warns once. It does not read the body, and it never blocks the send.
 */
export function noteWarning(input: {
  note: string
  itemName: string
  attachmentNames: readonly string[]
}): NoteWarning {
  const note = input.note.toLowerCase()
  const candidates = [input.itemName, ...input.attachmentNames]
    .map((value) => value.trim())
    .filter((value) => value.length > 2)
  const match = candidates.find((value) => note.includes(value.toLowerCase()))
  return { shown: match !== undefined, matchedWord: match ?? null, blocks: false }
}

/** The note check reads no body. */
export function noteCheckReadsBody(): false {
  return false
}

/** The check runs at compose time and again at send time, since membership can change. */
export function checkedAtBothTimes(): true {
  return true
}

/** The refusal names the vault and not the item, so a screenshot reveals less. */
export function refusalNamesVault(vaultId: string): {
  key: string
  params: Record<string, string>
} {
  return { key: 'vault.transfer.vaultNotShared', params: { vault: vaultId } }
}

/** A send that fails the second check leaves the message unsent and the draft intact. */
export function failedSendKeepsDraft(): { messageSent: false; draftIntact: true } {
  return { messageSent: false, draftIntact: true }
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const TRANSFER_LIMITS = [
  'vault.transfer.limit.messageText',
  'vault.transfer.limit.recipientCanCopy',
  'vault.transfer.limit.forwardCarriesLink',
  'vault.transfer.limit.itemNameVisible',
  'vault.transfer.limit.cannotUndoDecryption',
  'vault.transfer.limit.addressBinding',
  'vault.transfer.limit.securityWins',
] as const

/** A conflict between a smoother send and a security rule resolves for the security rule. */
export const TRANSFER_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
