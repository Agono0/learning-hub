/**
 * The list of peers a device has heard from.
 *
 * Kept pure: the host owns the array and replaces it with what these
 * functions return. Announces arrive from several transports and repeat every
 * few seconds, so the same device is merged rather than appended, and peers
 * that stopped announcing age out.
 */
import { negotiateProtocolVersion, type ProtocolSupport } from './protocol'
import {
  DEFAULT_CANDIDATE_TTL_MS,
  DISCOVERY_TRANSPORTS,
  type DiscoveryCandidate,
  type DiscoveryTransport,
} from './types'

function transportRank(transport: DiscoveryTransport): number {
  const rank = DISCOVERY_TRANSPORTS.indexOf(transport)
  return rank < 0 ? DISCOVERY_TRANSPORTS.length : rank
}

function compareCandidates(a: DiscoveryCandidate, b: DiscoveryCandidate): number {
  const byTransport = transportRank(a.transport) - transportRank(b.transport)
  if (byTransport !== 0) return byTransport
  if (a.lastSeenAt !== b.lastSeenAt) return a.lastSeenAt < b.lastSeenAt ? 1 : -1
  const byName = a.name.localeCompare(b.name)
  if (byName !== 0) return byName
  return a.deviceId.localeCompare(b.deviceId)
}

/**
 * Folds two sightings of one device. The newest sighting supplies the
 * descriptive fields, the first sighting keeps the earliest time, the best
 * transport wins, and capabilities accumulate: a peer that stopped
 * advertising one has not lost it.
 */
export function mergeDiscoveryCandidate(
  existing: DiscoveryCandidate,
  incoming: DiscoveryCandidate,
): DiscoveryCandidate {
  const newest = incoming.lastSeenAt >= existing.lastSeenAt ? incoming : existing
  const firstSeenAt =
    existing.firstSeenAt <= incoming.firstSeenAt ? existing.firstSeenAt : incoming.firstSeenAt
  const lastSeenAt =
    existing.lastSeenAt >= incoming.lastSeenAt ? existing.lastSeenAt : incoming.lastSeenAt
  const transport =
    transportRank(incoming.transport) < transportRank(existing.transport)
      ? incoming.transport
      : existing.transport
  const capabilities = Array.from(
    new Set([...existing.capabilities, ...incoming.capabilities]),
  ).sort()
  return { ...newest, firstSeenAt, lastSeenAt, transport, capabilities }
}

export function upsertDiscoveryCandidate(
  candidates: readonly DiscoveryCandidate[],
  incoming: DiscoveryCandidate,
): DiscoveryCandidate[] {
  const next = candidates.slice()
  const index = next.findIndex((candidate) => candidate.deviceId === incoming.deviceId)
  if (index >= 0) {
    next[index] = mergeDiscoveryCandidate(next[index]!, incoming)
  } else {
    next.push(incoming)
  }
  return next.sort(compareCandidates)
}

export function forgetDiscoveryCandidate(
  candidates: readonly DiscoveryCandidate[],
  deviceId: string,
): DiscoveryCandidate[] {
  return candidates.filter((candidate) => candidate.deviceId !== deviceId)
}

/** Drops peers that have not announced within the window, and orders the rest. */
export function pruneStaleCandidates(
  candidates: readonly DiscoveryCandidate[],
  input: { nowMs: number; ttlMs?: number },
): DiscoveryCandidate[] {
  const ttlMs = input.ttlMs ?? DEFAULT_CANDIDATE_TTL_MS
  return candidates
    .filter((candidate) => input.nowMs - Date.parse(candidate.lastSeenAt) <= ttlMs)
    .sort(compareCandidates)
}

export interface PairingCandidateOptions {
  selfDeviceId: string
  support: ProtocolSupport
  nowMs: number
  ttlMs?: number
}

/**
 * What the pairing picker shows: peers that are still announcing, are not
 * this device, and speak a protocol this build can negotiate with.
 */
export function selectPairingCandidates(
  candidates: readonly DiscoveryCandidate[],
  options: PairingCandidateOptions,
): DiscoveryCandidate[] {
  return pruneStaleCandidates(candidates, { nowMs: options.nowMs, ttlMs: options.ttlMs }).filter(
    (candidate) =>
      candidate.deviceId !== options.selfDeviceId &&
      negotiateProtocolVersion(options.support, candidate) !== null,
  )
}
