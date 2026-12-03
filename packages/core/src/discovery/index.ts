/**
 * Local discovery over mDNS and DNS-SD (spec 26-local-sync-device-discovery).
 *
 * The wire layer, naming, TXT metadata, probing, announcing, the cache, browsing, responder rules
 * and the controller. Sockets stay behind `DiscoveryPacketTransport`; nothing here opens one.
 */
export * from './constants'
export * from './wire'
export * from './naming'
export * from './txt'
export * from './probe'
export * from './announce'
export * from './cache'
export * from './browse'
export * from './browser'
export * from './responder'
export * from './peers'
export * from './controller'
