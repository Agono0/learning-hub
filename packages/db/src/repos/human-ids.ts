/**
 * Human readable page ids (spec 05.34 KNW-480): the workspace's format and counter, and the id
 * written into each page's `properties.humanId`. The format rules are core `pages/human-id.ts`;
 * this is the allocation and storage the core leaves to its caller.
 */
import { eq } from 'drizzle-orm'
import {
  formatHumanId,
  nextHumanIdValue,
  type HumanIdFormat,
} from '@learning-hub/core/pages/human-id'
import { getDb, type LearningHubDB } from '../client'
import { workspaceHumanIds, workspacePages } from '../schema'

type Opts = { db?: LearningHubDB }

export interface HumanIdConfig {
  format: HumanIdFormat | null
  counter: number
}

/** The workspace's id format and counter. A workspace with no row has not chosen a format. */
export function getHumanIdConfig(workspaceId: string, opts: Opts = {}): HumanIdConfig {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceHumanIds)
    .where(eq(workspaceHumanIds.workspaceId, workspaceId))
    .get()
  if (!row) return { format: null, counter: 0 }
  return { format: (row.format as HumanIdFormat | null) ?? null, counter: row.counter }
}

/** Store the workspace's chosen format. Existing ids keep the format they were written in. */
export function setHumanIdFormat(
  workspaceId: string,
  format: HumanIdFormat,
  opts: Opts & { now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const current = getHumanIdConfig(workspaceId, { db })
  db.insert(workspaceHumanIds)
    .values({ workspaceId, format, counter: current.counter, updatedAt: now })
    .onConflictDoUpdate({
      target: workspaceHumanIds.workspaceId,
      set: { format, updatedAt: now },
    })
    .run()
}

/** Every human id currently written on a live page of the workspace. */
export function humanIdsInUse(workspaceId: string, opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ properties: workspacePages.properties })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .map((p) => p.properties.humanId)
    .filter((id): id is string => typeof id === 'string')
}

/** The id a page carries, or null when it has none. */
export function pageHumanId(pageId: string, workspaceId: string, opts: Opts = {}): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ properties: workspacePages.properties })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()
  if (!row || row.properties.workspaceId !== workspaceId) return null
  const id = row.properties.humanId
  return typeof id === 'string' ? id : null
}

/**
 * Hand out the next id in the workspace's format and write it on the page. The counter clears
 * every id already in use and only moves forward, so a purged page's number is never reused
 * (KNW-480 rule 6). Returns null when the workspace has not chosen a format.
 */
export function assignPageHumanId(
  workspaceId: string,
  pageId: string,
  opts: Opts & { now?: number } = {},
): string | null {
  const db = opts.db ?? getDb()
  const { format, counter } = getHumanIdConfig(workspaceId, { db })
  if (!format) return null
  const value = nextHumanIdValue(counter, humanIdsInUse(workspaceId, { db }))
  const id = formatHumanId(format, value)
  const row = db
    .select({ properties: workspacePages.properties })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()
  if (!row) return null
  db.update(workspacePages)
    .set({ properties: { ...row.properties, humanId: id } })
    .where(eq(workspacePages.id, pageId))
    .run()
  db.insert(workspaceHumanIds)
    .values({ workspaceId, format, counter: value, updatedAt: opts.now ?? Date.now() })
    .onConflictDoUpdate({
      target: workspaceHumanIds.workspaceId,
      set: { counter: value, updatedAt: opts.now ?? Date.now() },
    })
    .run()
  return id
}
