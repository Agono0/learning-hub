/**
 * Learning HUB — Online Engagement Wire Schemas and Pure Utilities.
 *
 * Implements room code generation, wire schemas for live study rooms,
 * party boss raids, community library, and cryptographic signature envelopes.
 */
import { LICENSES } from './license'
import { filterContentSafetyText } from './content-safety'
import { z } from 'zod'
import { IDLE_TIMER, validateSharedTimer, type SharedTimer } from '../ambient/shared-timer'

/** Character alphabet excluding ambiguous characters (0, O, 1, I, L). */
export const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

/**
 * Generate a random 6-character room code.
 */
export function makeRoomCode(length = 6): string {
  let code = ''
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
    code += ROOM_CODE_ALPHABET[idx]
  }
  return code
}

// ─── Live Study Room Schemas ────────────────────────────────────────────────

export const studyRoomParticipantSchema = z.object({
  id: z.string().min(1),
  alias: z.string().min(1).max(40),
  avatar: z.string().optional(),
  status: z.enum(['studying', 'break', 'idle']).default('studying'),
  streak: z.number().int().nonnegative().default(0),
  cardsReviewed: z.number().int().nonnegative().default(0),
  joinedAt: z.string(),
  /** True only when the worker verified a registered device key. Absent or false: a guest. */
  verified: z.boolean().optional(),
})
export type StudyRoomParticipant = z.infer<typeof studyRoomParticipantSchema>

/**
 * One person waiting for a seat in a full or locked room (spec SOC-1301, SOC-1304).
 *
 * The id is the participant id the room would give them, chosen by the server, so a reconnect
 * finds the place it already holds instead of taking a second one. `offeredAt` is set when a
 * freed seat is offered to this person and is cleared again when the offer lapses.
 */
export const studyRoomQueueEntrySchema = z.object({
  id: z.string().min(1),
  alias: z.string().min(1).max(40),
  /** When they started waiting. Position is the order of this field, not a ranking. */
  requestedAt: z.number().int().nonnegative(),
  /** Set while a seat is offered to them; null means still waiting with no offer. */
  offeredAt: z.number().int().nonnegative().nullable().default(null),
})
export type StudyRoomQueueEntry = z.infer<typeof studyRoomQueueEntrySchema>

export const studyRoomStateSchema = z.object({
  code: z.string().length(6),
  title: z.string().min(1).max(80),
  topic: z.string().max(80).optional(),
  timerMode: z.enum(['pomodoro', 'freeform']).default('pomodoro'),
  pomodoroWorkMinutes: z.number().int().positive().default(25),
  pomodoroBreakMinutes: z.number().int().positive().default(5),
  /** Which block the room is on (or would start next): a focus block or a break. */
  isBreak: z.boolean().default(false),
  /**
   * @deprecated Rooms written before the timer became authoritative stored only an expiry
   * instant. The room object reads this once on boot to rebuild {@link timer}, then drops it.
   */
  timerExpiresAt: z.string().nullable().optional(),
  /** The server-owned block (AMB-803). Only the room object may change it. */
  timer: z
    .unknown()
    .optional()
    .transform((value, ctx): SharedTimer => {
      // Was `sharedTimerSchema.default(IDLE_TIMER)`: a missing timer is the idle one, and the
      // default is validated like any other value rather than trusted.
      const parsed = validateSharedTimer(value === undefined ? IDLE_TIMER : value)
      if ('data' in parsed) return parsed.data
      for (const issue of parsed.issues) {
        ctx.addIssue({ code: 'custom', message: issue.message, path: issue.path })
      }
      return z.NEVER
    }),
  /** The participant allowed to start, pause and resume blocks while permission is 'host'. */
  hostId: z.string().nullable().default(null),
  /**
   * Seats the room states before anyone joins (spec SOC-1301). A join past it waits with a
   * position instead of being dropped; the host may raise or lower it while the room is open.
   */
  capacity: z.number().int().min(1).max(50).default(20),
  /** While locked, a join is refused unless the host admitted that person (spec SOC-1304). */
  locked: z.boolean().default(false),
  /** People waiting for a seat, oldest first. */
  queue: z.array(studyRoomQueueEntrySchema).default([]),
  /** Participants whose chat the host stopped for this session. They stay in the room. */
  mutedIds: z.array(z.string()).default([]),
  /**
   * Participants the host removed. A verified participant keeps their registered id, so coming
   * back with the same key is refused; an anonymous one is a new id on the next join.
   */
  removedIds: z.array(z.string()).default([]),
  /** Participants the host may hand controls to, besides the host (spec SOC-1302). */
  coHostIds: z.array(z.string()).default([]),
  participants: z.array(studyRoomParticipantSchema).default([]),
})
export type StudyRoomState = z.infer<typeof studyRoomStateSchema>

