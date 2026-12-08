/**
 * The platform server's rules, asked as the questions a person asks (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * Every rule in this directory answers a question an operator has at three in the morning, but each
 * one answers it in the vocabulary of its own module: `findRoute` returns a discriminated union,
 * `shouldPruneSubscription` returns a boolean. A screen that prints those names is a screen for the
 * person who wrote them, not for the person debugging a deployment.
 *
 * So this module states each question once, in the words it is asked in, and answers it with the
 * rule that decides it. Nothing here is a second implementation: every answer is computed by calling
 * the module that owns the rule. What it adds is the shape a screen can render - a row per case, a
 * label per row, and a sentence saying why - so a reader learns something instead of reading a
 * function name.
 *
 * What it does not do, stated because a diagnostics screen that invents data is worse than none: it
 * sends nothing and calls nothing. Every answer is a table lookup or a pure rule applied to input the
 * reader typed.
 */

import {
  errorEnvelope,
  exceededBodyLimit,
  issueDetail,
  INVALID_BODY_MESSAGE,
  INVALID_JSON_MESSAGE,
  INVALID_QUERY_MESSAGE,
  MAX_BODY_BYTES,
  PAYLOAD_TOO_LARGE_STATUS,
  type ErrorEnvelope,
} from './http'
import { isLivenessPayload } from './entry'
import {
  afterAttempt,
  delayBeforeAttempt,
  isRetryableStatus,
  DEFAULT_RETRY_POLICY,
  type DeliveryOutcome,
  type RetryPolicy,
} from './retry'
import { findRoute, notFoundMessage, type RouteLike } from './routing'
import {
  buildPushPayload,
  shouldPruneSubscription,
  summarizePush,
  UNCONFIGURED_RESULT,
  type PushResult,
} from './push'
import { isLivenessProbe, sameOrigin } from './verdict'
import {
  POLICY_SCHEMA,
  existingDataReadable,
  organizationEndpointAllowed,
  parsePolicyPayload,
  policyEventFields,
  resolveBooleanConflict,
} from '../platform-policy/policy'

/** A request target turned into a URL, without inventing a host: the path is all a lookup needs. */
function targetUrl(path: string): URL {
  const withSlash = path.startsWith('/') ? path : `/${path}`
  return new URL(withSlash, 'http://127.0.0.1')
}

/* -------------------------------------------------------------------------- */
/* Which route answers this path?                                              */
/* -------------------------------------------------------------------------- */

export type RouteProbe =
  | {
      kind: 'match'
      /** Position in the table, which is also the precedence order. */
      index: number
      method: string
      /** The literal path, or null when the route matches by pattern. */
      path: string | null
      /** True when the winner is a pattern route, which is how a dynamic segment answers. */
      pattern: boolean
    }
  | { kind: 'miss'; line: string }

/**
 * "Which route would answer this request?"
 *
 * The answer is the first entry whose method matches and whose path or matcher accepts the URL, in
 * table order, which is what the dispatcher does. A miss carries the 404 line the server writes, so
 * the screen can show the exact text a client would receive.
 */
export function probeRoute(table: readonly RouteLike[], method: string, path: string): RouteProbe {
  const url = targetUrl(path)
  const found = findRoute(table, method, url)
  if (found.kind === 'not-found') return { kind: 'miss', line: notFoundMessage(found.method, url) }
  return {
    kind: 'match',
    index: found.index,
    method: found.route.method,
    path: found.route.path ?? null,
    pattern: found.route.path === undefined,
  }
}

/* -------------------------------------------------------------------------- */
/* Is this request the one route that answers without a token?                 */
/* -------------------------------------------------------------------------- */

export interface LivenessRow {
  /** The request as a person would write it. */
  request: string
  /** True when the guard treats it as the unauthenticated probe. */
  isProbe: boolean
  /** What the caller gets, in words. */
  answers: string
}

export interface LivenessProbeAnswer {
  rows: LivenessRow[]
  /** The two bodies, checked against the rule that the probe answers exactly one key. */
  bodyChecks: Array<{ body: string; exact: boolean }>
}

/**
 * "Is this the liveness probe, and what does it answer?"
 *
 * The probe is the only request the guard lets through without a token, so the difference between
 * `/healthz` and `/healthz?x=1` - and between GET and POST on the same path - decides whether a load
 * balancer sees a process that is up or a 401.
 */
export function probeLiveness(
  requests: readonly { method: string; url: string }[],
): LivenessProbeAnswer {
  const rows = requests.map((request) => {
    const probe = isLivenessProbe({ method: request.method, url: request.url })
    return {
      request: `${request.method.toUpperCase()} ${request.url}`,
      isProbe: probe,
      answers: probe ? '{"ok":true}, without a token' : 'behind the token, like every other route',
    }
  })
  return {
    rows,
    bodyChecks: [
      { body: '{"ok":true}', exact: isLivenessPayload({ ok: true }) },
      { body: '{"ok":true,"db":"…"}', exact: isLivenessPayload({ ok: true, db: '…' }) },
    ],
  }
}

