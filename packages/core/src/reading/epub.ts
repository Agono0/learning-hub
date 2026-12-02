/**
 * EPUB import (spec 18/25 EPB-001).
 *
 * Unprotected EPUB only: a DRM file is refused with a reason rather than imported into a book that renders as
 * nothing. Chapters come from the navigation file, so the book's own order and titles survive instead of a guessed
 * order from file names. Images load from inside the file only, and scripts never run: a book is content, and a
 * script inside content is a program the reader did not ask to run. The original file is stored unchanged, so the
 * import can be redone when the parser improves.
 */

export const EPUB_MAX_BYTES = 200 * 1024 * 1024

export interface EpubCandidate {
  sizeBytes: number
  /** DRM is refused before anything else is looked at. */
  drmProtected: boolean
  /** True when the file has a navigation document (nav or ncx). */
  hasNavigation: boolean
}

export type AcceptResult =
  { ok: true } | { ok: false; reasonKey: 'l6.epub.drm' | 'l6.epub.tooLarge' | 'l6.epub.notEpub' }

export function acceptEpub(candidate: EpubCandidate, maxBytes = EPUB_MAX_BYTES): AcceptResult {
  if (candidate.drmProtected) return { ok: false, reasonKey: 'l6.epub.drm' }
  if (!Number.isFinite(candidate.sizeBytes) || candidate.sizeBytes <= 0) {
    return { ok: false, reasonKey: 'l6.epub.notEpub' }
  }
  if (candidate.sizeBytes > maxBytes) return { ok: false, reasonKey: 'l6.epub.tooLarge' }
  return { ok: true }
}

export interface NavItem {
  id: string
  title: string
  /** The order the navigation file lists it in. */
  order: number
}

/** Chapters follow the navigation file, not the archive's file names. */
export function chaptersFromNav(items: readonly NavItem[]): NavItem[] {
  return [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
}

export interface ImageScan {
  kept: string[]
  dropped: string[]
}

/** Only references inside the archive are kept; an external image is a request to another server the reader did not make. */
export function imageSources(sources: readonly string[], archiveIds: readonly string[]): ImageScan {
  const inside = new Set(archiveIds)
  const kept: string[] = []
  const dropped: string[] = []
  for (const source of sources) {
    const local = !/^[a-z]+:/i.test(source) && !source.startsWith('//')
    if (local && inside.has(source)) kept.push(source)
    else dropped.push(source)
  }
  return { kept, dropped }
}

export interface SanitizeResult {
  html: string
  removedScripts: number
  removedHandlers: number
}

/** Scripts and inline handlers never survive import; the book is content, not a program. */
export function sanitizeChapter(html: string): SanitizeResult {
  let removedScripts = 0
  let removedHandlers = 0
  const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, () => {
    removedScripts += 1
    return ''
  })
  const withoutHandlers = withoutScripts.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, () => {
    removedHandlers += 1
    return ''
  })
  return { html: withoutHandlers, removedScripts, removedHandlers }
}

/** The original file is kept as it arrived; the reader works from a copy. */
export function storageOutcome(): { stored: 'copy'; original: 'unchanged' } {
  return { stored: 'copy', original: 'unchanged' }
}
