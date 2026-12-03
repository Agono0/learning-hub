/**
 * The proof of erasure a vault erase leaves behind (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * GET  /api/vault/shred   the sentences the dialog must show, the word it must ask for, and this
 *                         device's erasure record
 * POST /api/vault/shred   { scope, confirmation, vaultId?, vaultName? }  run the shred plan over
 *                         the server-side key records and record the outcome
 *
 * The record says what happened here and when. It never claims the data is gone everywhere: a copy
 * made earlier, another device, or an old block on a flash device can outlive this run, and the
 * notice says so. `runShred` refuses a run whose confirmation word does not match, so the dialog is
 * not the only guard.
 */
import { z } from 'zod'
import { vaultKeysRepo } from '@learning-hub/db'
import { SHRED_CONFIRM_WORD, runShred, shredNotice } from '@learning-hub/core/private-vault/shred'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z
  .object({
    scope: z.enum(['vault_reset', 'device_wipe', 'account_delete']),
    confirmation: z.string().min(1).max(40),
    vaultId: z.string().min(1).max(120).optional(),
    vaultName: z.string().max(120).optional(),
  })
  .strict()

/** The server side of a shred: the key rows for a vault, and the record it leaves. */
function shredStore(vaultId: string | null) {
  return {
    stepsFor: () => [
      {
        kind: 'key' as const,
        name: 'vault-key-records',
        run: () => {
          // A device reset names no vault: this device holds one, so the key step removes every
          // key row on it rather than none. A named vault shreds only its own rows.
          if (vaultId) vaultKeysRepo.shredVaultKeys(vaultId)
          else vaultKeysRepo.shredEveryVaultKey()
        },
      },
    ],
    logAction: (entry: {
      scope: string
      at: string
      result: 'done' | 'failed'
      failedStep?: string
    }) => {
      vaultKeysRepo.appendShredLog(entry, {})
    },
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const log = vaultKeysRepo.listShredLog().map((row) => ({
    id: row.id,
    scope: row.scope,
    at: row.at,
    result: row.result,
    vaultName: row.vaultName ?? null,
  }))
  return Response.json({
    notice: shredNotice('vault_reset'),
    confirmWord: SHRED_CONFIRM_WORD,
    vaults: vaultKeysRepo.listVaultIds(),
    record: log,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const input = await readJson(req, bodySchema)
  try {
    const result = await runShred(shredStore(input.vaultId ?? null), input.scope, input.confirmation)
    return Response.json({
      result,
      notice: shredNotice(input.scope),
      record: `The key for this vault was destroyed on this device at ${new Date().toISOString()}. Nothing here proves no earlier copy exists.`,
    })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'confirm_required')
      throw new ApiError(422, 'Type the confirmation word', undefined, 'shred.confirm_required')
    if (code === 'nothing_to_do')
      throw new ApiError(409, 'Nothing to erase on this device', undefined, 'shred.nothing_to_do')
    throw new ApiError(500, 'The erase failed', undefined, `shred.${code ?? 'failed'}`)
  }
})
