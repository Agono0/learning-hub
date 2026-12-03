/**
 * WFD-008: the email edge cases that break intake. Spec 17.12 places this file at
 * `packages/core/src/ingest/email-rules.ts`, but `packages/core/src/ingest.ts` already exists, so a
 * sibling directory of that name would shadow the module; it lives in `capture/` instead.
 *
 * One forwarded thread is one item with its history stored apart, an HTML-only body goes through the
 * converter with its loss report, a duplicate message id is one item, an empty body with attachments
 * is a parent with children, and remote images are not fetched by default (spec 17.12).
 */
export interface EmailInput {
  messageId: string
  subject: string
  bodyText: string
  bodyHtml: string | null
  quotedHistory: string
  attachments: readonly { name: string; mimeType: string }[]
  remoteImages: number
  sizeBytes: number
  maxBytes: number
  hasUnsubscribeFooter: boolean
  signatureOnly: boolean
  plainText: boolean
}

export type EmailVerdict =
  | {
      action: 'item'
      body: string
      history: string | null
      children: number
      remoteImagesBlocked: number
    }
  | { action: 'refuse'; reason: 'too_large' | 'signature_only' }

/** Rules 1, 2, 3, 6, 7 and 9: the body rules in one pass. */
export function classifyEmail(
  input: EmailInput,
  convert: (html: string) => { text: string; lossReport: string[] },
): EmailVerdict {
  if (input.sizeBytes > input.maxBytes) return { action: 'refuse', reason: 'too_large' }
  if (input.signatureOnly && input.attachments.length === 0) {
    return { action: 'refuse', reason: 'signature_only' }
  }
  const body = input.plainText
    ? input.bodyText
    : input.bodyText !== ''
      ? input.bodyText
      : input.bodyHtml !== null
        ? convert(input.bodyHtml).text
        : ''
  const withoutFooter = input.hasUnsubscribeFooter ? stripFooter(body) : body
  return {
    action: 'item',
    body: withoutFooter.trim(),
    history: input.quotedHistory === '' ? null : input.quotedHistory,
    children: input.attachments.length,
    remoteImagesBlocked: input.remoteImages,
  }
}

/** Rule 7: a clearly separated unsubscribe footer is dropped from the body, not from the snapshot. */
export function stripFooter(body: string): string {
  const lines = body.split('\n')
  const markers = ['unsubscribe', 'manage preferences', 'إلغاء الاشتراك']
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].toLowerCase()
    if (markers.some((marker) => line.includes(marker))) {
      return lines.slice(0, index).join('\n').replace(/\n+$/, '')
    }
  }
  return body
}

/** Rule 4: an empty body with attachments becomes one parent item and one child per attachment. */
export function attachmentSplit(input: EmailInput): {
  parentItem: boolean
  children: { name: string; mimeType: string }[]
} {
  const emptyBody = input.bodyText.trim() === '' && input.bodyHtml === null
  return {
    parentItem: input.attachments.length > 0,
    children: emptyBody ? input.attachments.map((file) => ({ ...file })) : [],
  }
}

/** Rule 5: the message id is the key, so a duplicate delivery makes one item. */
export function duplicateDelivery(
  seen: readonly string[],
  messageId: string,
): {
  duplicate: boolean
  itemsCreated: 0 | 1
} {
  const duplicate = seen.includes(messageId)
  return { duplicate, itemsCreated: duplicate ? 0 : 1 }
}

/** Rule 8: an oversized email is refused and the sender is told nothing. */
export function oversizeResponse(): { accept: false; replyToSender: false; reason: 'too_large' } {
  return { accept: false, replyToSender: false, reason: 'too_large' }
}

/** Rule 6: remote images stay unfetched until the user asks, and the count is shown. */
export function remoteImageState(blocked: number): {
  fetched: 0
  blocked: number
  action: 'load_remote_images'
} {
  return { fetched: 0, blocked, action: 'load_remote_images' }
}
