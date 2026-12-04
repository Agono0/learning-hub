/**
 * A workspace's display name and generated mark (WIC-001, spec 15.56).
 *
 * The display name is free text in any script with a stated bound. It is never the slug: it carries no
 * uniqueness promise and a change leaves the slug alone. A workspace without an icon shows a mark made of the
 * first letters of its name, never an empty square. This module is pure; the repo writes and audits.
 */

export const CAPTURE_DISPLAY_NAME_MAX = 80

/** Bidi override and isolate controls would make a name render in a direction the reader did not choose. */
const BIDI_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/
const CONTROL_CHARS = /\p{Cc}/u

export type CaptureDisplayNameCheck = { ok: true; name: string } | { ok: false; reason: string }

export function captureCheckDisplayName(raw: unknown): CaptureDisplayNameCheck {
  if (typeof raw !== 'string') return { ok: false, reason: 'the display name must be text' }
  const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (name.length === 0) return { ok: false, reason: 'the display name cannot be empty' }
  if (CONTROL_CHARS.test(name)) {
    return { ok: false, reason: 'the display name cannot contain control characters' }
  }
  if (BIDI_CONTROLS.test(name)) {
    return { ok: false, reason: 'the display name cannot force a text direction' }
  }
  if ([...name].length > CAPTURE_DISPLAY_NAME_MAX) {
    return {
      ok: false,
      reason: `the display name is at most ${CAPTURE_DISPLAY_NAME_MAX} characters`,
    }
  }
  return { ok: true, name }
}

export interface CaptureGeneratedMark {
  /** One or two letters taken from the name. */
  text: string
  /** The script direction of the first letter, so the mark lays out in the name's own direction. */
  dir: 'ltr' | 'rtl'
}

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u

/** The Arabic definite article carries no information about the name, so the letter after it is used. */
function firstLetter(rawWord: string): string | null {
  const word = /^\u0627\u0644\p{Script=Arabic}{2,}/u.test(rawWord) ? rawWord.slice(2) : rawWord
  for (const ch of word) {
    if (/[\p{L}\p{N}]/u.test(ch)) return ch
  }
  return null
}

/**
 * The mark for a name: the first letter of its first two words, or of the one word it has. Latin letters
 * are upper-cased; scripts without case are left as written. A name with no letter at all gets a bullet.
 */
export function captureGeneratedMark(name: string): CaptureGeneratedMark {
  const letters = name
    .normalize('NFC')
    .split(/\s+/)
    .map(firstLetter)
    .filter((l): l is string => l !== null)
    .slice(0, 2)
  if (letters.length === 0) return { text: '\u2022', dir: 'ltr' }
  const text = letters.map((l) => l.toLocaleUpperCase('en')).join('')
  return { text, dir: RTL_LETTER.test(letters[0]!) ? 'rtl' : 'ltr' }
}

export interface CaptureWorkspaceIdentity {
  displayName: string
  /** The address, shown as its own field; a rename never touches it. */
  slug: string
  /** No icon exists yet; the generated mark is always the fallback. */
  iconId: string | null
  mark: CaptureGeneratedMark
}

export function captureWorkspaceIdentity(input: {
  name: string
  slug: string
  iconId?: string | null
}): CaptureWorkspaceIdentity {
  return {
    displayName: input.name,
    slug: input.slug,
    iconId: input.iconId ?? null,
    mark: captureGeneratedMark(input.name),
  }
}
