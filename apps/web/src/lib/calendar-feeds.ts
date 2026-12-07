'use client'

/**
 * Calendar subscriptions — device-local store for the planner's iCal /
 * CalDAV feed list (S3-27, `@/lib/calendar-feeds`).
 *
 * Why device-local (audit L7a family, like `@/lib/updates` update settings):
 * a subscription controls THIS device's planner overlay and carries a
 * user-chosen color + visibility (S3-83's future hook) — until a
 * subscriptions table ships (would be a LEAD schema batch, see
 * docs/SHARED_CHANGES.md), localStorage is the honest home; every read
 * narrows the stored record by hand so a corrupted record degrades to an
 * empty list, never a planner crash.
 *
 * Fetching lives in the /api/calendar/import handler (rule 1 — no raw
 * fetch here); this module only manages the list + the last imported
 * snapshot cache (per subscription, so the planner can render events
 * offline between refreshes).
 *
 * No schema library on purpose (BUNDLE-5, board #2065): /schedule and
 * /planner reach this module before anything is clicked, so a schema
 * imported here would ride their first load. The snapshot shapes below are
 * our own API's reply, so the cache narrows the envelope (and each entry's
 * identity) instead of re-validating a response we just typed; the
 * subscription list is user-editable, so it narrows field by field.
 */
import type { CalendarFeedEvent, CalendarFeedTodo } from '@learning-hub/core/ics'

/** The planner's dot palette tokens (one class per token in the UI). */
const COLORS = ['indigo', 'teal', 'amber', 'rose', 'lime'] as const
export type SubscriptionColor = (typeof COLORS)[number]

export type SubscriptionKind = 'ical' | 'caldav'

/** One subscribed calendar feed. */
export interface CalendarSubscription {
  /** Stable local id (uuid-ish; generated at add time). */
  id: string
  /** User-facing name (e.g. "Course schedule"). */
  name: string
  /** https feed URL (validated again at import time by the handler). */
  url: string
  /** `ical` = plain VCALENDAR; `caldav` = multistatus-wrapped calendar-data. */
  kind: SubscriptionKind
  /** Dot color token (planner rows + per-calendar toggle, S3-83). */
  color: SubscriptionColor
  /** Show/hide the calendar's events in the planner (S3-83). */
  visible: boolean
  /** ISO timestamp of the last successful import (informational). */
  lastImportedAt?: string
}

/** Last imported snapshot for one subscription (planner offline render). */
export interface CalendarFeedCache {
  subscriptionId: string
  events: CalendarFeedEvent[]
  todos: CalendarFeedTodo[]
  fetchedAt: string
}

const SUBS_KEY = 'lh-calendar-subscriptions'
const CACHE_KEY = 'lh-calendar-feed-cache'
const MAX_NAME = 80
const MAX_URL = 2048
const MAX_ENTRIES = 1000

// ── Narrowing (what a stored record has to be, checked by hand) ─────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A non-empty string, or null. */
function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/** A string, or null — null is a legal stored value, `undefined` is not. */
function nullableText(value: unknown): string | null | undefined {
  if (value === null) return null
  return typeof value === 'string' ? value : undefined
}

/** A trimmed string of 1..max characters, or null. */
function trimmed(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const out = value.trim()
  return out.length >= 1 && out.length <= max ? out : null
}

/** A feed URL: http(s) only, because the handler fetches it. */
function feedUrl(value: unknown): string | null {
  const raw = trimmed(value, MAX_URL)
  if (raw === null) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? raw : null
  } catch {
    return null
  }
}

function colorOf(value: unknown): SubscriptionColor | null {
  return COLORS.find((candidate) => candidate === value) ?? null
}

/**
 * A stored subscription, or null. Absent optional fields take their defaults
 * (kind `ical`, color `indigo`, visible `true`); a present field with the
 * wrong type makes the row unusable, and the list keeps the rest.
 */
