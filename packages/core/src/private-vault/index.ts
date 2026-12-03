export * from './unlock-attempts'
export * from './relock'
export * from './vault-key'
export * from './clipboard'
export * from './access-log'
export * from './reveal'
export * from './capture-note'
export * from './watermark'
export * from './recovery-key'
export * from './key-ring'
export * from './shred'
export * from './at-rest'
export * from './item-links'
export * from './secret-field'
export * from './deletion-record'

// Four names exist in two modules each: space.ts had them first, and the
// storage-floor and usage-view modules added their own copies later. The barrel
// keeps space.ts's version so a barrel consumer never gets an ambiguity; the
// later modules stay importable by their own path.
export { SPACE_LIMITS, USAGE_CATEGORIES, usageView, type UsageRow } from './space'
