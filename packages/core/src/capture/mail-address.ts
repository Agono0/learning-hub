/**
 * The private capture address (spec 17.04, EML-001).
 *
 * The address is a random token at a domain we control and carries no account id, so a leaked
 * address says nothing about who owns it (rule 1). Rotating it issues a new token and keeps the old
 * one alive for 24 hours with a notice (rule 2), because mail already in flight should not bounce.
 */

export const MAIL_TOKEN_LENGTH = 24
export const MAIL_ROTATION_GRACE_MS = 24 * 60 * 60 * 1000
export const MAIL_DOMAIN = 'in.learninghub.app'

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz234567'

/**
 * Build an address from caller supplied random bytes, so this module stays pure and a test can pass
 * a fixed sequence. The token never contains the account id (rule 1).
 */
export function newCaptureAddress(randomBytes: number[]): { address: string; token: string } {
  let token = ''
  for (let i = 0; i < MAIL_TOKEN_LENGTH; i += 1) {
    const byte = randomBytes[i % Math.max(1, randomBytes.length)] ?? 0
    token += ALPHABET[byte % ALPHABET.length]
  }
  return { address: `${token}@${MAIL_DOMAIN}`, token }
}

/** Rotation keeps the previous address alive for the grace period with a notice (rule 2). */
export function rotateAddress(
  previous: { address: string; rotatedAt: number | null },
  randomBytes: number[],
  now: number,
): {
  current: string
  previous: { address: string; expiresAt: number } | null
  notice: string | null
} {
  const next = newCaptureAddress(randomBytes).address
  return {
    current: next,
    previous:
      previous.rotatedAt === null
        ? null
        : { address: previous.address, expiresAt: now + MAIL_ROTATION_GRACE_MS },
    notice: 'capture.mail.rotated',
  }
}

/** The values the rotation notice names (the grace period, in hours). */
export function rotationNoticeParams(): { hours: number } {
  return { hours: MAIL_ROTATION_GRACE_MS / 3_600_000 }
}

/** Mail to a rotated address after the grace period is rejected with a bounce (rule 5). */
export function afterGrace(
  previousExpiresAt: number,
  now: number,
): { reject: boolean; bounce: boolean } {
  if (now <= previousExpiresAt) return { reject: false, bounce: false }
  return { reject: true, bounce: true }
}

/** Held mail is listed with sender, subject and a release action (rule 3). */
export function heldMail(held: { sender: string; subject: string; receivedAt: number }[]): {
  rows: { sender: string; subject: string; release: true }[]
  count: number
} {
  const rows = held.map((item) => ({
    sender: item.sender,
    subject: item.subject,
    release: true as const,
  }))
  return { rows, count: rows.length }
}

/** Both lists are supported, and the block list wins when a sender is on both (rule 4). */
export function senderDecision(
  sender: string,
  allow: string[],
  block: string[],
): 'blocked' | 'allowed' | 'unknown' {
  if (block.includes(sender)) return 'blocked'
  if (allow.includes(sender)) return 'allowed'
  return 'unknown'
}

/** The address is shown masked, with a copy action for the full value (rule 6). */
export function maskAddress(address: string): { shown: string; copyable: true } {
  const at = address.indexOf('@')
  if (at <= 4) return { shown: address, copyable: true }
  const token = address.slice(0, at)
  const domain = address.slice(at)
  return {
    shown: `${token.slice(0, 3)}${'•'.repeat(6)}${token.slice(-2)}${domain}`,
    copyable: true,
  }
}
