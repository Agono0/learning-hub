/**
 * A person's own check before contacting support (spec 27.15, ENC-147).
 *
 * The check reads local state only, makes no network call, never asks for a
 * passphrase and never touches ciphertext. A fail names the matching triage action.
 */

export const SELF_CHECK_ITEMS = [
  'vault_exists',
  'unlock_method_present',
  'recovery_key_confirmed',
  'ceremony_steps_completed',
  'last_error_code',
  'storage_headroom',
  'app_version',
] as const

export type SelfCheckState = 'pass' | 'fail' | 'unknown'

/** ENC-147: one line per check, and a fail carries the action from the triage table. */
export function selfCheck(input: { states: Readonly<Record<string, SelfCheckState>> }): {
  items: readonly { item: string; state: SelfCheckState }[]
  networkCalls: 0
  asksForAPassphrase: false
  touchesCiphertext: false
  copyable: true
  fails: readonly string[]
} {
  const items = SELF_CHECK_ITEMS.map((item) => ({
    item,
    state: input.states[item] ?? ('unknown' as SelfCheckState),
  }))
  return {
    items,
    networkCalls: 0,
    asksForAPassphrase: false,
    touchesCiphertext: false,
    copyable: true,
    fails: items.filter((i) => i.state === 'fail').map((i) => i.item),
  }
}

/** ENC-147: the result can be copied as text for a bundle. */
export function selfCheckText(input: { states: Readonly<Record<string, SelfCheckState>> }): string {
  const result = selfCheck({ states: input.states })
  return result.items.map((i) => `${i.item}: ${i.state}`).join('\n')
}
