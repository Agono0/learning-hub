/**
 * Crypto-shredding on delete (ENC-039, ENC-067). Deleting encrypted data destroys its key first, so a
 * copy of the ciphertext left in a backup or a filesystem journal cannot be read later.
 *
 * `runShred` executes a plan against a small store interface and enforces the order: every key step runs
 * and is confirmed before the first ciphertext step starts. If a key step fails, nothing else runs and
 * the error names the step, so a half-reset never leaves readable items behind with the key gone and
 * never leaves a key behind with the ciphertext gone. Each run writes one access-log entry.
 *
 * Honest limit (rule 6): destroying the key does not erase the physical bytes on a flash device.
 * `shredNotice` carries the sentences each deletion dialog must show, including the backup case.
 */
export type ShredScope = 'vault_reset' | 'device_wipe' | 'account_delete'

export interface ShredStep {
  kind: 'key' | 'ciphertext'
  name: string
  run: () => Promise<void> | void
}

export interface ShredStore {
  /** Steps are returned in the order the scope needs; `runShred` re-checks that keys come first. */
  stepsFor(scope: ShredScope): ShredStep[]
  logAction(entry: {
    scope: ShredScope
    at: string
    result: 'done' | 'failed'
    failedStep?: string
  }): Promise<void> | void
}

export class ShredError extends Error {
  constructor(
    public code: 'bad_order' | 'step_failed' | 'confirm_required' | 'nothing_to_do',
    public step?: string,
  ) {
    super(step ? `${code}:${step}` : code)
    this.name = 'ShredError'
  }
}

export interface ShredResult {
  scope: ShredScope
  keysDestroyed: string[]
  ciphertextRemoved: string[]
}

/** The word a person types to confirm a vault reset or a wipe. */
export const SHRED_CONFIRM_WORD = 'delete'

export function assertKeysFirst(steps: readonly ShredStep[]): void {
  let sawCiphertext = false
  for (const s of steps) {
    if (s.kind === 'ciphertext') sawCiphertext = true
    else if (sawCiphertext) throw new ShredError('bad_order', s.name)
  }
}

export async function runShred(
  store: ShredStore,
  scope: ShredScope,
  confirmation: string,
  now: () => string = () => new Date().toISOString(),
): Promise<ShredResult> {
  if (confirmation.trim().toLowerCase() !== SHRED_CONFIRM_WORD)
    throw new ShredError('confirm_required')
  const steps = store.stepsFor(scope)
  if (steps.length === 0) throw new ShredError('nothing_to_do')
  assertKeysFirst(steps)
  const result: ShredResult = { scope, keysDestroyed: [], ciphertextRemoved: [] }
  for (const step of steps) {
    try {
      await step.run()
    } catch {
      await store.logAction({ scope, at: now(), result: 'failed', failedStep: step.name })
      throw new ShredError('step_failed', step.name)
    }
    if (step.kind === 'key') result.keysDestroyed.push(step.name)
    else result.ciphertextRemoved.push(step.name)
  }
  await store.logAction({ scope, at: now(), result: 'done' })
  return result
}

export interface ShredNotice {
  /** What stays readable after the deletion. */
  remainsReadable: string[]
  /** What no longer opens. */
  unreadable: string[]
  /** The honest limit about the storage medium. */
  mediumLimit: string
}

export function shredNotice(scope: ShredScope): ShredNotice {
  const mediumLimit =
    'The key is destroyed. The storage medium is not erased, so a flash device may still hold old bytes that can no longer be opened.'
  if (scope === 'device_wipe') {
    return {
      remainsReadable: ['A backup made earlier, with its own passphrase'],
      unreadable: ['A copy of the database without the vault key'],
      mediumLimit,
    }
  }
  if (scope === 'account_delete') {
    return {
      remainsReadable: ['A backup made earlier, with its own passphrase'],
      unreadable: [
        'Server-side ciphertext. The server never held a vault key, so there is none to destroy there.',
      ],
      mediumLimit,
    }
  }
  return {
    remainsReadable: [
      'A backup made before the reset keeps its own copy and opens with its passphrase',
    ],
    unreadable: ['Every vault item on this device', 'The recovery key for this vault'],
    mediumLimit,
  }
}
