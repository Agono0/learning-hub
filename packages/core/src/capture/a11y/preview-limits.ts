/**
 * CAX-004: what the extension lets a user set, and what it cuts. The title and the card front have
 * hard limits, a cut is announced, and the pairing form validates its two fields with a message, an
 * invalid mark and focus on the first bad field (spec 17.10).
 */
export const TITLE_MAX = 300
export const CARD_FRONT_MAX = 1000
export const PORT_MIN = 1024
export const PORT_MAX = 65535

/** Rule 7: a cut selection says so instead of losing its end silently. */
export function cutNotice(
  length: number,
  max: number = CARD_FRONT_MAX,
): { cut: boolean; kept: number; template: string | null } {
  if (length <= max) return { cut: false, kept: length, template: null }
  return { cut: true, kept: max, template: 'capture.a11y.result.cut' }
}

/** Rule 1: the title is trimmed, cut to 300 and left out when empty. */
export function captureTitle(title: string): { title: string | null; cut: boolean } {
  const trimmed = title.trim()
  if (trimmed === '') return { title: null, cut: false }
  return trimmed.length > TITLE_MAX
    ? { title: trimmed.slice(0, TITLE_MAX), cut: true }
    : { title: trimmed, cut: false }
}

export interface PairingError {
  field: 'token' | 'port'
  template: string
  /** Values the message's placeholders need, so the sentence carries no literal number. */
  params?: Record<string, number | string>
  ariaInvalid: true
  describedBy: string
}

export interface PairingValidation {
  ok: boolean
  errors: PairingError[]
  focus: 'token' | 'port' | null
}

/** Rule 6: an empty token and a port outside the range each get a message and a focus target. */
export function validatePairing(input: {
  token: string
  port: number | string
}): PairingValidation {
  const errors: PairingError[] = []
  if (input.token.trim() === '') {
    errors.push({
      field: 'token',
      template: 'capture.a11y.pairing.tokenEmpty',
      ariaInvalid: true,
      describedBy: 'token-error',
    })
  }
  const port = typeof input.port === 'number' ? input.port : Number.parseInt(input.port, 10)
  if (!Number.isFinite(port) || port < PORT_MIN || port > PORT_MAX) {
    errors.push({
      field: 'port',
      template: 'capture.a11y.pairing.portRange',
      params: { min: PORT_MIN, max: PORT_MAX },
      ariaInvalid: true,
      describedBy: 'port-error',
    })
  }
  const focus = errors.length === 0 ? null : errors[0].field
  return { ok: errors.length === 0, errors, focus }
}

/** Rule 8: the deck is shown by name and can be changed; tags and templates are set after saving. */
export function deckChoice(decks: readonly { id: number; name: string }[]): {
  defaultId: number | null
  label: string | null
  changeable: true
  editsTagsHere: false
} {
  const first = decks.find((deck) => deck.id > 0) ?? null
  return {
    defaultId: first === null ? null : first.id,
    label: first === null ? null : first.name,
    changeable: true,
    editsTagsHere: false,
  }
}
