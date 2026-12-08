/**
 * /api/settings/at-rest — the at-rest setting and its resumable conversion job (spec 27 ENC-055,
 * ENC-062; migration 685).
 *
 * GET    the mode, the job cursor and the stored KDF parameters (salt, iterations, check value).
 *        The passphrase and the derived key never cross this route: derivation and the wrong-
 *        passphrase check happen in the client through core's deriveAtRestKey/openAtRestKey.
 * POST   { action: 'enable', params }            start the rewrite toward encrypted (the client
 *                                                derived the key; only the parameters are stored)
 *        { action: 'disable' }                   start the rewrite back to plain; the client has
 *                                                already proved the passphrase before it calls
 *        { action: 'convert', batch? }           convert the next batch of tables and advance the
 *                                                cursor; finishing the last table flips the mode
 *        { action: 'fail' } / { action: 'resume' }  crash and resume bookkeeping
 *
 * Every move goes through core's nextJobState, so an illegal transition answers 409 rather than
 * storing a state the settings panel would read as stuck.
 */
import { z } from 'zod'
import * as vaultAtRestRepo from '@learning-hub/db/repos/vault-at-rest'
import { AtRestError } from '@learning-hub/core/private-vault/at-rest'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionPrincipal } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

const noStore = { 'cache-control': 'no-store' }

const paramsSchema = z
  .object({
    v: z.literal(1),
    kdf: z.literal('PBKDF2-SHA256'),
    iterations: z.number().int().min(1).max(10_000_000),
    salt: z.string().min(1).max(200),
    checkIv: z.string().min(1).max(200),
    check: z.string().min(1).max(200),
  })
  .strict()

const postSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('enable'), params: paramsSchema }).strict(),
  z.object({ action: z.literal('disable') }).strict(),
  z
    .object({
      action: z.literal('convert'),
      batch: z.number().int().min(1).max(16).optional(),
    })
    .strict(),
  z.object({ action: z.literal('fail') }).strict(),
  z.object({ action: z.literal('resume') }).strict(),
])

function view() {
  const { mode, job, params } = vaultAtRestRepo.getAtRestView()
  return { ok: true, mode, job, hasParams: params !== null, params }
}

/** Maps the state machine's refusal onto a 409 with its own code. */
function badTransition(err: unknown): never {
  if (err instanceof AtRestError && err.code === 'bad_transition') {
    throw new ApiError(
      409,
      'The conversion cannot move that way from here',
      undefined,
      'bad_transition',
    )
  }
  throw err
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.read' })
  return Response.json(view(), { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  // Admin-class, session-only. A conversion re-encrypts every table in the workspace, and a key is a
  // credential that can be stolen and replayed; a session at least requires a person at the keyboard.
  // So no key may start, drive, fail or resume this job - the same class as the resources the scope
  // catalog refuses to hand a key at all, and the same refusal the key-management routes already give.
  requireSessionPrincipal(req)
  const body = await readJson(req, postSchema)
  try {
    if (body.action === 'enable') {
      if (vaultAtRestRepo.getAtRestView().mode !== 'off') {
        throw new ApiError(409, 'At-rest encryption is already on', undefined, 'already_on')
      }
      vaultAtRestRepo.startAtRestJob('enable', vaultAtRestRepo.convertibleTableCount(), body.params)
    } else if (body.action === 'disable') {
      if (vaultAtRestRepo.getAtRestView().mode !== 'on') {
        throw new ApiError(409, 'At-rest encryption is not on', undefined, 'not_on')
      }
      vaultAtRestRepo.startAtRestJob('disable', vaultAtRestRepo.convertibleTableCount(), null)
    } else if (body.action === 'convert') {
      const { job } = vaultAtRestRepo.getAtRestView()
      if (job.state !== 'running') {
        throw new ApiError(409, 'No conversion is running', undefined, 'bad_transition')
      }
      const next = vaultAtRestRepo.convertTableBatch(job.cursor, body.batch ?? 4)
      vaultAtRestRepo.progressAtRestJob(next.cursor)
      if (next.done) vaultAtRestRepo.finishAtRestJob()
    } else if (body.action === 'fail') {
      vaultAtRestRepo.applyAtRestEvent({ type: 'fail' })
    } else {
      vaultAtRestRepo.applyAtRestEvent({ type: 'resume' })
    }
  } catch (err) {
    badTransition(err)
  }
  return Response.json(view(), { headers: noStore })
})
