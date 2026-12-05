/**
 * The workspace home note (spec 04.44 PGS-553): one admin-written note per workspace. The rules
 * (admin only, 300 chars, http link) are core `pages/home-layout.ts`'s `validateNote`; this stores
 * exactly the note it was handed.
 */
import { eq } from 'drizzle-orm'
import type { WorkspaceNote } from '@learning-hub/core/pages/home-layout'
import { getDb, type LearningHubDB } from '../client'
import { workspaceHomeNotes } from '../schema'

type Opts = { db?: LearningHubDB }

/** The workspace's current note, or null. */
export function getWorkspaceHomeNote(
  workspaceId: string,
  opts: Opts = {},
): WorkspaceNote | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceHomeNotes)
    .where(eq(workspaceHomeNotes.workspaceId, workspaceId))
    .get()
  if (!row) return null
  return {
    id: row.id,
    text: row.text,
    link: row.link,
    authorId: row.authorId,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    showToGuests: row.showToGuests,
  }
}

/** Replace the workspace's note. A new id means a dismissal of the old note does not hide this one. */
export function setWorkspaceHomeNote(note: WorkspaceNote & { workspaceId: string }, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.insert(workspaceHomeNotes)
    .values({
      workspaceId: note.workspaceId,
      id: note.id,
      text: note.text,
      link: note.link ?? null,
      authorId: note.authorId,
      createdAt: note.createdAt,
      expiresAt: note.expiresAt ?? null,
      showToGuests: note.showToGuests === true,
    })
    .onConflictDoUpdate({
      target: workspaceHomeNotes.workspaceId,
      set: {
        id: note.id,
        text: note.text,
        link: note.link ?? null,
        authorId: note.authorId,
        createdAt: note.createdAt,
        expiresAt: note.expiresAt ?? null,
        showToGuests: note.showToGuests === true,
      },
    })
    .run()
}

/** Remove the note entirely. */
export function clearWorkspaceHomeNote(workspaceId: string, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.delete(workspaceHomeNotes).where(eq(workspaceHomeNotes.workspaceId, workspaceId)).run()
}
