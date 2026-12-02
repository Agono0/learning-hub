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
 * GET /api/vault/shred — the erase history, newest last: one row per run, with the scope, the time
 * and the result. It never carries content.
 */
import { z } from 'zod'
import { vaultKeysRepo } from '@learning-hub/db'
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
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const store: ShredStore = {
    stepsFor: () => [
      {
        kind: 'key',
        name: 'vault_key_records',
        run: () => void vaultKeysRepo.shredEveryVaultKey(),
      },
    ],
    logAction: (entry) => void vaultKeysRepo.appendShredLog(entry),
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
