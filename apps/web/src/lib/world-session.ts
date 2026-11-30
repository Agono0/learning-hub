/**
 * What the world page does with the server's verdict on a finished focus block
 * (spec 07/389, 07/400): a tree is planted only for a verified block, and the
 * toast says what really happened.
 */

export interface VerifyFocusResult {
  valid: boolean
  coinsAwarded: number
  reason?: string
}

export interface SessionOutcome {
  plantTree: boolean
  tone: 'success' | 'neutral'
  title: string
  description: string
}

export function sessionOutcome(res: VerifyFocusResult): SessionOutcome {
  if (res.valid && res.coinsAwarded > 0) {
    return {
      plantTree: true,
      tone: 'success',
      title: 'Focus block complete',
      description: `You earned +${res.coinsAwarded} Study Coins and planted a new tree in the Forest.`,
    }
  }
  return {
    plantTree: false,
    tone: 'neutral',
    title: 'Focus block not counted',
    description: res.reason
      ? `No coins or tree this time: ${res.reason}.`
      : 'No coins or tree this time.',
  }
}