function narrowSubscription(value: unknown): CalendarSubscription | null {
  if (!isRecord(value)) return null
  const id = trimmed(value.id, 64)
  const name = trimmed(value.name, MAX_NAME)
  const url = feedUrl(value.url)
  if (id === null || name === null || url === null) return null

  let kind: SubscriptionKind | null = 'ical'
  if (value.kind !== undefined) {
    kind = value.kind === 'ical' || value.kind === 'caldav' ? value.kind : null
  }
  let color: SubscriptionColor | null = 'indigo'
  if (value.color !== undefined) color = colorOf(value.color)
  let visible: boolean | null = true
  if (value.visible !== undefined) {
    visible = typeof value.visible === 'boolean' ? value.visible : null
  }
  let lastImportedAt: string | null | undefined
  if (value.lastImportedAt !== undefined) {
    lastImportedAt = typeof value.lastImportedAt === 'string' ? value.lastImportedAt : null
  }
  if (kind === null || color === null || visible === null) return null

  // `lastImportedAt` is informational: it says when the feed last answered, not whether the row is
  // usable. A stored null or a value of the wrong type therefore means "no last import" and the
  // row is kept - it used to reject the row, so a subscription written with a null disappeared from
  // the list and the reader saw no feed where they had one, with nothing telling them why.
  const subscription: CalendarSubscription = { id, name, url, kind, color, visible }
  if (typeof lastImportedAt === 'string') subscription.lastImportedAt = lastImportedAt
  return subscription
}

function narrowEvent(value: unknown): CalendarFeedEvent | null {
  if (!isRecord(value)) return null
  const uid = text(value.uid)
  const title = text(value.title)
  const start = text(value.start)
  const description = nullableText(value.description)
  const end = nullableText(value.end)
  const status = nullableText(value.status)
  if (
    uid === null ||
    title === null ||
    start === null ||
    description === undefined ||
    end === undefined ||
    status === undefined ||
    typeof value.allDay !== 'boolean'
  ) {
    return null
  }
  const event: CalendarFeedEvent = {
    uid,
    title,
    description,
    start,
    end,
    allDay: value.allDay,
    status,
  }
  for (const key of ['tzid', 'startUtc', 'rrule'] as const) {
    if (value[key] === undefined) continue
    const optional = nullableText(value[key])
    if (optional === undefined) return null
    event[key] = optional
  }
  return event
}

function narrowTodo(value: unknown): CalendarFeedTodo | null {
  if (!isRecord(value)) return null
  const uid = text(value.uid)
  const title = text(value.title)
  const description = nullableText(value.description)
  const status = nullableText(value.status)
  const due = nullableText(value.due)
  const priority = value.priority
  if (
    uid === null ||
    title === null ||
    description === undefined ||
    status === undefined ||
    due === undefined ||
    typeof priority !== 'number' ||
    !Number.isInteger(priority) ||
    priority < 0 ||
    priority > 9
  ) {
    return null
  }
  return { uid, title, description, status, due, priority }
}

/**
 * A stored snapshot, or null. The entries are our own handler's reply, so a
 * broken entry is dropped rather than taking the whole snapshot with it, and
 * the per-subscription caps the schema enforced are applied here.
 */
function narrowFeedCache(value: unknown): CalendarFeedCache | null {
  if (!isRecord(value)) return null
  const subscriptionId = text(value.subscriptionId)
  const fetchedAt = text(value.fetchedAt)
  if (subscriptionId === null || fetchedAt === null) return null
  if (!Array.isArray(value.events) || !Array.isArray(value.todos)) return null
  const events: CalendarFeedEvent[] = []
  for (const raw of value.events.slice(0, MAX_ENTRIES)) {
    const event = narrowEvent(raw)
    if (event !== null) events.push(event)
  }
  const todos: CalendarFeedTodo[] = []
  for (const raw of value.todos.slice(0, MAX_ENTRIES)) {
    const todo = narrowTodo(raw)
    if (todo !== null) todos.push(todo)
  }
  return { subscriptionId, events, todos, fetchedAt }
}

// ── Subscriptions ───────────────────────────────────────────────────────────

/**
 * Read the subscription list. Returns the empty list when storage is
 * unavailable (SSR/tests/private mode) or the record is invalid — a corrupted
 * store reads as "no subscriptions", never a crash.
 */
