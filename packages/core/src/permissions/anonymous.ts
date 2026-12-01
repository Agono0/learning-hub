/**
 * The anonymous principal (spec 11 PRM-100).
 *
 * A visitor holding a share link is a principal with exactly the capability the link
 * grants and nothing else: read, and read plus comment only when the visitor is
 * signed in (rule 1). It can never list siblings, open the workspace, or resolve a
 * page the token does not name (rule 2), and a comment from an anonymous visitor is
 * refused with a sign-in prompt instead of an anonymous comment box (rule 3).
 *
 * The refusals are one shape on purpose: unknown, revoked, expired and trashed all
 * answer the same way, so the answer cannot be used to learn that a page exists
 * (rule 5).
 */

export type ShareLinkRole = 'viewer' | 'commenter'
export type AnonymousCapability = 'page.read' | 'page.comment'

/** Rule 1: the capability set is the link's role, plus comment only for a signed-in visitor. */
export function anonymousCapabilities(input: {
  linkRole: ShareLinkRole
  signedIn: boolean
}): AnonymousCapability[] {
  const caps: AnonymousCapability[] = ['page.read']
  if (input.signedIn && input.linkRole === 'commenter') caps.push('page.comment')
  return caps
}

export type ShareReadDecision =
  | { ok: true; capabilities: AnonymousCapability[] }
  // Rule 5: one refusal for every way a token can fail to name a live page.
  | { ok: false; refusal: 'not_found' }

export function decideShareRead(input: {
  linkActive: boolean
  pageExists: boolean
  pageTrashed: boolean
  linkRole: ShareLinkRole
  signedIn: boolean
}): ShareReadDecision {
  if (!input.linkActive || !input.pageExists || input.pageTrashed) {
    return { ok: false, refusal: 'not_found' }
  }
  return {
    ok: true,
    capabilities: anonymousCapabilities({ linkRole: input.linkRole, signedIn: input.signedIn }),
  }
}

export type ShareCommentDecision =
  { ok: true } | { ok: false; reason: string; promptKey: 'share.comment.signIn' }

/** Rule 3: commenting needs a signed-in principal; the UI offers sign-in instead. */
export function decideShareComment(input: { signedIn: boolean }): ShareCommentDecision {
  if (input.signedIn) return { ok: true }
  return {
    ok: false,
    reason: 'commenting needs a signed-in account; sign in to comment on this page',
    promptKey: 'share.comment.signIn',
  }
}

/**
 * Rule 4: reads are rate limited per token and per address bucket, so one leaked link
 * cannot be turned into a scrape and one address cannot hammer every link.
 */
export function shareRateLimitKeys(
  tokenHash: string,
  address: string,
): { tokenKey: string; addressKey: string } {
  return { tokenKey: `share:token:${tokenHash}`, addressKey: `share:addr:${address}` }
}

export const SHARE_READ_LIMIT_PER_MINUTE = 60

export function checkShareReadLimit(input: { count: number; limit?: number }): {
  ok: boolean
  remaining: number
  retryAfterSeconds: number
} {
  const limit = input.limit ?? SHARE_READ_LIMIT_PER_MINUTE
  const remaining = Math.max(0, limit - input.count)
  return { ok: input.count < limit, remaining, retryAfterSeconds: 60 }
}

/**
 * Rule 6: an anonymous read never writes `updated_at` and never joins a presence
 * channel. The reader route writes one sampled `last_used_at` instead, at most once
 * per window, so a busy link does not turn reads into writes.
 */
export const SHARE_LAST_USED_SAMPLE_MS = 5 * 60 * 1000

export function shouldSampleLastUsed(lastUsedAtMs: number | null, nowMs: number): boolean {
  if (lastUsedAtMs === null) return true
  return nowMs - lastUsedAtMs >= SHARE_LAST_USED_SAMPLE_MS
}

/** Languages the reader renders right to left, so the page's own direction is never guessed. */
const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi'])

/** PRM-100 UI note: the reader sets `dir` from the page's content language, not the visitor's. */
export function shareReaderDirection(language: string | null | undefined): 'ltr' | 'rtl' {
  const base = (language ?? '').trim().toLowerCase().split(/[-_]/)[0] ?? ''
  return RTL_LANGUAGES.has(base) ? 'rtl' : 'ltr'
}

/**
 * The reader shows the page as text, not as an editor. Blocks arrive as the stored JSON array;
 * this pulls the readable strings out of them in order so the reader can render them without
 * shipping the editor, and anything unrecognised is skipped rather than shown as `[object]`.
 */
export function shareBlocksToText(blocks: unknown): string[] {
  if (!Array.isArray(blocks)) return []
  const out: string[] = []
  const visit = (node: unknown): void => {
    if (typeof node === 'string') {
      if (node.trim()) out.push(node.trim())
      return
    }
    if (Array.isArray(node)) {
      for (const child of node) visit(child)
      return
    }
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>
      for (const key of ['text', 'content', 'caption', 'title', 'label']) {
        const value = record[key]
        if (typeof value === 'string' && value.trim()) out.push(value.trim())
      }
      if (Array.isArray(record.children)) visit(record.children)
      if (Array.isArray(record.content)) visit(record.content)
    }
  }
  visit(blocks)
  return out
}
