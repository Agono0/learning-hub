/**
 * The process-wide discovery service (spec 26 DISC-001).
 *
 * One per process, because one multicast socket per process is the whole point. Tests replace
 * this module with a service built on a recording transport.
 */
import { createDiscoveryService } from './discovery-service'

export const discoveryService = createDiscoveryService()