export const roomMessageSchema = z.object({
  id: z.string(),
  roomCode: z.string().length(6),
  senderId: z.string(),
  senderAlias: z.string(),
  /** True when the sender joined with a verified registered key (guests are unverified). */
  senderVerified: z.boolean().optional(),
  content: z.string().min(1).max(500),
  sentAt: z.string(),
})
export type RoomMessage = z.infer<typeof roomMessageSchema>

// ─── Party Boss Raid Schemas ────────────────────────────────────────────────

export const partyRaidMemberSchema = z.object({
  id: z.string(),
  alias: z.string(),
  damageDealt: z.number().int().nonnegative().default(0),
  isAlive: z.boolean().default(true),
})
export type PartyRaidMember = z.infer<typeof partyRaidMemberSchema>

export const partyRaidStateSchema = z.object({
  id: z.string(),
  bossKey: z.string(),
  bossName: z.string(),
  bossHp: z.number().int().nonnegative(),
  bossMaxHp: z.number().int().positive(),
  partyHp: z.number().int().nonnegative(),
  partyMaxHp: z.number().int().positive(),
  status: z.enum(['waiting', 'fighting', 'victory', 'defeat']).default('waiting'),
  members: z.array(partyRaidMemberSchema).default([]),
  combatLog: z.array(z.string()).default([]),
})
export type PartyRaidState = z.infer<typeof partyRaidStateSchema>

// ─── Community Library Schemas ──────────────────────────────────────────────

export const communityItemSchema = z.object({
  id: z.string(),
  type: z.enum(['deck', 'course']),
  title: z.string().min(1).max(120),
  description: z.string().max(1000).optional(),
  author: z.string().min(1).max(60),
  /** True only when the worker attributed the item to a registered device key. */
  authorVerified: z.boolean().optional(),
  downloads: z.number().int().nonnegative().default(0),
  rating: z.number().min(0).max(5).default(5),
  /** The licence the publisher declared (MKT-206). Absent on items published before licences. */
  license: z.enum(LICENSES).optional(),
  /** The device key that published it, so its author cannot rate it (MKT-203). */
  authorKey: z.string().optional(),
  tags: z.array(z.string()).default([]),
  shareString: z.string().min(1),
  publishedAt: z.string(),
})
export type CommunityItem = z.infer<typeof communityItemSchema>

// ─── Request Signing & Auth Envelopes ───────────────────────────────────────

export const signedEnvelopeSchema = z.object({
  payload: z.string(),
  timestamp: z.number().int().positive(),
  nonce: z.string().min(8),
  pubKey: z.string().min(16),
  signature: z.string().min(16),
})
export type SignedEnvelope = z.infer<typeof signedEnvelopeSchema>

/**
 * Creates canonical string for cryptographic signature computation.
 */
export function canonicalSignaturePayload(
  payload: unknown,
  timestamp: number,
  nonce: string,
): string {
  const json = typeof payload === 'string' ? payload : JSON.stringify(payload)
  return `${timestamp}:${nonce}:${json}`
}

// ─── Content Safety & Word Filter ──────────────────────────────────────────

/**
 * Word and safety filter for public rooms, raids and community items. The list, the Arabic terms and
 * the normalization live in online/content-safety.ts; this keeps the shape every caller already uses.
 */
export function filterContentSafety(text: string): { clean: string; isClean: boolean } {
  const result = filterContentSafetyText(text)
  return { clean: result.clean, isClean: result.isClean }
}
