/**
 * Sharing one search result with someone (spec 09 COL-434).
 *
 * What leaves the sender is a link to the PAGE AT THE MATCHING BLOCK, never to the query (rule 1).
 * A query link would hand the recipient a different result set under the sender's words; a block
 * anchor hands them the one thing the sender meant, and the page decides the rest. The builder here
 * takes no query parameter at all, so a caller cannot accidentally put one in.
 *
 * Access is decided when the recipient OPENS the link, not when it is sent (rule 2). Nothing in this
 * module looks at the recipient at send time: `shareTarget` is pure on the page and the sender's own
 * share permission, and `shareOpenView` is the open-time answer, given the evidence the page has at
 * that moment. That is also why a sender is told about a failure afterwards (rule 4): the link is
 * already out, and the only useful thing left is to say the recipient could not open it.
 *
 * A page the sender may read but may not share has no share action at all (rule 5) — the action is
 * hidden rather than disabled, because a disabled button invites a support question about a
 * permission the sender cannot change from there.
 *
 * A recipient without access sees the workspace name and a request-access action (rule 3), which is
 * the ordinary invite request from COL-193 and not an override of anything.
 */
import { sanitizeFileName } from '../export/filename'

export interface ShareTargetInput {
  pageId: string
  /** The matching block, or null for a whole-page result. */
  blockId: string | null
  /** The sender may share this page. False hides the action entirely (rule 5). */
  canShare: boolean
}

export type ShareTarget =
  | { hidden: true }
  | {
      hidden: false
      /** The page at the block: `/pages/<pageId>#<blockId>`. Never a query link (rule 1). */
      path: string
      /** The page's own name, for the sender's notice and for the clipboard label. */
      fileName: string
    }

/** The share target for a result row, or nothing at all when the page cannot be shared. */
export function shareTarget(input: ShareTargetInput): ShareTarget {
  if (!input.canShare) return { hidden: true }
  const path =
    input.blockId !== null
      ? `/pages/${encodeURIComponent(input.pageId)}#${encodeURIComponent(input.blockId)}`
      : `/pages/${encodeURIComponent(input.pageId)}`
  return { hidden: false, path, fileName: `result ${input.pageId}` }
}

export type ShareOpenState = 'opens' | 'needs-access' | 'gone'

export interface ShareOpenView {
  state: ShareOpenState
  messageKey: string
  /** Named only when the recipient may see the workspace but not the page (rule 3). */
  workspaceName: string | null
  /** True when the workspace allows an invite request, which is COL-193's ordinary request. */
  requestAccess: boolean
}

export interface ShareOpenEvidence {
  /** The recipient may read the page right now. This is the OPEN-time answer (rule 2). */
  canRead: boolean
  /** The page still exists. A deleted page is not an access question. */
  pageExists: boolean
  /** The workspace the link points into, for the message a blocked recipient sees. */
  workspaceName: string
  /** Whether that workspace lets a reader ask for access. */
  workspaceAllowsRequest: boolean
}

/**
 * What the recipient sees when the link opens.
 *
 * `gone` and `needs-access` are deliberately different here, unlike a shared result link: this
 * person was handed the link by someone inside the workspace, so naming the workspace tells them
 * who to ask. The page's title is never named — the recipient has not read it.
 */
export function shareOpenView(evidence: ShareOpenEvidence): ShareOpenView {
  if (evidence.canRead) {
    return {
      state: 'opens',
      messageKey: 'collab.search.share.open',
      workspaceName: null,
      requestAccess: false,
    }
  }
  if (!evidence.pageExists) {
    return {
      state: 'gone',
      messageKey: 'collab.search.share.gone',
      workspaceName: null,
      requestAccess: false,
    }
  }
  return {
    state: 'needs-access',
    messageKey: 'collab.search.share.needs-access',
    workspaceName: evidence.workspaceName,
    requestAccess: evidence.workspaceAllowsRequest,
  }
}

export interface SenderNotice {
  /** False when the recipient opened it: nobody needs to be told about a link that worked. */
  notify: boolean
  messageKey: string
}

/** The sender's notice, after the fact: the link is out, so the only news is whether it opened. */
export function senderNotice(outcome: ShareOpenView, recipientName: string): SenderNotice {
  if (outcome.state === 'opens') {
    return { notify: false, messageKey: 'collab.search.share.opened' }
  }
  return {
    notify: true,
    messageKey:
      outcome.state === 'gone'
        ? 'collab.search.share.sender-gone'
        : 'collab.search.share.sender-blocked',
  }
}

/** A clipboard label that names the page without carrying a path into a chat message. */
export function shareLabel(pageTitle: string): string {
  return sanitizeFileName(pageTitle, { fallbackBase: 'shared result', maxChars: 60 }).name
}