/* -------------------------------------------------------------------------- */
/* Why was this origin refused?                                                */
/* -------------------------------------------------------------------------- */

/**
 * Why the guard would or would not call an origin same-origin, as the facts rather than a sentence
 * (#7903): the panel that reports a 403 composes the words in the reader's language.
 */
export type OriginWhy =
  | { code: 'same' }
  | { code: 'notUrl' }
  | { code: 'scheme'; protocol: string }
  | { code: 'userinfo' }
  | { code: 'path' }
  | { code: 'query' }
  | { code: 'host'; originHost: string; host: string }
  | { code: 'port'; originPort: string; hostPort: string }

export interface OriginProbe {
  origin: string
  host: string
  sameOrigin: boolean
  why: OriginWhy
}

/**
 * "Would the guard call this Origin same-origin to this Host?"
 *
 * The comparison is stricter than it looks and that is the point: only `http:` origins count, an
 * origin may carry no userinfo, path, query or hash, and the port defaults to 80 - so an `https://`
 * origin against a host that names 443 is NOT same-origin, and has to be allow-listed.
 */
export function probeOrigin(origin: string, host: string): OriginProbe {
  const [hostname, port = ''] = splitHost(host)
  let parsed: URL | null = null
  try {
    parsed = new URL(origin)
  } catch {
    return { origin, host, sameOrigin: false, why: { code: 'notUrl' } }
  }
  const same = sameOrigin(origin, { hostname, port })
  if (same) {
    return { origin, host, sameOrigin: true, why: { code: 'same' } }
  }
  const why = (): OriginWhy => {
    if (parsed!.protocol !== 'http:') return { code: 'scheme', protocol: parsed!.protocol }
    if (parsed!.username || parsed!.password) return { code: 'userinfo' }
    if (parsed!.pathname !== '/') return { code: 'path' }
    if (parsed!.search || parsed!.hash) return { code: 'query' }
    if (parsed!.hostname.replace(/\.$/, '').toLowerCase() !== hostname) {
      return { code: 'host', originHost: parsed!.hostname, host: hostname }
    }
    return { code: 'port', originPort: parsed!.port || '80', hostPort: port || '80' }
  }
  return { origin, host, sameOrigin: false, why: why() }
}

function splitHost(host: string): [string, string] {
  const trimmed = host.trim()
  const at = trimmed.lastIndexOf(':')
  if (at === -1) return [trimmed.toLowerCase(), '']
  return [trimmed.slice(0, at).toLowerCase(), trimmed.slice(at + 1)]
}

/* -------------------------------------------------------------------------- */
/* Is this answer retried, and when is the next attempt?                       */
/* -------------------------------------------------------------------------- */

export interface RetryProbe {
  status: number
  /** True when this status is worth another attempt at all. */
  retryable: boolean
  /** What the policy does after the first attempt with this status. */
  decision: DeliveryOutcome
  /** Every delay the policy would wait, in order, for a failure that keeps retrying. */
  timeline: Array<{ attempt: number; delayMs: number }>
  /** Total time the delays add up to, excluding the requests themselves. */
  totalWaitMs: number
}

/**
 * "The endpoint answered this status. Is it retried, and when is the next attempt?"
 *
 * A 4xx that is not 408 or 429 is the subscriber's own answer: retrying it is a slow way of ignoring
 * what they said. A 503 is worth the full schedule, which this reports delay by delay.
 */
export function probeRetry(status: number, policy: RetryPolicy = DEFAULT_RETRY_POLICY): RetryProbe {
  const timeline: Array<{ attempt: number; delayMs: number }> = []
  for (let attempt = 1; attempt < policy.maxAttempts; attempt++) {
    timeline.push({ attempt, delayMs: delayBeforeAttempt(attempt, policy) })
  }
  return {
    status,
    retryable: isRetryableStatus(status, policy),
    decision: afterAttempt(status, 1, policy),
    timeline,
    totalWaitMs: timeline.reduce((sum, row) => sum + row.delayMs, 0),
  }
}

/* -------------------------------------------------------------------------- */
/* What does the server refuse a bad request with?                             */
/* -------------------------------------------------------------------------- */

export interface RefusalRow {
  /** The case, in the words a client would describe it in. */
  case: string
  status: number
  envelope: ErrorEnvelope
  /** True when this refusal is the body limit being crossed, which is decided by size. */
  overLimit: boolean
}

/**
 * "What status and what body does a client get back when its request is refused?"
 *
 * Four refusals, each the exact envelope the server writes: a body over the limit, JSON that does
 * not parse, a body that parses but fails validation, and query parameters that do not fit. The
 * over-limit row is computed by asking the size rule, so the screen cannot drift from it.
 */
