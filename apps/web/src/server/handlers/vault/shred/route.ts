/**
 * Vault erasure (spec 27 ENC-039, ENC-067, ENC-1204 to ENC-1210).
 *
 * POST /api/vault/shred — destroy the key that opens this device's vault. The plan runs through the
 * core `runShred`, so the order is enforced in one place: every key step runs before any ciphertext
 * step, and a failed key step stops the rest. The body carries the word the person typed; a wrong
 * word is refused before anything is touched.
 *
 * This device holds one vault, so there is no vault id to name and the key step removes every key
 * row on it. What the route cannot do is stated rather than implied: destroying the key does not
 * erase the storage medium, so a flash device may still hold bytes that no longer open (rule 6), and
 * the notice says so.
 *
 * GET /api/vault/shred — the erase history, newest last: one row per run, with the vault id, the
 * name the person saw at the time, the time and the result. It never carries content. The name is a
 * snapshot taken when the run happened (migration 508), so renaming the vault later does not
 * rewrite what the log says was destroyed; a row from before the column existed, or one whose name
 * was unknown then, comes back with a null name for the screen to say "unnamed".
 */
import { z } from 'zod'
import { listPageWorkspaces, vaultKeysRepo } from '@learning-hub/db'
import {
  ShredError,
  runShred,
  shredNotice,
  type ShredStore,
} from '@learning-hub/core/private-vault'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  confirm: z.string().max(40),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ entries: vaultKeysRepo.listShredLog() })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Read what is about to be destroyed before it is: the key ring's id, and the name the person
  // sees now, kept as a snapshot so a later rename cannot change what the log says.
  const vaultIds = vaultKeysRepo.listKeyRingVaultIds()
  const vaultName = listPageWorkspaces().find((w) => w.id === principal.workspaceId)?.name ?? null
  const store: ShredStore = {
    stepsFor: () => [
      {
        kind: 'key',
        name: 'vault_key_records',
        run: () => void vaultKeysRepo.shredEveryVaultKey(),
      },
    ],
    logAction: (entry) =>
      void vaultKeysRepo.appendShredLog({
        ...entry,
        vaultId: vaultIds.length === 1 ? vaultIds[0]! : null,
        vaultName,
      }),
  }
  try {
    const result = await runShred(store, 'vault_reset', body.confirm)
    return Response.json({ result, notice: shredNotice('vault_reset') })
  } catch (error) {
    if (error instanceof ShredError) {
      return Response.json({ error: error.code, step: error.step ?? null }, { status: 400 })
    }
    throw error
  }
})
