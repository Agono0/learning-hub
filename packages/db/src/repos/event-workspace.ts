/**
 * Which workspace an automation event belongs to (A5).
 *
 * `HubEventMap` (packages/core/src/events.ts) carries no workspace: an event names the object it
 * happened to, and the object is where the workspace lives. So this reads the workspace out of the
 * event's own payload where the payload names a row that has one, and answers with the install's
 * workspace only for the events that name nothing workspace-scoped.
 *
 * Those are the personal study events (`review.completed`, `review.batch.completed`, `card.created`,
 * `focus.completed`, `quest.completed`, `goal.completed`, `habit.checked`, `achievement.unlocked`,
 * `streak.updated`, `streak.broken`): cards, decks, goals, habits and quests carry no workspace
 * column in this tree, so the install is the only true answer for them, and `local` is the id the
 * tree stores install data under (EXAM_WORKSPACE_DEFAULT, the `workspace_id` defaults in the
 * migrations).
 *
 * A constant is never the answer for an event that does name a workspace: on an install whose
 * workspace is not `local`, the constant published every webhook event under `local`, where no
 * endpoint was listening, and dispatched it with `singleWorkspace: 'local'`, so a rule in the real
 * workspace threw instead of running.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { webhookEndpoints, workspaces } from '../schema'
import { LOCAL_WORKSPACE_ID } from './plans-usage'

export interface EventWorkspace {
  workspaceId: string
  /** Where the answer came from: the event's own payload, the row it names, or the install. */
  from: 'payload' | 'row' | 'install'
}

/** The workspace an event belongs to. Never throws: a row that is gone falls back to the install. */
export function resolveEventWorkspace(
  payload: Record<string, unknown>,
  db: LearningHubDB = getDb(),
): EventWorkspace {
  const named = payload['workspaceId']
  if (typeof named === 'string' && named !== '') return { workspaceId: named, from: 'payload' }
  // A webhook event names the endpoint it happened to, and the endpoint carries its workspace.
  const endpointId = payload['endpointId']
  if (typeof endpointId === 'string' && endpointId !== '') {
    const row = db
      .select({ workspaceId: webhookEndpoints.workspaceId })
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.id, endpointId))
      .get()
    if (row !== undefined) return { workspaceId: row.workspaceId, from: 'row' }
  }
  return { workspaceId: installWorkspaceId(db), from: 'install' }
}

/**
 * The install's own workspace: its one workspace row when the tree holds exactly one, and `local`
 * when it holds none or holds several with no `local` row. Several workspaces and no `local` means
 * the event names nothing that could pick between them, so `local` is the honest answer: it is the
 * id the tree's own defaults store install data under.
 */
export function installWorkspaceId(db: LearningHubDB = getDb()): string {
  const rows = db.select({ id: workspaces.id }).from(workspaces).all()
  if (rows.length === 1) return rows[0]!.id
  return rows.find((row) => row.id === LOCAL_WORKSPACE_ID)?.id ?? LOCAL_WORKSPACE_ID
}
