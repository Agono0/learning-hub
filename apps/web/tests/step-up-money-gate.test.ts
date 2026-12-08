/**
 * The money gate (B3): a money write with no fresh proof is refused, and one with a fresh proof for
 * its own action goes through.
 *
 * The refusal is the point of the change. Before it, `POST /api/billing/settlements`,
 * `/api/billing/records` and `POST /api/billing/subscription` trusted the session cookie and a
 * `confirmed: true` in the body; now each write asks the step-up gate first, and the answer carries
 * which of `no_proof`, `stale_proof` or `locked` it was so a screen can say it, plus whether this
 * account has a password at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'step-up-gate-')), 'db.sqlite')

type RequireStepUp = typeof import('@/server/step-up-gate')['requireStepUp']
type RecordProof = typeof import('@learning-hub/db/repos/step-up')['recordStepUpProof']
type Principal = import('@learning-hub/core/auth/index').Principal

let requireStepUp: RequireStepUp
let recordStepUpProof: RecordProof

beforeAll(async () => {
  await import('@learning-hub/db/migrations')
  requireStepUp = (await import('@/server/step-up-gate')).requireStepUp
  recordStepUpProof = (await import('@learning-hub/db/repos/step-up')).recordStepUpProof
})

function principal(over: Partial<Principal> = {}): Principal {
  return {
    actorId: 'actor-1',
    workspaceId: null,
    capabilities: ['*'],
    isOwner: true,
    via: 'session',
    sessionId: 'session-1',
    ...over,
  }
}

/** The ApiError a call throws, so a test can read its code and detail. */
function refusal(run: () => void): { code?: string; detail?: Record<string, unknown> } {
  try {
    run()
  } catch (err) {
    const e = err as { code?: string; detail?: Record<string, unknown> }
    return { code: e.code, detail: e.detail }
  }
  throw new Error('expected a refusal and got none')
}

it('refuses a money write that has no proof, and says which refusal it is', () => {
  const refused = refusal(() => requireStepUp(principal(), 'billing.settle'))
  expect(refused.code).toBe('stepup.required')
  expect(refused.detail?.reason).toBe('no_proof')
  // The one fact that changes what the person does next: with no password the CLI command is the
  // answer, and with one the dialog is.
  expect(refused.detail?.passwordSet).toBe(false)
})

it('lets the write through once that action has a fresh proof', () => {
  recordStepUpProof({ sessionId: 'session-1', action: 'billing.settle', method: 'password' })
  expect(() => requireStepUp(principal(), 'billing.settle')).not.toThrow()
})

it('does not let one action\'s proof authorize another', () => {
  const refused = refusal(() => requireStepUp(principal(), 'billing.reverse'))
  expect(refused.code).toBe('stepup.required')
  expect(refused.detail?.reason).toBe('no_proof')
})

it('refuses a key, which has no session to prove', () => {
  const refused = refusal(() =>
    requireStepUp(principal({ via: 'api_key', sessionId: undefined }), 'billing.settle'),
  )
  expect(refused.code).toBe('stepup.session_required')
})
