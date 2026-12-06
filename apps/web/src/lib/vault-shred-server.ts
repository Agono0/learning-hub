/**
 * The server half of an erase (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * The order lives in `@learning-hub/core/private-vault/shred`: every key step runs and is confirmed
 * before the first ciphertext step, and `runShred` re-checks that order rather than trusting whoever
 * built the plan. This file is the caller that gives the route a per-scope plan, so the route does
 * not decide the order for itself.
 *
 * What the server can reach, and what each scope does with it:
 *   - `vault-key-records` (or `-all` when no vault is named): the wrapped key rows. This is the step
 *     that makes anything else unreadable, so it runs first in every scope.
 *   - `server-ciphertext`: the secret rows the service itself holds for this owner. Their content is
 *     opaque to the service, so deleting the row is the erasure. ENC-1206 rule 4: a reset or a wipe
 *     leaves them alone unless the person also chose to delete the server copy; an account delete
 *     takes them with the account.
 *
 * The ciphertext step re-checks the key rows itself before it deletes anything. A plan is data, and
 * a plan that reached this far with a key still standing would leave the readable half of the vault
 * behind while removing the half that was keeping it closed, so the step refuses and the run is
 * logged as failed at that step.
 */
import {
  runShred,
  type ShredResult,
  type ShredScope,
  type ShredStep,
  type ShredStore,
} from '@learning-hub/core/private-vault/shred'
import { deleteOneTimeSecretsForOwner } from '@learning-hub/db/repos/one-time-secrets'
import * as vaultKeysRepo from '@learning-hub/db/repos/vault-keys'
import {
  SHRED_GENESIS,
  shredRecordDigest,
  type ShredRecordFields,
  type ShredStepRecord,
} from './vault-shred-proof'

export interface ServerShredInput {
  scope: ShredScope
  /** The principal asking; the ciphertext step deletes only this owner's rows. */
  ownerId: string
  vaultId?: string | null
  vaultName?: string | null
  /** ENC-1206 rule 4: the server copy stays unless the person also chooses to delete it. */
  deleteServerCopy?: boolean
}

export interface ShredLogWrite {
  scope: string
  at: string
  result: 'done' | 'failed'
  failedStep?: string
  vaultId?: string | null
  vaultName?: string | null
  steps: ShredStepRecord[]
  digest: string
  prevDigest: string
}

/** Everything the plan touches, so a test can fail a step without a database. */
export interface ServerShredDeps {
  /** Key rows still standing for the scope's vault, or for the whole device when null. */
  countKeyRecords(vaultId: string | null): number
  shredVaultKeys(vaultId: string): number
  shredEveryVaultKey(): number
  deleteServerCiphertext(ownerId: string): number
  appendLog(entry: ShredLogWrite): { id: number; at: string; digest: string | null }
  lastDigest(): string | null
}

export const serverShredDeps: ServerShredDeps = {
  countKeyRecords: (vaultId) => vaultKeysRepo.countKeyRecords(vaultId),
  shredVaultKeys: (vaultId) => vaultKeysRepo.shredVaultKeys(vaultId),
  shredEveryVaultKey: () => vaultKeysRepo.shredEveryVaultKey(),
  deleteServerCiphertext: (ownerId) => deleteOneTimeSecretsForOwner(ownerId),
  appendLog: (entry) => {
    const row = vaultKeysRepo.appendShredLog(entry)
    return { id: row.id, at: row.at, digest: row.digest ?? null }
  },
  lastDigest: () => vaultKeysRepo.lastShredDigest(),
}

/** Rows each step changed, filled in as the steps run. */
interface Tally {
  keyRows: number
  ciphertextRows: number
}

export function serverShredPlan(
  input: ServerShredInput,
  deps: ServerShredDeps,
  tally: Tally,
): ShredStep[] {
  const vaultId = input.vaultId ?? null
  const plan: ShredStep[] = [
    {
      kind: 'key',
      name: vaultId ? 'vault-key-records' : 'vault-key-records-all',
      run: () => {
        tally.keyRows = vaultId ? deps.shredVaultKeys(vaultId) : deps.shredEveryVaultKey()
      },
    },
  ]
  const takesServerCopy = input.scope === 'account_delete' || input.deleteServerCopy === true
  if (takesServerCopy) {
    plan.push({
      kind: 'ciphertext',
      name: 'server-ciphertext',
      run: () => {
        if (deps.countKeyRecords(vaultId) > 0) throw new Error('keys_still_present')
        tally.ciphertextRows = deps.deleteServerCiphertext(input.ownerId)
      },
    })
  }
  return plan
}

export interface ServerShredOutcome {
  result: ShredResult
  steps: ShredStepRecord[]
  record: {
    id: number
    at: string
    digest: string | null
    result: 'done' | 'failed'
    steps: ShredStepRecord[]
  }
}

/**
 * Run one scope's server-side plan and write the record it leaves. A failed step still writes a
 * row, with the step that failed and the rows the earlier steps changed, so the person sees what
 * did happen rather than only that something did not.
 */
export async function runServerShred(
  input: ServerShredInput,
  confirmation: string,
  deps: ServerShredDeps = serverShredDeps,
  now: () => string = () => new Date().toISOString(),
): Promise<ServerShredOutcome> {
  const tally: Tally = { keyRows: 0, ciphertextRows: 0 }
  let plan: ShredStep[] = []
  let written: ServerShredOutcome['record'] | null = null

  const store: ShredStore = {
    stepsFor: (scope) => {
      plan = serverShredPlan({ ...input, scope }, deps, tally)
      return plan
    },
    logAction: (entry) => {
      const steps: ShredStepRecord[] = plan.map((step) => ({
        kind: step.kind,
        name: step.name,
        rows: step.kind === 'key' ? tally.keyRows : tally.ciphertextRows,
      }))
      const fields: ShredRecordFields = {
        scope: entry.scope,
        at: entry.at,
        result: entry.result,
        failedStep: entry.failedStep ?? null,
        vaultId: input.vaultId ?? null,
        vaultName: input.vaultName ?? null,
        steps,
      }
      const prevDigest = deps.lastDigest()
      const digest = shredRecordDigest(fields, prevDigest)
      const row = deps.appendLog({
        ...entry,
        vaultId: fields.vaultId,
        vaultName: fields.vaultName,
        steps,
        digest,
        prevDigest: prevDigest ?? SHRED_GENESIS,
      })
      written = { id: row.id, at: row.at, digest: row.digest, result: entry.result, steps }
    },
  }

  const result = await runShred(store, input.scope, confirmation, now)
  // `runShred` writes the row before it returns, so this is never null on the path that returns.
  const record = written as ServerShredOutcome['record'] | null
  if (record === null) throw new Error('shred_record_missing')
  return { result, steps: record.steps, record }
}
