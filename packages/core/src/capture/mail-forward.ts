/**
 * Forwarded mail keeps its original sender and date (spec 17.04, EML-003).
 *
 * Detection reads the forwarded header block when the client wrote one, and the quoted lines
 * otherwise. The original sender is stored as text and never turned into a contact unless the person
 * says so, tracking pixels are stripped before storage, remote images are not fetched, and a chain
 * deeper than five levels is flattened with a note.
 */

export const FORWARD_MAX_DEPTH = 5

export interface ForwardInfo {
  originalSender: string | null
  originalDate: string | null
  depth: number
}

const HEADER_SENDER = /^\s*(?:from|من)\s*:\s*(.+)$/im
const HEADER_DATE = /^\s*(?:date|sent|التاريخ)\s*:\s*(.+)$/im
const QUOTED_SENDER = /^\s*>\s*(?:from|من)\s*:\s*(.+)$/im
const QUOTED_DATE = /^\s*>\s*(?:date|sent|التاريخ)\s*:\s*(.+)$/im

/** The header block first, the quoted lines second (rule 1). */
export function parseForward(body: string): ForwardInfo {
  const headerSender = HEADER_SENDER.exec(body)
  const quotedSender = QUOTED_SENDER.exec(body)
  const headerDate = HEADER_DATE.exec(body)
  const quotedDate = QUOTED_DATE.exec(body)
  return {
    originalSender: (headerSender?.[1] ?? quotedSender?.[1] ?? '').trim() || null,
    originalDate: (headerDate?.[1] ?? quotedDate?.[1] ?? '').trim() || null,
    depth: countDepth(body),
  }
}

/** How many quoted or forwarded levels the body carries. */
export function countDepth(body: string): number {
  const quoted = body.split('\n').filter((line) => line.trimStart().startsWith('>')).length
  const headers = (body.match(/^\s*(?:from|من)\s*:/gim) ?? []).length
  return Math.max(quoted > 0 ? 1 : 0, headers)
}

/** The original sender is stored as text, not a contact, until the person confirms (rule 2). */
export function originalSenderValue(
  sender: string | null,
  confirmed: boolean,
): {
  text: string | null
  contactLink: string | null
} {
  if (sender === null) return { text: null, contactLink: null }
  return { text: sender, contactLink: confirmed ? sender : null }
}

/** Tracking pixels are stripped and remote images are not fetched (rule 3). */
export function stripTracking(html: string): { html: string; stripped: number; fetchedRemote: 0 } {
  let stripped = 0
  const next = html.replace(/<img\b[^>]*>/gi, (tag) => {
    const isPixel = /(width|height)\s*=\s*["']?1["']?/i.test(tag) || /track|pixel|beacon/i.test(tag)
    if (isPixel) {
      stripped += 1
      return ''
    }
    return tag
  })
  return { html: next, stripped, fetchedRemote: 0 }
}

/** A chain deeper than five levels is flattened with a note (rule 4). */
export function flattenChain(info: ForwardInfo): {
  depth: number
  flattened: boolean
  note: string | null
} {
  if (info.depth <= FORWARD_MAX_DEPTH) return { depth: info.depth, flattened: false, note: null }
  return { depth: FORWARD_MAX_DEPTH, flattened: true, note: 'capture.mail.forwardFlattened' }
}

/** The original date is stored as a date property in the person's calendar setting (rule 5). */
export function originalDateProperty(
  info: ForwardInfo,
  calendar: 'gregorian' | 'hijri',
): { property: 'date'; value: string | null; calendar: string } {
  return { property: 'date', value: info.originalDate, calendar }
}
