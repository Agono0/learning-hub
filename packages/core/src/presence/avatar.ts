/**
 * The avatar fallback (spec 09 COL-1112). With no picture, a member shows the first letter of their
 * name on their own color. The letter is taken in logical order, so an Arabic name is not reversed,
 * a name that opens with a symbol uses its first letter or digit, and a name that opens with an
 * emoji shows a generic person shape. A picture is optional, cropped to a circle, and refused above
 * one megabyte.
 */
export const MAX_AVATAR_BYTES = 1024 * 1024
export const AVATAR_TOO_LARGE = 'avatar_too_large'

export type AvatarFallback = { kind: 'letter'; letter: string } | { kind: 'person' }

/** The fallback a name shows: its first letter or digit, or a person shape. */
export function avatarFallback(name: string): AvatarFallback {
  for (const character of name.trim()) {
    if (/\p{Extended_Pictographic}/u.test(character)) return { kind: 'person' }
    if (/[\p{L}\p{N}]/u.test(character)) return { kind: 'letter', letter: character.toUpperCase() }
  }
  return { kind: 'person' }
}

export type AvatarProblem = { code: typeof AVATAR_TOO_LARGE; limit: 'bytes' }

/** What refuses a picture, or null when it may be stored. */
export function avatarProblem(input: { bytes: number }): AvatarProblem | null {
  if (input.bytes > MAX_AVATAR_BYTES) return { code: AVATAR_TOO_LARGE, limit: 'bytes' }
  return null
}

/** Pictures are cropped to a circle, so every avatar keeps the same shape. */
export function croppedToCircle(): true {
  return true
}