export function refusalRows(limit: number = MAX_BODY_BYTES): RefusalRow[] {
  const overLimit = exceededBodyLimit(limit + 1, limit)
  return [
    {
      case: `a body larger than ${Math.round(limit / 1024)} KiB`,
      status: PAYLOAD_TOO_LARGE_STATUS,
      envelope: errorEnvelope('Request body too large', { maxBytes: limit }),
      overLimit,
    },
    {
      case: 'a body that is not valid JSON',
      status: 400,
      envelope: errorEnvelope(INVALID_JSON_MESSAGE),
      overLimit: false,
    },
    {
      case: 'a body that fails validation',
      status: 400,
      envelope: errorEnvelope(
        INVALID_BODY_MESSAGE,
        issueDetail([
          { path: ['cards', 0, 'title'], message: 'Required' },
          { path: ['dueAt'], message: 'Invalid date' },
        ]),
      ),
      overLimit: false,
    },
    {
      case: 'query parameters that do not fit',
      status: 400,
      envelope: errorEnvelope(INVALID_QUERY_MESSAGE),
      overLimit: false,
    },
  ]
}

/* -------------------------------------------------------------------------- */
/* Is this failed push subscription deleted or kept?                           */
/* -------------------------------------------------------------------------- */

export interface PushProbe {
  rows: Array<{ status: number; action: 'prune' | 'keep'; reason: string }>
  /** The keys a push payload actually carries. */
  payload: Record<string, string>
  /**
   * What a run with one send, one pruned endpoint and one transient failure reports.
   *
   * `kept` and `attempted` are here because a run's report is sent and pruned only, and a reader
   * looking at three events needs the third one accounted for rather than missing.
   */
  mixedRun: PushResult & { kept: number; attempted: number }
  /** What a run reports when the VAPID pair is missing and nothing was attempted. */
  unconfigured: PushResult
}

/**
 * "A push send failed with this status. Is the subscription deleted, or kept for the next run?"
 *
 * 404 and 410 are the push service saying the endpoint is gone, so the row is pruned. Everything
 * else is kept: a transient 500 must not delete a working subscription.
 */
export function probePush(statuses: readonly number[] = [404, 410, 500, 429]): PushProbe {
  const outcomes = ['sent', 'pruned', 'failed'] as const
  const summary = summarizePush(outcomes)
  return {
    rows: statuses.map((status) => {
      const prune = shouldPruneSubscription(status)
      return {
        status,
        action: prune ? 'prune' : 'keep',
        reason: prune
          ? 'the push service says this endpoint no longer exists'
          : 'a failure that may pass, so the subscription stays',
      }
    }),
    payload: buildPushPayload({ title: 'Your week', body: '42 reviews, 95 minutes of focus' }),
    mixedRun: {
      ...summary,
      kept: outcomes.filter((outcome) => outcome === 'failed').length,
      attempted: outcomes.length,
    },
    unconfigured: UNCONFIGURED_RESULT,
  }
}

/* -------------------------------------------------------------------------- */
/* What does this managed-policy payload resolve to?                           */
/* -------------------------------------------------------------------------- */

export interface PolicyProbe {
  /** Values the payload sets, after malformed and unknown keys are dealt with. */
  accepted: Record<string, boolean | string>
  /** Keys whose value had the wrong type, which keeps the last good value. */
  rejected: string[]
  /** The keys an install may set, so an operator can see what a payload could have said. */
  knownKeys: string[]
  /** One conflict, resolved: the more restrictive value wins and the conflict is reported. */
  conflict: {
    first: boolean
    second: boolean
    value: boolean | undefined
    conflict: boolean
    rule: string
  }
  /** Existing data created with a disabled feature stays readable. */
  existingDataReadable: boolean
  /** No organization-bound network call exists in v1. */
  organizationEndpointAllowed: boolean
  /** What a policy event log line may carry. */
  eventFields: string[]
}

/**
 * "What does this policy payload resolve to, and when two sources disagree, which wins?"
 *
 * The sample payload carries one malformed value on purpose: a string where the schema wants a
 * boolean, which is rejected so the last good value survives, and one unknown key, which is dropped
 * silently. The conflict is the ordinary case of a device saying yes and the cloud saying no.
 */
export function probePolicy(payload: Record<string, unknown> = {}): PolicyProbe {
  const sample =
    Object.keys(payload).length > 0
      ? payload
      : { 'local-sync.disabled': true, 'export.disabled': 'yes', 'unknown.key': 1 }
  const parsed = parsePolicyPayload(sample)
  const resolved = resolveBooleanConflict(false, true)
  return {
    accepted: parsed.values,
    rejected: parsed.rejected,
    knownKeys: Object.keys(POLICY_SCHEMA),
    conflict: {
      first: false,
      second: true,
      value: resolved.value,
      conflict: resolved.conflict,
      rule: 'when two sources disagree the more restrictive value wins, and the conflict is logged',
    },
    existingDataReadable: existingDataReadable(),
    organizationEndpointAllowed: organizationEndpointAllowed(),
    eventFields: [...policyEventFields()],
  }
}
