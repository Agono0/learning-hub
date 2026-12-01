/**
 * What a captured mail becomes (spec 17.04, EML-002).
 *
 * The subject is trimmed at 200 characters with the full subject kept in a property, an HTML body
 * goes through the same sanitize path as a clip, an inline `cid:` image is extracted and re-linked,
 * an attachment over 25 MB or past 50 MB in total is dropped with a note naming it, and a type we do
 * not preview is stored with a warning instead of vanishing.
 */

export const MAIL_SUBJECT_MAX = 200
export const MAIL_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024
export const MAIL_ATTACHMENTS_TOTAL_BYTES = 50 * 1024 * 1024
export const MAIL_PREVIEWABLE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'application/pdf',
  'text/plain',
]

export interface MailAttachment {
  name: string
  mimeType: string
  byteSize: number
  contentId: string | null
}

export interface MailMessage {
  subject: string
  html: string | null
  text: string | null
  attachments: MailAttachment[]
}

/** A subject over 200 characters is trimmed with an ellipsis, and the full one is kept (rule 5). */
export function mapSubject(subject: string): { title: string; fullSubject: string | null } {
  const clean = subject.trim()
  if (clean.length <= MAIL_SUBJECT_MAX) return { title: clean, fullSubject: null }
  return { title: `${clean.slice(0, MAIL_SUBJECT_MAX - 1)}…`, fullSubject: clean }
}

/** Inline images referenced by `cid:` are extracted and the body is re-linked (rule 2). */
export function extractInlineImages(
  html: string,
  attachments: MailAttachment[],
): { html: string; inline: MailAttachment[]; remaining: MailAttachment[] } {
  const inline = attachments.filter((item) => item.contentId !== null)
  const remaining = attachments.filter((item) => item.contentId === null)
  let next = html
  for (const item of inline) {
    const cid = item.contentId ?? ''
    next = next.split(`cid:${cid}`).join(`attachment:${item.name}`)
  }
  return { html: next, inline, remaining }
}

/** Attachments past either limit are dropped, and the note names them (rule 3). */
export function keepAttachments(attachments: MailAttachment[]): {
  kept: MailAttachment[]
  dropped: MailAttachment[]
  note: string | null
} {
  const kept: MailAttachment[] = []
  const dropped: MailAttachment[] = []
  let total = 0
  for (const item of attachments) {
    if (
      item.byteSize > MAIL_ATTACHMENT_MAX_BYTES ||
      total + item.byteSize > MAIL_ATTACHMENTS_TOTAL_BYTES
    ) {
      dropped.push(item)
      continue
    }
    total += item.byteSize
    kept.push(item)
  }
  return {
    kept,
    dropped,
    note: dropped.length === 0 ? null : 'capture.mail.attachmentsDropped',
  }
}

/** A type we do not preview is stored anyway, with a warning (rule 4). */
export function previewable(mimeType: string): { preview: boolean; warning: string | null } {
  if (MAIL_PREVIEWABLE_TYPES.includes(mimeType.toLowerCase()))
    return { preview: true, warning: null }
  return { preview: false, warning: 'capture.mail.notPreviewable' }
}

/** An empty body still creates the item, with the title and a mark saying the body was empty (rule 6). */
export function emptyBodyMark(mail: MailMessage): { empty: boolean; note: string | null } {
  const text = (mail.text ?? '').trim()
  const html = (mail.html ?? '').replace(/<[^>]*>/g, '').trim()
  if (text.length === 0 && html.length === 0) return { empty: true, note: 'capture.mail.emptyBody' }
  return { empty: false, note: null }
}

/**
 * The mapping plan: what the item gets, and which sanitize path the body takes. The sanitize rules
 * themselves live in the clip path; this returns the choice so the caller uses one implementation.
 */
export function mapMail(mail: MailMessage): {
  title: string
  fullSubject: string | null
  bodyKind: 'html' | 'text'
  sanitize: 'clip'
  linkDetection: boolean
} {
  const { title, fullSubject } = mapSubject(mail.subject)
  const hasHtml = mail.html !== null && mail.html.trim().length > 0
  return {
    title,
    fullSubject,
    bodyKind: hasHtml ? 'html' : 'text',
    sanitize: 'clip',
    linkDetection: !hasHtml,
  }
}
