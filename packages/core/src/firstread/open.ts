/**
 * Open a first file (spec 18/49 WLC-004): three clear paths, the types that work, and an error that
 * says what was wrong and what to do.
 */
export type OpenPathId = 'picker' | 'share' | 'capture'

export interface OpenPath {
  id: OpenPathId
  /** Where the path leads, or null when it runs on the page itself. */
  href: string | null
}

/** Rule 1: three buttons. */
export const OPEN_PATHS: readonly OpenPath[] = [
  { id: 'picker', href: null },
  { id: 'share', href: '/capture/share' },
  { id: 'capture', href: null },
]

/** Rule 2: the types the library accepts (the reading upload route says the same list). */
export const SUPPORTED_EXTENSIONS = ['.pdf', '.epub', '.md', '.markdown', '.txt'] as const
export const ACCEPT_ATTRIBUTE = SUPPORTED_EXTENSIONS.join(',')

export type OpenError = 'type' | 'empty' | 'url' | 'save' | 'request'
export type OpenCheck = { ok: true } | { ok: false; error: OpenError }

/** Rules 3 and 4: the same check serves the picker and a file dropped onto the page. */
export function checkFile(name: string, size: number): OpenCheck {
  const lower = name.trim().toLowerCase()
  if (!SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) return { ok: false, error: 'type' }
  if (!(size > 0)) return { ok: false, error: 'empty' }
  return { ok: true }
}

/** The capture path takes a web address. Only http and https are accepted. */
export function checkLink(raw: string): OpenCheck {
  try {
    const u = new URL(raw.trim())
    return u.protocol === 'https:' || u.protocol === 'http:'
      ? { ok: true }
      : { ok: false, error: 'url' }
  } catch {
    return { ok: false, error: 'url' }
  }
}

export function errorKey(error: OpenError): string {
  return `wlc.open.error.${error}`
}
