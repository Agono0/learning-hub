/**
 * The proof of erasure a vault erase leaves behind (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * GET  /api/vault/shred   the sentences the dialog must show, the word it must ask for, this
 *                         device's erase records, and whether the record chain still checks out
 * POST /api/vault/shred   { scope, confirmation, vaultId?, vaultName?, deleteServerCopy? }  run the
 *                         scope's plan over the server-side rows and write the record
 *
 * The plan and its order come from `@/lib/vault-shred-server`, which walks `runShred`: every key step
 * runs before the first ciphertext step, and the ciphertext step re-checks the key rows itself. The
 * typed word is checked there too, so a dialog that forgets to check it still cannot erase anything,
 * and a request that names its own steps has nothing to name: the route has no field for a plan.
 *
 * The record says what happened here and when. It never claims the data is gone everywhere: a copy
 * made earlier, another device, or an old block on a flash device can outlive this run, and the
 * notice says so. What the record does add is a digest and a link to the row before it, so a row that
 * is edited afterwards stops matching and every row after it stops linking.
 */
import { z } from 'zod'
import * as vaultKeysRepo from '@learning-hub/db/repos/vault-keys'
import {
  SHRED_CONFIRM_WORD,
  shredNotice,
  type ShredScope,
} from '@learning-hub/core/private-vault/shred'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { runServerShred } from '@/lib/vault-shred-server'
import {
  parseShredSteps,
  verifyShredChain,
  type ShredChainRow,
  type ShredRecordFields,
} from '@/lib/vault-shred-proof'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['vault.read', 'vault.write'],
} as const

const bodySchema = z
  .object({
    scope: z.enum(['vault_reset', 'device_wipe', 'account_delete']),
    confirmation: z.string().min(1).max(40),
    vaultId: z.string().min(1).max(120).optional(),
    vaultName: z.string().max(120).optional(),
    /** ENC-1206 rule 4: the server copy stays unless the person also chose to delete it. */
    deleteServerCopy: z.boolean().optional(),
  })
  .strict()

/** One sentence, naming this device and the time, claiming nothing about anywhere else. */
function recordLine(scope: ShredScope, at: string): string {
  const act =
    scope === 'account_delete'
      ? 'The keys on this device were destroyed when the account was deleted'
      : scope === 'device_wipe'
        ? 'The keys on this device were destroyed when it was wiped'
        : 'The key for this vault was destroyed on this device'
  return `${act} at ${at}. Nothing here proves no earlier copy exists.`
}

/** The whole log, in id order, as the chain check wants it. */
function chainRows() {
  return vaultKeysRepo.listShredLog().map((row) => ({
    id: row.id,
    digest: row.digest ?? null,
    prevDigest: row.prevDigest ?? null,
    fields: {
      scope: row.scope,
      at: row.at,
      result: row.result === 'failed' ? 'failed' : 'done',
      failedStep: row.failedStep ?? null,
      vaultId: row.vaultId ?? null,
      vaultName: row.vaultName ?? null,
      steps: parseShredSteps(row.steps ?? null),
    } satisfies ShredRecordFields,
  })) satisfies ShredChainRow[]
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'vault.read' })
  const rows = vaultKeysRepo.listShredLog()
  const chain = chainRows()
  return Response.json({
    notice: shredNotice('vault_reset'),
    confirmWord: SHRED_CONFIRM_WORD,
    vaults: vaultKeysRepo.listVaultIds(),
    record: rows.map((row) => ({
      id: row.id,
      scope: row.scope,
      at: row.at,
      result: row.result,
      vaultName: row.vaultName ?? null,
      failedStep: row.failedStep ?? null,
      steps: parseShredSteps(row.steps ?? null),
      digest: row.digest ?? null,
      prevDigest: row.prevDigest ?? null,
    })),
    proof: verifyShredChain(chain),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'vault.write')
  const input = await readJson(req, bodySchema)
  try {
    const outcome = await runServerShred(
      {
        scope: input.scope,
        ownerId: principal.actorId,
        vaultId: input.vaultId ?? null,
        vaultName: input.vaultName ?? null,
        deleteServerCopy: input.deleteServerCopy === true,
      },
      input.confirmation,
    )
    return Response.json({
      result: outcome.result,
      steps: outcome.steps,
      notice: shredNotice(input.scope),
      record: recordLine(input.scope, outcome.record.at),
      recordId: outcome.record.id,
      digest: outcome.record.digest,
      // The check runs over the log as it now stands, including the row this run just wrote.
      proof: verifyShredChain(chainRows()),
    })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'confirm_required')
      throw new ApiError(422, 'Type the confirmation word', undefined, 'shred.confirm_required')
    if (code === 'nothing_to_do')
      throw new ApiError(409, 'Nothing to erase on this device', undefined, 'shred.nothing_to_do')
    if (code === 'bad_order')
      throw new ApiError(500, 'The erase plan is out of order', undefined, 'shred.bad_order')
    if (code === 'step_failed') {
      const step = (error as { step?: string }).step
      throw new ApiError(
        500,
        step ? `The erase stopped at the ${step} step` : 'The erase failed',
        undefined,
        'shred.step_failed',
      )
    }
    throw new ApiError(500, 'The erase failed', undefined, `shred.${code ?? 'failed'}`)
  }
})
