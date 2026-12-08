/**
 * POST /api/f/:publicId/start — begin a timed attempt (TMF-001 rule 2).
 *
 * The clock is server state: the start instant is recorded here, when the
 * respondent first interacts, and not when the page loaded, because a slow
 * connection must never spend someone's minutes. The response carries the
 * deadline, the remaining time and the disclosure the page shows before the
 * first question (rule 1): the minutes, what happens at zero, and that the
 * clock cannot be paused.
 *
 * The attempt token is the only handle the client keeps. Only its hash is
 * stored, so a leaked table cannot be replayed, and a spent attempt is refused
 * on the next submit rather than quietly reused.
 */
import '../public-form-lane-catalogs'
import {
  countAbuseEvent,
  countSubmissions,
  createAttempt,
  getFormByPublicId,
} from '@learning-hub/db/repos/forms'
import {
  attemptDeadline,
  attemptState,
  closureStatus,
  startAttempt,
  startDisclosure,
} from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { clientHashOf, notFound, publicIdParam, rateTracker } from '../../../forms/guard'
import { publicPhaseOf } from '../plain/questions'

export const access = { public: true, scope: 'possession' } as const

/**
 * An unguessable attempt token. `globalThis.crypto` rather than `node:crypto`:
 * this handler also runs in the native webview, where a node import is refused
 * by lint and absent at runtime.
 */
function newAttemptToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24))
  return `fat.${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

const publicHeaders = {
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
  'cache-control': 'no-store',
}

export const POST = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || (form.state !== 'published' && form.state !== 'closed')) return notFound()
  // A form that is not open yet answers like an unknown link: no attempt is created for it.
  if (publicPhaseOf(form) === 'scheduled') return notFound()
  // A public write that creates a row, so it has the same ceiling as submit and upload: the
  // per-link and per-client windows of the form rate tracker, counted before anything is stored.
  if (
    rateTracker.check(`start:${form.id}`, clientHashOf(req), `${Math.random()}`, Date.now()) !==
    'allow'
  ) {
    countAbuseEvent(form.id, 'rate', new Date().toISOString().slice(0, 10))
    return Response.json(
      { error: 'The attempt could not be started', code: 'rate_limited' },
      { status: 429, headers: publicHeaders },
    )
  }
  if (form.timeLimitMinutes === null)
    return Response.json(
      { error: 'This form is not timed', code: 'not_timed' },
      { status: 400, headers: publicHeaders },
    )
  const closure = closureStatus(form as never, countSubmissions(form.id), new Date().toISOString())
  if (!closure.open)
    return Response.json(
      { error: 'This form is not accepting responses', code: 'not_open' },
      { status: 409, headers: publicHeaders },
    )

  const now = new Date().toISOString()
  const clock = startAttempt(form.timeLimitMinutes, now)
  const token = newAttemptToken()
  createAttempt({ formId: form.id, token, minutes: clock.minutes, now })
  return Response.json(
    {
      token,
      startedAt: clock.startedAt,
      deadline: attemptDeadline(clock),
      remainingMs: attemptState(clock, now).remainingMs,
      disclosure: startDisclosure(clock.minutes),
    },
    { status: 201, headers: publicHeaders },
  )
})
