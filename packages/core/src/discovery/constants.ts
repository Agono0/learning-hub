/**
 * Local discovery constants (spec 26-local-sync-device-discovery: DISC-001, DISC-005, DISC-007,
 * DISC-008, DISC-009, DISC-037, DISC-065, DISC-072).
 *
 * One place for every number the querier, the responder and the controller share, so the two
 * sides of discovery can never drift (DISC-065 rule 1). Values marked proposal are ours; the
 * RFC-sourced ones cite the entry that verified them.
 *
 * The service type is provisional (DISC-065 rule 2). DISC-065 proposes `_lhub._udp.local.` and
 * DISC-007 rule 8 proposes `_learninghub-sync._tcp`; the naming entry wins because the LAN
 * listener that sessions connect to is TCP (LSYN-017). Nothing here may hardcode the string:
 * responder and querier both read `SERVICE_TYPE`.
 */
/** mDNS port (RFC 6762 section 3). */
export const MDNS_PORT = 5353

/** Link-local multicast groups a querier joins (RFC 6762 section 3). */
export const MDNS_GROUP_V4 = '224.0.0.251'
export const MDNS_GROUP_V6 = 'ff02::fb'

/** The single DNS-SD service label and the fully qualified type (DISC-065 rule 1). */
export const SERVICE_LABEL = '_learninghub-sync'
export const SERVICE_DOMAIN = 'local.'
export const SERVICE_TYPE = `${SERVICE_LABEL}._tcp.${SERVICE_DOMAIN}`

/** DNS wire constants used by the codec. */
export const DNS_CLASS_IN = 1
export const DNS_TYPE_A = 1
export const DNS_TYPE_PTR = 12
export const DNS_TYPE_TXT = 16
export const DNS_TYPE_AAAA = 28
export const DNS_TYPE_SRV = 33
export const DNS_TYPE_ANY = 255

/** Record lifetimes: host-tied records 120 s, everything else 75 min (DISC-005 rules 1 and 2). */
export const HOST_RECORD_TTL_SECONDS = 120
export const OTHER_RECORD_TTL_SECONDS = 4500

/** Peer-supplied TTLs are clamped to this window (DISC-072 rule 3). */
export const CACHE_TTL_FLOOR_SECONDS = 120
export const CACHE_TTL_CEILING_SECONDS = 7200

/** A cached record is re-queried at this fraction of its TTL (DISC-005 rule 3). */
export const REFRESH_RATIO = 0.8

/** A goodbye is honoured after this grace window, so a live responder can rescue it (DISC-004 rule 3). */
export const GOODBYE_GRACE_MS = 1000

/** Probing: three probes 250 ms apart after a random delay under 250 ms (DISC-002 rules 2 and 3). */
export const PROBE_COUNT = 3
export const PROBE_INTERVAL_MS = 250
export const PROBE_FIRST_DELAY_MAX_MS = 250

/** Browsing: repetitions at least one second apart and never shrinking (DISC-037 rules 1 and 3). */
export const BROWSE_FIRST_INTERVAL_MS = 1000
export const ONESHOT_BURST_COUNT = 3
export const ONESHOT_INTERVAL_MS = 1000

/** A scan with no peers leaves the Scanning state after one window (DISC-010 rule 5). */
export const SCAN_WINDOW_MS = 10_000

/** Instance-name budget: 30 characters, 63 octets per label, 255 octets per name (DISC-007). */
export const MAX_INSTANCE_CHARS = 30
export const MAX_LABEL_OCTETS = 63
export const MAX_DNS_NAME_OCTETS = 255

/** TXT budgets: the required key set fits 200 bytes, 400 publishes, 1300 is never sent (DISC-008). */
export const TXT_REQUIRED_CAP_BYTES = 200
export const TXT_PUBLISH_CAP_BYTES = 400
export const TXT_HARD_CAP_BYTES = 1300

/** Protocol version advertised in the TXT record; a mismatch ignores the peer (DISC-008 rule 7). */
export const PROTOCOL_VERSION = 1

/** TXT keys; nothing else is published (DISC-008 rule 5). */
export const TXT_KEY_VERSION = 'v'
export const TXT_KEY_CAPABILITIES = 'caps'
export const TXT_KEY_DEVICE_ID = 'did'

/** Transports a peer can advertise in its TXT `caps` list (DISC-008 rule 5). */
export type Capability = 'lan' | 'ble'

export const CAPABILITY_LAN: Capability = 'lan'
export const CAPABILITY_BLE: Capability = 'ble'
export const KNOWN_CAPABILITIES: readonly Capability[] = [CAPABILITY_LAN, CAPABILITY_BLE]
