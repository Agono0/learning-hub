import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  DELIVERY_DECISIONS,
  NOTIFICATION_CHANNEL_IDS,
  defaultNotificationPrefs,
  notificationLogEntrySchema,
  notificationPrefsSchema,
  parseNotificationPrefs,
  validateNotificationLogEntry,
  validateNotificationPrefs,
} from '../src/notification-center'

// Oracles: the three schemas this change removed, copied verbatim.
const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be HH:MM (24-hour)')

const notificationChannelPrefSchemaOracle = z.object({
  enabled: z.boolean(),
  viaOs: z.boolean(),
})

const notificationPrefsSchemaOracle = z.object({
  masterEnabled: z.boolean().default(true),
  channels: z.record(z.string(), notificationChannelPrefSchemaOracle).default({}),
  quietHours: z
    .object({
      enabled: z.boolean().default(true),
      start: HHMM.default('22:00'),
      end: HHMM.default('08:00'),
    })
    .default({ enabled: true, start: '22:00', end: '08:00' }),
  channelHours: z.record(z.string(), z.object({ start: HHMM, end: HHMM })).default({}),
  dailyCap: z.number().int().min(1).max(30).default(8),
  doNotDisturbUntil: z
    .string()
    .refine((v) => Number.isFinite(new Date(v).getTime()), 'Must be an ISO timestamp')
    .nullable()
    .default(null),
  digest: z
    .object({
      frequency: z.enum(['off', 'hourly', 'daily']).default('off'),
      hour: z.number().int().min(0).max(23).default(9),
    })
    .default({ frequency: 'off', hour: 9 }),
})

const notificationLogEntrySchemaOracle = z.object({
  id: z.number().int().nonnegative().optional(),
  channel: z.enum(NOTIFICATION_CHANNEL_IDS),
  title: z.string().min(1).max(200),
  body: z.string().max(500).default(''),
  actionUrl: z.string().max(500).nullable().default(null),
  decision: z.enum(DELIVERY_DECISIONS),
  createdAt: z.string(),
})

const CHANNEL = NOTIFICATION_CHANNEL_IDS[0]!
const DECISION = DELIVERY_DECISIONS[0]!

const PREFS_CASES: unknown[] = [
  {},
  undefined,
  null,
  5,
  'prefs',
  { masterEnabled: false },
  { masterEnabled: 'yes' },
  { channels: { [CHANNEL]: { enabled: true, viaOs: false } } },
  { channels: { [CHANNEL]: { enabled: true } } },
  { channels: { [CHANNEL]: { enabled: 'yes', viaOs: true } } },
  { channels: { [CHANNEL]: 'on' } },
  { channels: [] },
  { quietHours: {} },
  { quietHours: { enabled: false } },
  { quietHours: { start: '24:00' } },
  { quietHours: { start: '9:00' } },
  { quietHours: { end: '23:59' } },
  { quietHours: 'off' },
  { channelHours: { [CHANNEL]: { start: '09:00', end: '17:00' } } },
  { channelHours: { [CHANNEL]: { start: '09:00' } } },
  { channelHours: { [CHANNEL]: { start: '9:00', end: '17:00' } } },
  { dailyCap: 1 },
  { dailyCap: 30 },
  { dailyCap: 0 },
  { dailyCap: 31 },
  { dailyCap: 8.5 },
  { doNotDisturbUntil: null },
  { doNotDisturbUntil: '2026-01-01T00:00:00.000Z' },
  { doNotDisturbUntil: 'not a date' },
  { doNotDisturbUntil: 5 },
  { digest: {} },
  { digest: { frequency: 'daily', hour: 7 } },
  { digest: { frequency: 'weekly' } },
  { digest: { hour: 24 } },
  { digest: { hour: -1 } },
  { digest: 'off' },
  { unknownKey: 'dropped' },
]

const LOG_CASES: unknown[] = [
  { channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: '2026-01-01T00:00:00Z' },
  { id: 0, channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now' },
  { id: -1, channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now' },
  { id: 1.5, channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now' },
  { id: '1', channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now' },
  { channel: 'email', title: 'Sent', decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: '', decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: 'x'.repeat(201), decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: 'x'.repeat(200), decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: 'Sent', body: 'x'.repeat(501), decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: 'Sent', body: 'x'.repeat(500), decision: DECISION, createdAt: 'now' },
  { channel: CHANNEL, title: 'Sent', actionUrl: null, decision: DECISION, createdAt: 'now' },
  {
    channel: CHANNEL,
    title: 'Sent',
    actionUrl: 'https://x.test',
    decision: DECISION,
    createdAt: 'now',
  },
  { channel: CHANNEL, title: 'Sent', decision: 'maybe', createdAt: 'now' },
  { channel: CHANNEL, title: 'Sent', decision: DECISION },
  { channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now', unknownKey: 'dropped' },
  null,
  5,
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('notification-center conversion', () => {
  it.each(PREFS_CASES.map((v) => [label(v), v] as const))(
    'prefs agree with the oracle on %s',
    (_l, input) => {
      const oracle = notificationPrefsSchemaOracle.safeParse(input)
      const ours = validateNotificationPrefs(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it.each(LOG_CASES.map((v) => [label(v), v] as const))(
    'log entry agrees with the oracle on %s',
    (_l, input) => {
      const oracle = notificationLogEntrySchemaOracle.safeParse(input)
      const ours = validateNotificationLogEntry(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('keeps the safeParse / parse shape the handlers and the repo use', () => {
    const entry = { channel: CHANNEL, title: 'Sent', decision: DECISION, createdAt: 'now' }
    const ok = notificationLogEntrySchema.safeParse(entry)
    expect(ok.success).toBe(true)
    if (ok.success) expect(ok.data).toEqual(notificationLogEntrySchemaOracle.parse(entry))
    expect(() => notificationLogEntrySchema.parse({ ...entry, title: '' })).toThrow()
    expect(notificationPrefsSchema.parse({})).toEqual(notificationPrefsSchemaOracle.parse({}))
  })

  it('falls back to the catalog defaults for anything it cannot parse', () => {
    expect(parseNotificationPrefs('garbage')).toEqual(defaultNotificationPrefs())
    expect(defaultNotificationPrefs().dailyCap).toBe(8)
  })
})
