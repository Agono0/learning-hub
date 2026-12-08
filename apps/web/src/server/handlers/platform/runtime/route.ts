/**
 * /api/platform/runtime (spec 25, unit T4): the capability layer answering for itself.
 *
 * GET   the runtime report for this device: what the battery, thermal, shell, widget, file, network
 *       and offline rules will do right now. Every statement is the return value of the rule module
 *       that decides it, so Settings > Platform runtime renders behaviour rather than a description
 *       of it.
 * POST  one question about the outbox the browser is holding: the rows with their ages and reasons,
 *       the batch a drain would send, or the state after a batch came back. Nothing here writes: the
 *       queue lives in the browser and this route only answers about the copy it was handed.
 *
 * Every method needs an owner principal: no credential is 401, a session of anyone but the owner is
 * 403. The report is computed from the request's own headers and the values the caller states about
 * its device; the route stores nothing and logs nothing about the device.
 */
import {
  applyDrainResults,
  beginDrain,
  buildOutboxView,
  buildRuntimeReport,
  type RuntimeReportInput,
} from '@learning-hub/core/platform-runtime'
import { z } from 'zod'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { createAppTranslator, numeralsPreference } from '@/lib/app-translator'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const noStore = { 'cache-control': 'no-store' }

/** A JSON body no larger than this, so a queue dump cannot be used to stream work at the route. */
const MAX_BODY_BYTES = 128 * 1024

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function numberParam(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

function boolParam(raw: string | null, fallback = false): boolean {
  if (raw === null) return fallback
  return raw === '1' || raw === 'true'
}

/** The report the screen renders, from the request's headers and the device's own readings. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  const url = new URL(req.url)
  const params = url.searchParams

  // The outbox view for a queue with nothing in it, which is the settings screen's mount read. It
  // needs no rows from the browser, so it is a GET; a queue with rows still posts them, because the
  // server cannot see what the browser is holding (#5186).
  if (params.get('action') === 'outbox') {
    const connection = oneOf(
      params.get('connection'),
      ['online', 'offline', 'server_down'] as const,
      'online',
    )
    // The reader's own numerals, through the factory's sanitizer, exactly as the POST path below
    // does it (#5186 follow-up). An empty string here meant "auto": a reader who chose Arabic-Indic
    // digits got Latin ones from this mount read while the posted view honoured the choice, so the
    // same screen wrote numbers two ways depending on whether the queue was empty.
    const t = createAppTranslator(
      params.get('locale') ?? 'en',
      numeralsPreference(params.get('numerals')),
      { grouping: true },
    )
    const view = buildOutboxView([], { nowMs: Date.now(), connection, appInForeground: true, t })
    return Response.json({ ok: true, view }, { headers: noStore })
  }

  const input: Partial<RuntimeReportInput> = {
    locale: params.get('locale') ?? req.headers.get('accept-language')?.split(',')[0] ?? 'en',
    batteryLevel: numberParam(params.get('battery')),
    batteryCharging: params.get('charging') === null ? null : params.get('charging') === '1',
    batteryThreshold: numberParam(params.get('threshold')) ?? 15,
    thermal: oneOf(
      params.get('thermal'),
      ['unknown', 'nominal', 'fair', 'serious', 'critical'] as const,
      'unknown',
    ),
    platformOnline: boolParam(params.get('online'), true),
    probeReachable: boolParam(params.get('probe'), true),
    apiReachable: boolParam(params.get('api'), true),
    keepAwakeRequested: boolParam(params.get('keepAwake')),
    sessionRunning: boolParam(params.get('session')),
    sessionRemainingMs: numberParam(params.get('remaining')) ?? 0,
    taskTitle: params.get('task'),
    appLocked: boolParam(params.get('locked')),
    signedIn: boolParam(params.get('signedIn'), true),
    installed: boolParam(params.get('installed')),
    installHintDismissed: boolParam(params.get('installDismissed')),
    widgetFailures: numberParam(params.get('widgetFailures')) ?? 0,
    offlineQuery: params.get('q') ?? '',
    queuedBytes: numberParam(params.get('queuedBytes')) ?? 0,
    onWifi: boolParam(params.get('wifi'), true),
    wifiOnly: boolParam(params.get('wifiOnly')),
    lastFailure: {
      status: numberParam(params.get('status')) ?? undefined,
      code: params.get('code') ?? undefined,
    },
  }

  const report = buildRuntimeReport(input)
  return Response.json(
    {
      ok: true,
      connection: report.connection,
      sections: report.sections,
      // The input is echoed so the screen can show the reading each statement came from.
      input: {
        locale: report.input.locale,
        batteryLevel: report.input.batteryLevel,
        batteryCharging: report.input.batteryCharging,
        thermal: report.input.thermal,
        platformOnline: report.input.platformOnline,
        probeReachable: report.input.probeReachable,
        apiReachable: report.input.apiReachable,
      },
    },
    { headers: noStore },
  )
})

/**
 * The queue the browser hands over, translated into the shape the view reads.
 *
 * Two shapes meet here and they are not the same one (#7569). `apps/web/src/lib/offline-queue.ts`
 * stores a write as what a replay needs: `id`, `path`, `method`, `body`, `createdAt`, `attempts`,
 * `nextAttemptAt` and `label`, because the queue's job is to send that request again.
 * `buildOutboxView` reads what the screen needs: `id`, `kind`, `itemId`, `payload`, `createdAtMs`,
 * `attempts`, `state`, `reason` and `idempotencyKey`. Nothing produced the second shape, so a check
 * that required it emptied every queue the browser sent, and the panel read "Nothing is waiting"
 * however much was queued.
 *
 * The browser's shape is the one that is right: it is the persisted queue, and the drain replays it.
 * So the translation lives here, at the boundary, and the check stays strict - an entry with no id,
 * no path, no known method or no creation time is not a queued write and is dropped.
 */
const QUEUE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'] as const

type OutboxQueue = Parameters<typeof buildOutboxView>[0]

function outboxEntry(entry: Record<string, unknown>): OutboxQueue[number] | null {
  if (typeof entry.id !== 'string' || entry.id === '') return null
  if (typeof entry.path !== 'string' || entry.path === '') return null
  if (typeof entry.createdAt !== 'number' || !Number.isFinite(entry.createdAt)) return null
  const method = typeof entry.method === 'string' ? entry.method.toUpperCase() : ''
  if (!(QUEUE_METHODS as readonly string[]).includes(method)) return null
  const label = typeof entry.label === 'string' ? entry.label.trim() : ''
  return {
    id: entry.id,
    // The browser's label is the reader's own words ("saved card"); with none, the request itself
    // is the most specific true thing to show, because the queue stores no other name for the write.
    kind: label !== '' ? label : `${method} ${entry.path}`,
    // The path is the thing the write changes: the queue keeps no record id, and two writes to one
    // path are two writes to one thing, which is what `itemId` is for.
    itemId: entry.path,
    payload: entry.body,
    createdAtMs: entry.createdAt,
    attempts:
      typeof entry.attempts === 'number' && Number.isFinite(entry.attempts) ? entry.attempts : 0,
    // A refused write never reaches this list: the queue drops a 4xx permanently and keeps no
    // reason (its own rule, `offline-queue.ts`). What it holds is a write still waiting, possibly
    // backing off after a network failure, so every entry here is pending.
    state: 'pending' as const,
    idempotencyKey: entry.id,
  }
}

function queueFrom(value: unknown): OutboxQueue {
  if (!Array.isArray(value)) return []
  const entries: OutboxQueue[number][] = []
  for (const raw of value.slice(0, 200)) {
    if (!raw || typeof raw !== 'object') continue
    const entry = outboxEntry(raw as Record<string, unknown>)
    if (entry) entries.push(entry)
  }
  return entries
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  // `readJson` takes a schema: zod at the boundary, as every other route does. The body is checked
  // field by field below, so the schema is `z.unknown()`; the size cap is the route's own, because
  // a queue dump is legitimately larger than the default body limit.
  const body = await readJson(req, z.unknown(), { maxBytes: MAX_BODY_BYTES })
  if (!body || typeof body !== 'object') {
    return Response.json(
      { ok: false, error: 'a JSON object body is required' },
      { status: 400, headers: noStore },
    )
  }
  if (JSON.stringify(body).length > MAX_BODY_BYTES) {
    return Response.json(
      { ok: false, error: `the queue is larger than ${MAX_BODY_BYTES} bytes` },
      { status: 413, headers: noStore },
    )
  }

  const record = body as Record<string, unknown>
  const action = typeof record.action === 'string' ? record.action : ''
  const queue = queueFrom(record.queue)
  const connection = oneOf(
    typeof record.connection === 'string' ? record.connection : null,
    ['online', 'offline', 'server_down'] as const,
    'online',
  )
  const nowMs = typeof record.nowMs === 'number' ? record.nowMs : Date.now()
  const locale = typeof record.locale === 'string' ? record.locale : 'en'
  // The drain's two lines are copy now, so the handler hands down a translator rather than a locale.
  // This route has no settings store, but it is told the reader's numerals in the body, so it passes
  // that through the factory's own sanitizer rather than answering in digits the reader did not pick.
  const t = createAppTranslator(locale, numeralsPreference(record.numerals), { grouping: true })
  const appInForeground = record.appInForeground !== false
  const drain =
    record.drain && typeof record.drain === 'object'
      ? (record.drain as Parameters<typeof buildOutboxView>[1]['drain'])
      : undefined

  switch (action) {
    case 'outbox': {
      const view = buildOutboxView(queue, { nowMs, connection, drain, appInForeground, t })
      return Response.json({ ok: true, view }, { headers: noStore })
    }
    case 'drain-plan': {
      const plan = beginDrain(queue, { nowMs, connection, drain, appInForeground, t })
      return Response.json(
        { ok: true, batch: plan.batch, state: plan.state, event: plan.event ?? null },
        { headers: noStore },
      )
    }
    case 'drain-result': {
      const outcomes = Array.isArray(record.outcomes)
        ? record.outcomes
            .filter(
              (entry): entry is Record<string, unknown> =>
                Boolean(entry) && typeof entry === 'object' && typeof entry.id === 'string',
            )
            .map((entry) => ({
              id: entry.id as string,
              ok: entry.ok === true,
              reason: typeof entry.reason === 'string' ? entry.reason : undefined,
            }))
        : []
      const state =
        record.drain && typeof record.drain === 'object'
          ? (record.drain as Parameters<typeof applyDrainResults>[1])
          : { running: true, paused: false, total: queue.length, saved: 0, failed: 0 }
      const result = applyDrainResults(queue, state, outcomes, t)
      return Response.json(
        {
          ok: true,
          queue: result.queue,
          state: result.state,
          summary: result.summary,
          event: result.event ?? null,
        },
        { headers: noStore },
      )
    }
    default:
      return Response.json(
        { ok: false, error: 'unknown action: expected outbox, drain-plan or drain-result' },
        { status: 400, headers: noStore },
      )
  }
})
