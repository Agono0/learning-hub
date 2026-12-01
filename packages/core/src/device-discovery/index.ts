/**
 * Learning HUB - local device discovery and pairing (pure, runtime-neutral).
 *
 * Device identity and naming, short pairing codes, the pairing session state
 * machine, the peer registry and the wire protocol. Hosts own the transports
 * (LAN announce, QR, manual code, relay) and the storage.
 */
export * from './types'
export * from './identity'
export * from './pairing-code'
export * from './pairing-session'
export * from './discovery-registry'
export * from './protocol'
export * from './pairing-exchange'
export * from './mediator-url'
