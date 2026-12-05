/**
 * @file index.ts
 * @description Links and shares as the intake layer sees them (spec 25, PLAT-540, PLAT-545,
 * PLAT-547, PLAT-548): what a deep link points at, whether a payload is accepted, and what an
 * outgoing share would carry.
 *
 * Settings > Platform intake shows these answers before anything is handed to the capture flow,
 * so a link that would be rejected and a file that is too large say so on the screen instead of
 * failing later. Pure, no I/O; the route supplies the clock.
 */
import {
  DEEP_LINK_ACTIONS,
  MAX_DEEP_LINK_BYTES,
  buildDeepLink,
  parseDeepLink,
  utf8ByteLength,
  type DeepLinkActionId,
} from '../platform-intake/deep-link'
import {
  LINK_RATE_PER_SECOND,
  blockingReason,
  createHoldingQueue,
  createRateLimiter,
  type AppGateState,
  type GateBlock,
} from '../platform-intake/link-gate'
import {
  SHARE_LIMITS,
  checkOutgoingShare,
  classifyIncomingShare,
  previewShare,
  stripShareMetadata,
  type IncomingShareDecision,
  type OutgoingShareDecision,
  type ShareKind,
} from '../platform-intake/share-intake'

/** One action the app answers to, with a working example the screen can offer. */
export interface LinkActionSummary {
  action: DeepLinkActionId
  path: string
  confirmRequired: boolean
  needsAccount: boolean
  example: string
}

/**
 * Sample values for the actions whose parameters are required, so an example is a link the app
 * would accept rather than a link that fails its own parser. An action added without a sample here
 * shows no example instead of a broken one.
 */
const SAMPLE_PARAMS: Partial<Record<DeepLinkActionId, Record<string, string>>> = {
  search: { q: 'fractions' },
}

/** Every deep-link action, with an example link built by the same builder the app uses. */
export function listLinkActions(): LinkActionSummary[] {
  return (Object.keys(DEEP_LINK_ACTIONS) as DeepLinkActionId[]).map((action) => {
    const def = DEEP_LINK_ACTIONS[action]
    return {
      action,
      path: def.path,
      confirmRequired: def.confirmRequired,
      needsAccount: def.needsAccount,
      example: buildDeepLink(action, SAMPLE_PARAMS[action] ?? {}),
    }
  })
}

export interface DeepLinkInspection {
  ok: boolean
  /** Bytes the link occupies, and the cap it is measured against. */
  bytes: number
  limitBytes: number
  /** Set when the link parses: the in-app route it opens. */
  route?: string
  confirmRequired?: boolean
  needsAccount?: boolean
  /** Set when it does not parse: the rule's own rejection code. */
  reason?: string
}

/**
 * Inspect a link the person pasted. Parsing is the intake rule itself, so a link that shows a
 * route here is a link the app accepts, and a rejection names the rule that refused it.
 */
export function inspectDeepLink(raw: string): DeepLinkInspection {
  const parsed = parseDeepLink(raw)
  const bytes = utf8ByteLength(raw)
  if (parsed.ok) {
    return {
      ok: true,
      bytes,
      limitBytes: MAX_DEEP_LINK_BYTES,
      route: parsed.route,
      confirmRequired: parsed.confirmRequired,
      needsAccount: parsed.needsAccount,
    }
  }
  return { ok: false, bytes, limitBytes: MAX_DEEP_LINK_BYTES, reason: parsed.reason }
}

/** Why a link cannot run yet, or null when it can (PLAT-540). */
export function linkBlockedBy(state: AppGateState, needsAccount: boolean): GateBlock | null {
  return blockingReason(state, needsAccount)
}

export interface SharedPayloadInspection {
  decision: IncomingShareDecision
  /** What the capture flow would keep and drop from the sample, when one is supplied. */
  preview: { kept: string[]; dropped: string[]; sizeBytes: number } | null
  /** The same sample after metadata stripping, when one is supplied. */
  stripped: unknown
  limits: typeof SHARE_LIMITS
}

/**
 * Classify an incoming share before any of it is read, and show what the capture flow would keep
 * from a sample object (PLAT-202, PLAT-552).
 */
export function inspectSharedPayload(input: {
  kind: ShareKind
  mime?: string
  sizeBytes: number
  sample?: unknown
  includeMetadata?: boolean
}): SharedPayloadInspection {
  const hasSample = input.sample !== undefined && input.sample !== null
  return {
    decision: classifyIncomingShare({
      kind: input.kind,
      mime: input.mime,
      sizeBytes: input.sizeBytes,
    }),
    preview: hasSample ? previewShare(input.sample, input.includeMetadata === true) : null,
    stripped: hasSample ? stripShareMetadata(input.sample, input.includeMetadata === true) : null,
    limits: SHARE_LIMITS,
  }
}

/** Whether an outgoing share fits, and what to suggest when it does not (PLAT-548). */
export function inspectOutgoingShare(input: {
  sizeBytes: number
  clipboard: boolean
  targetLimitBytes?: number | null
}): OutgoingShareDecision {
  return checkOutgoingShare({
    sizeBytes: input.sizeBytes,
    clipboard: input.clipboard,
    targetLimitBytes: input.targetLimitBytes ?? undefined,
  })
}

export interface IntakeGate {
  /** False when this source is over the per-second link budget; the caller refuses with a 429. */
  allow(nowMs: number, source: string): boolean
  dropped(): number
  /** Hold one link while the app cannot act on it, and release it when it can. */
  hold(item: string, needsAccount: boolean, nowMs: number): void
  release(state: AppGateState, nowMs: number): string | null
  isHolding(nowMs: number): boolean
  limitPerSecond: number
}

/** A rate limiter plus a one-slot hold queue, wired the way the intake route uses them. */
export function createIntakeGate(): IntakeGate {
  const limiter = createRateLimiter()
  const queue = createHoldingQueue<string>()
  return {
    allow: (nowMs, source) => limiter.allow(nowMs, source),
    dropped: () => limiter.dropped(),
    hold: (item, needsAccount, nowMs) => queue.hold(item, needsAccount, nowMs),
    release: (state, nowMs) => queue.release(state, nowMs),
    isHolding: (nowMs) => queue.isHolding(nowMs),
    limitPerSecond: LINK_RATE_PER_SECOND,
  }
}
