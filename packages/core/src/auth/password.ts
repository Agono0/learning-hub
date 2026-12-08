/**
 * What the step-up password has to be (#8506, #3127).
 *
 * Pure: the rules live here so the CLI that sets a password and the route that verifies one cannot
 * disagree about what is acceptable, and so the sentence a person reads when their choice is
 * refused is written once.
 *
 * There is no composition rule on purpose - no "one capital, one digit, one symbol". Length is the
 * only thing that reliably buys strength, and the rules that force character classes mostly buy a
 * `!` at the end. A twelve character floor with no ceiling worth worrying about is the whole policy.
 */

/** Twelve code points: long enough to matter, short enough to type on a phone. */
export const PASSWORD_MIN_LENGTH = 12
/** A ceiling only so a paste of a whole file cannot become a hash cost. */
export const PASSWORD_MAX_LENGTH = 200

export type PasswordProblem = 'empty' | 'too_short' | 'too_long' | 'same_as_actor_id'

/**
 * The one thing wrong with this password, or null when nothing is.
 *
 * Length is counted in code points, not UTF-16 units, so a passphrase written in Arabic or with an
 * emoji in it is not refused for being half as long as it reads.
 */
export function passwordProblem(input: {
  password: string
  actorId?: string
}): PasswordProblem | null {
  const password = input.password
  if (password.length === 0) return 'empty'
  const length = [...password].length
  if (length < PASSWORD_MIN_LENGTH) return 'too_short'
  if (length > PASSWORD_MAX_LENGTH) return 'too_long'
  if (input.actorId && password === input.actorId) return 'same_as_actor_id'
  return null
}

/** The sentence a person reads when their new password is refused. */
export function passwordProblemMessage(problem: PasswordProblem): string {
  switch (problem) {
    case 'empty':
      return 'A password cannot be empty.'
    case 'too_short':
      return `A password needs at least ${PASSWORD_MIN_LENGTH} characters.`
    case 'too_long':
      return `A password can be at most ${PASSWORD_MAX_LENGTH} characters.`
    case 'same_as_actor_id':
      return 'The password cannot be the account id itself.'
  }
}
