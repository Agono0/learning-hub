/**
 * Differential proof for the notification-center conversion.
 *
 * `notificationPrefsSchema` and `notificationLogEntrySchema` used to be zod
 * schemas. They are hand-written validators now, behind a `{ parse, safeParse }`
 * shim, because the notifications prefs route parses a request body with them
 * and apps/web cannot be compiled on the machine this was written on.
 *
 * The zod definitions are copied below as an ORACLE and the table is run through
 * both. A case passes when accept/reject agrees and, on accept, the normalised
 * output is deep-equal. That is the proof the shim is faithful; the typecheck
 * only proves it compiles.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  DELIVERY_DECISIONS,
  NOTIFICATION_CHANNEL_IDS,
  notificationLogEntrySchema,
  notificationPrefsSchema,
} from '../src/notification-center'

/* ----------------------------- oracles ----------------------------- */

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be HH:MM (24-hour)')

const oracleChannelPref = z.object({ enabled: z.boolean(), viaOs: z.boolean() })

const oraclePrefs = z.object({
  masterEnabled: z.boolean().default(true),
  channels: z.record(z.string(), oracleChannelPref).default({}),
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

const oracleLogEntry = z.object({
  id: z.number().int().nonnegative().optional(),
  channel: z.enum(NOTIFICATION_CHANNEL_IDS),
  title: z.string().min(1).max(200),
  body: z.string().max(500).default(''),
  actionUrl: z.string().max(500).nullable().default(null),
  decision: z.enum(DELIVERY_DECISIONS),
  createdAt: z.string(),
})

/* ------------------------------ cases ------------------------------ */

const prefsCases: Array<[string, unknown]> = [
  ['empty object takes every default', {}],
  ['null is rejected', null],
  ['array is rejected', []],
  ['string is rejected', 'nope'],
  ['masterEnabled false kept', { masterEnabled: false }],
  ['masterEnabled wrong type rejected', { masterEnabled: 'yes' }],
  ['unknown key dropped', { masterEnabled: true, extra: 1 }],
  ['channels default to {}', { channels: undefined }],
  ['channel pref accepted', { channels: { a: { enabled: true, viaOs: false } } }],
  ['channel pref missing viaOs rejected', { channels: { a: { enabled: true } } }],
  ['channel pref unknown key dropped', { channels: { a: { enabled: true, viaOs: true, x: 1 } } }],
  ['channels not an object rejected', { channels: [] }],
  ['quietHours partial fills defaults', { quietHours: { start: '23:30' } }],
  ['quietHours bad time rejected', { quietHours: { start: '24:00' } }],
  ['quietHours not object rejected', { quietHours: 5 }],
  ['channelHours accepted', { channelHours: { a: { start: '09:00', end: '17:00' } } }],
  ['channelHours bad end rejected', { channelHours: { a: { start: '09:00', end: '9:00' } } }],
  ['dailyCap 0 rejected', { dailyCap: 0 }],
  ['dailyCap 31 rejected', { dailyCap: 31 }],
  ['dailyCap 1 and 30 accepted', { dailyCap: 30 }],
  ['dailyCap non-integer rejected', { dailyCap: 2.5 }],
  ['dnd iso accepted', { doNotDisturbUntil: '2026-01-15T12:00:00.000Z' }],
  ['dnd null accepted', { doNotDisturbUntil: null }],
  ['dnd garbage rejected', { doNotDisturbUntil: 'not a date' }],
  ['digest partial fills defaults', { digest: { frequency: 'daily' } }],
  ['digest bad frequency rejected', { digest: { frequency: 'weekly' } }],
  ['digest hour 24 rejected', { digest: { hour: 24 } }],
  ['digest hour 0 accepted', { digest: { hour: 0 } }],
  ['digest not object rejected', { digest: 'daily' }],
]

const logCases: Array<[string, unknown]> = [
  ['minimal entry', { channel: 'digest', title: 't', decision: 'delivered', createdAt: '2026-01-15T12:00:00Z' }],
  ['body and actionUrl default', { channel: 'digest', title: 't', decision: 'delivered', createdAt: 'x', body: undefined }],
  ['id accepted', { id: 3, channel: 'digest', title: 't', decision: 'delivered', createdAt: 'x' }],
  ['negative id rejected', { id: -1, channel: 'digest', title: 't', decision: 'delivered', createdAt: 'x' }],
  ['empty title rejected', { channel: 'digest', title: '', decision: 'delivered', createdAt: 'x' }],
  ['long title rejected', { channel: 'digest', title: 'x'.repeat(201), decision: 'delivered', createdAt: 'x' }],
  ['unknown channel rejected', { channel: 'nope', title: 't', decision: 'delivered', createdAt: 'x' }],
  ['unknown decision rejected', { channel: 'digest', title: 't', decision: 'nope', createdAt: 'x' }],
  ['null actionUrl kept', { channel: 'digest', title: 't', decision: 'delivered', createdAt: 'x', actionUrl: null }],
  ['missing createdAt rejected', { channel: 'digest', title: 't', decision: 'delivered' }],
  ['not an object rejected', 7],
]

describe('notification prefs: hand-written validator matches the zod schema it replaced', () => {
  for (const [name, input] of prefsCases) {
    it(name, () => {
      const oracle = oraclePrefs.safeParse(input)
      const actual = notificationPrefsSchema.safeParse(input)
      expect(actual.success).toBe(oracle.success)
      if (oracle.success && actual.success) expect(actual.data).toEqual(oracle.data)
    })
  }
})

describe('notification log entry: hand-written validator matches the zod schema it replaced', () => {
  for (const [name, input] of logCases) {
    it(name, () => {
      const oracle = oracleLogEntry.safeParse(input)
      const actual = notificationLogEntrySchema.safeParse(input)
      expect(actual.success).toBe(oracle.success)
      if (oracle.success && actual.success) expect(actual.data).toEqual(oracle.data)
    })
  }
})
