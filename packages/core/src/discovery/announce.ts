/**
 * Announcing and goodbyes (spec 26-local-sync-device-discovery: DISC-004, DISC-005, DISC-009).
 *
 * After probing succeeds a device announces its records unsolicited; on a clean shutdown it sends
 * the same records with TTL 0 so peers drop it in about a second instead of waiting out the cache.
 *
 * Rules encoded here:
 * - Unique records carry the cache-flush bit (DISC-004 rule 4).
 * - A goodbye is the same record set with TTL 0 (DISC-004 rule 2); receivers wait one second
 *   before deleting, which is the cache's job, not this module's (DISC-004 rule 3).
 * - SRV priority and weight are both zero where no preference exists (DISC-009 rule 4), and the
 *   port always comes from the listener's granted port, never a constant (DISC-009 rule 5).
 */
import { HOST_RECORD_TTL_SECONDS, OTHER_RECORD_TTL_SECONDS, SERVICE_TYPE } from './constants'
import type { DiscoveryTxt } from './txt'
import { encodeTxt } from './txt'
import type { DnsResourceRecord } from './wire'

export interface AdvertisedService {
  instanceName: string
  /** The port the listener actually bound (DISC-009 rule 5). */
  port: number
  /** The host name peers resolve the SRV target to, for example `device-name.local.`. */
  hostName: string
  /** The host's link-local address records, published as additionals. */
  addresses: string[]
  txt: DiscoveryTxt
  priority?: number
  weight?: number
}

/** PTR, SRV and TXT records for one service instance, ready to announce (DISC-004 rule 1). */
export function serviceRecords(service: AdvertisedService): DnsResourceRecord[] {
  const instance = `${service.instanceName}.${SERVICE_TYPE}`
  return [
    {
      name: SERVICE_TYPE,
      ttl: OTHER_RECORD_TTL_SECONDS,
      data: { type: 'PTR', target: instance },
    },
    {
      name: instance,
      ttl: HOST_RECORD_TTL_SECONDS,
      flush: true,
      data: {
        type: 'SRV',
        priority: service.priority ?? 0,
        weight: service.weight ?? 0,
        port: service.port,
        target: service.hostName,
      },
    },
    {
      name: instance,
      ttl: OTHER_RECORD_TTL_SECONDS,
      flush: true,
      data: { type: 'TXT', entries: encodeTxt(service.txt) },
    },
  ]
}

/** Address records for the host, published as additionals so a resolve needs no second query. */
export function addressRecords(service: AdvertisedService): DnsResourceRecord[] {
  return service.addresses.map((address) => ({
    name: service.hostName,
    ttl: HOST_RECORD_TTL_SECONDS,
    flush: true,
    data: address.includes(':')
      ? ({ type: 'AAAA', address } as const)
      : ({ type: 'A', address } as const),
  }))
}

/** The goodbye set: the same records with TTL 0 (DISC-004 rule 2). */
export function goodbyeRecords(records: DnsResourceRecord[]): DnsResourceRecord[] {
  return records.map((record) => ({ ...record, ttl: 0 }))
}
