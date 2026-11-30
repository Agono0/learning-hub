/**
 * A failure reason fit to show a learner (spec 07/MKT-38901). A plain, short,
 * one-line server message passes through; a raw error line, a stack or a code
 * becomes "Try again in a moment."
 */
export const GENERIC_RETRY = 'Try again in a moment.'

export function plainFailureReason(err: unknown): string {
  const msg = err instanceof Error ? err.message.trim() : typeof err === 'string' ? err.trim() : ''
  if (!msg || msg.length > 140 || /[\n\r]/.test(msg)) return GENERIC_RETRY
  if (
    /^[A-Za-z]*Error\b|\bat \S+:\d+|\b(HTTP|status|with) [45]\d\d\b|undefined|\[object/.test(msg)
  ) {
    return GENERIC_RETRY
  }
  return msg
}
