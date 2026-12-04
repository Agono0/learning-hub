/**
 * Learning HUB, ink regions repository (migration 673, spec 18.55 ZNE-001..008).
 *
 * Storage only. What a region is and what a save may hold lives in `@learning-hub/core/zones`; every write
 * here passes `checkRegionDraft` first, so a region the screen refuses is not stored by another caller either.
 * Removal is a tombstone (`deleted_at`): sync carries it and `restoreRegion` brings the same id and label back.
 */
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import {
  MAX_REGIONS_PER_PAGE,
  checkRegionDraft,
  type Region,
  type RegionCheckError,
  type RegionDraft,
  type RegionKind,
} from '@learning-hub/core/zones/index'
import { getDb, type LearningHubDB } from '../index'
import { inkRegions, type InkRegionRow } from '../schema'
import { withTransaction } from '../transaction'
import { pageKeyOf } from './ink'

type Opts = { db?: LearningHubDB; now?: Date }

function noteIds(json: string): string[] {
  try {
    const v: unknown = JSON.parse(json)
    return Array.isArray(v) ? v.filter((n): n is string => typeof n === 'string') : []
  } catch {
    return []
  }
}

function toRegion(row: InkRegionRow, page: number): Region {
  return {
    id: row.regionKey,
    page,
    label: row.label,
    kind: row.kind as RegionKind,
    rect: { x: row.x, y: row.y, w: row.w, h: row.h },
    text: row.text,
    noteIds: noteIds(row.noteIdsJson),
  }
}

/** The page number out of `owner:id:page`. */
function pageNoOf(pageKey: string): number {
  const n = Number(pageKey.slice(pageKey.lastIndexOf(':') + 1))
  return Number.isInteger(n) ? n : 0
}

export function listRegions(
  ownerType: string,
  ownerId: string,
  pageNo = 0,
  opts: Opts = {},
): Region[] {
  const db = opts.db ?? getDb()
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  return db
    .select()
    .from(inkRegions)
    .where(and(eq(inkRegions.pageKey, key), isNull(inkRegions.deletedAt)))
    .orderBy(asc(inkRegions.id))
    .all()
    .map((r) => toRegion(r, pageNo))
}

export interface OwnedRegionRow {
  ownerType: string
  ownerId: string
  region: Region
}

/** Every live region, for the search source. Owner and page come back out of the page key. */
export function listAllRegions(opts: Opts = {}): OwnedRegionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(inkRegions)
    .where(isNull(inkRegions.deletedAt))
    .orderBy(asc(inkRegions.id))
    .all()
    .map((r) => {
      const [ownerType = '', ...rest] = r.pageKey.split(':')
      const ownerId = rest.slice(0, -1).join(':')
      return { ownerType, ownerId, region: toRegion(r, pageNoOf(r.pageKey)) }
    })
}

export type SaveRegionResult =
  | { ok: true; created: boolean; region: Region }
  | { ok: false; error: RegionCheckError | 'region_limit' }

/** Create a region, or replace the stored one with this id (a move, a resize, a relabel or a kind change). */
export function saveRegionChecked(
  input: { ownerType: string; ownerId: string; authorId: string; draft: RegionDraft },
  opts: Opts = {},
): SaveRegionResult {
  const checked = checkRegionDraft(input.draft)
  if (!checked.ok) return checked
  const at = (opts.now ?? new Date()).toISOString()
  const key = pageKeyOf(input.ownerType, input.ownerId, input.draft.page)
  const { region } = checked
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const existing = t
      .select()
      .from(inkRegions)
      .where(and(eq(inkRegions.pageKey, key), eq(inkRegions.regionKey, region.id)))
      .get()
    if (!existing || existing.deletedAt) {
      const live = t
        .select({ n: sql<number>`count(*)` })
        .from(inkRegions)
        .where(and(eq(inkRegions.pageKey, key), isNull(inkRegions.deletedAt)))
        .get()
      if ((live?.n ?? 0) >= MAX_REGIONS_PER_PAGE)
        return { ok: false, error: 'region_limit' } as const
    }
    const values = {
      label: region.label,
      kind: region.kind,
      x: region.rect.x,
      y: region.rect.y,
      w: region.rect.w,
      h: region.rect.h,
      text: region.text,
      updatedAt: at,
      deletedAt: null,
    }
    if (existing) {
      t.update(inkRegions).set(values).where(eq(inkRegions.id, existing.id)).run()
    } else {
      t.insert(inkRegions)
        .values({
          pageKey: key,
          regionKey: region.id,
          ...values,
          noteIdsJson: '[]',
          authorId: input.authorId,
          createdAt: at,
        })
        .run()
    }
    const stored = t
      .select()
      .from(inkRegions)
      .where(and(eq(inkRegions.pageKey, key), eq(inkRegions.regionKey, region.id)))
      .get()!
    return {
      ok: true,
      created: !existing,
      region: toRegion(stored, input.draft.page),
    } as const
  })
}

/** Tombstone one region. Returns the removed region so the caller can offer undo, or null when none was live. */
export function removeRegion(
  ownerType: string,
  ownerId: string,
  pageNo: number,
  regionKey: string,
  opts: Opts = {},
): Region | null {
  const at = (opts.now ?? new Date()).toISOString()
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(inkRegions)
      .where(
        and(
          eq(inkRegions.pageKey, key),
          eq(inkRegions.regionKey, regionKey),
          isNull(inkRegions.deletedAt),
        ),
      )
      .get()
    if (!row) return null
    t.update(inkRegions)
      .set({ deletedAt: at, updatedAt: at })
      .where(eq(inkRegions.id, row.id))
      .run()
    return toRegion(row, pageNo)
  })
}

/** Undo a removal: the same id and label come back. Returns null when there is nothing removed under that id. */
export function restoreRemovedRegion(
  ownerType: string,
  ownerId: string,
  pageNo: number,
  regionKey: string,
  opts: Opts = {},
): Region | null {
  const at = (opts.now ?? new Date()).toISOString()
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(inkRegions)
      .where(and(eq(inkRegions.pageKey, key), eq(inkRegions.regionKey, regionKey)))
      .get()
    if (!row || !row.deletedAt) return null
    t.update(inkRegions)
      .set({ deletedAt: null, updatedAt: at })
      .where(eq(inkRegions.id, row.id))
      .run()
    return toRegion({ ...row, deletedAt: null }, pageNo)
  })
}