export function loadSubscriptions(): CalendarSubscription[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SUBS_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const subscriptions: CalendarSubscription[] = []
    for (const item of parsed) {
      const subscription = narrowSubscription(item)
      if (subscription !== null) subscriptions.push(subscription)
    }
    return subscriptions
  } catch {
    return []
  }
}

/** Persist the subscription list (invalid rows dropped; silent on storage errors). */
export function saveSubscriptions(subs: CalendarSubscription[]): void {
  if (typeof window === 'undefined') return
  const valid: CalendarSubscription[] = []
  for (const sub of subs) {
    const narrowed = narrowSubscription(sub)
    if (narrowed !== null) valid.push(narrowed)
  }
  try {
    window.localStorage.setItem(SUBS_KEY, JSON.stringify(valid))
  } catch {
    // private mode / quota — subscriptions stay session-local
  }
}

/**
 * Add a subscription; returns the updated list. A name or URL that is not a
 * usable feed is not stored — the list comes back unchanged instead of
 * throwing out of the click handler (the URL is validated again, server-side,
 * when the feed is fetched).
 */
export function addSubscription(input: {
  name: string
  url: string
  kind?: SubscriptionKind
  color?: SubscriptionColor
}): CalendarSubscription[] {
  const next = narrowSubscription({
    id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name,
    url: input.url,
    kind: input.kind ?? 'ical',
    color: input.color ?? 'indigo',
    visible: true,
  })
  if (next === null) return loadSubscriptions()
  const updated = [...loadSubscriptions(), next]
  saveSubscriptions(updated)
  return updated
}

/** Remove by id. Unknown ids are a no-op (idempotent delete). */
export function removeSubscription(id: string): CalendarSubscription[] {
  const updated = loadSubscriptions().filter((sub) => sub.id !== id)
  saveSubscriptions(updated)
  saveFeedCache(loadFeedCache().filter((cache) => cache.subscriptionId !== id))
  return updated
}

/** Toggle visibility / patch any field (a patch that would break the row is ignored). */
export function updateSubscription(
  id: string,
  patch: Partial<Pick<CalendarSubscription, 'name' | 'color' | 'visible' | 'lastImportedAt'>>,
): CalendarSubscription[] {
  const updated = loadSubscriptions().map((sub) => {
    if (sub.id !== id) return sub
    return narrowSubscription({ ...sub, ...patch }) ?? sub
  })
  saveSubscriptions(updated)
  return updated
}

// ── Snapshot cache ──────────────────────────────────────────────────────────

/** Read all cached feed snapshots (planner offline render). */
export function loadFeedCache(): CalendarFeedCache[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const entries: CalendarFeedCache[] = []
    for (const item of parsed) {
      const entry = narrowFeedCache(item)
      if (entry !== null) entries.push(entry)
    }
    return entries
  } catch {
    return []
  }
}

/** Persist feed snapshots (invalid entries dropped; silent on storage errors). */
export function saveFeedCache(entries: CalendarFeedCache[]): void {
  if (typeof window === 'undefined') return
  const valid: CalendarFeedCache[] = []
  for (const entry of entries) {
    const narrowed = narrowFeedCache(entry)
    if (narrowed !== null) valid.push(narrowed)
  }
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(valid))
  } catch {
    // over-quota (huge feeds) — the cache is disposable, next import rebuilds it
  }
}

/**
 * Store (replace) one subscription's snapshot; stamps the subscription. A
 * snapshot that is not usable leaves the cache as it was instead of throwing.
 */
export function putFeedCache(entry: {
  subscriptionId: string
  events: CalendarFeedCache['events']
  todos: CalendarFeedCache['todos']
  fetchedAt: string
}): CalendarFeedCache[] {
  const next = narrowFeedCache(entry)
  if (next === null) return loadFeedCache()
  const others = loadFeedCache().filter((cache) => cache.subscriptionId !== next.subscriptionId)
  const updated = [...others, next]
  saveFeedCache(updated)
  updateSubscription(next.subscriptionId, { lastImportedAt: next.fetchedAt })
  return updated
}
