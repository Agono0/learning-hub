/**
 * Template builder storage (spec 49): drafts, immutable releases, installed copies and the update
 * that applies a release to an installed copy in one transaction. The documents are validated by
 * core on the way in and on the way out, so a damaged row is skipped, never rendered.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { parseTemplateDocument, type TemplateDocument } from '@learning-hub/core/template-doc'
import {
  documentHash,
  mergeUpdate,
  parseVersion,
  type InstalledTemplate,
  type MergeConflict,
  type MergeResult,
} from '@learning-hub/core/template-package'
import { getDb, type LearningHubDB } from '../client'
import {
  templateDrafts,
  templateInstallUpdates,
  templateInstalls,
  templateReleases,
} from '../schema'
import { withTransaction } from '../transaction'

export class TemplateStoreError extends Error {
  constructor(
    readonly code: 'exists' | 'bad-version' | 'bad-hash' | 'invalid' | 'not-found',
    message: string,
  ) {
    super(message)
    this.name = 'TemplateStoreError'
  }
}

export interface DraftRecord {
  id: string
  title: string
  updatedAt: number
  doc: TemplateDocument
}
export interface ReleaseRecord {
  templateId: string
  version: string
  hash: string
  createdAt: number
  /** When the creator confirmed rights before publishing (VTB-430); absent until then. */
  rightsConfirmedAt?: number
  doc: TemplateDocument
}
export interface InstallRecord {
  id: string
  installedAt: number
  updatedAt: number
  install: InstalledTemplate
}

const readDoc = (json: string): TemplateDocument | null => {
  const r = parseTemplateDocument(json)
  return r.ok ? r.doc : null
}

export function saveTemplateDraft(
  doc: TemplateDocument,
  now = Date.now(),
  database?: LearningHubDB,
): DraftRecord {
  const db = database ?? getDb()
  const parsed = parseTemplateDocument(doc)
  if (!parsed.ok) throw new TemplateStoreError('invalid', parsed.issues[0]?.message ?? 'invalid')
  const json = JSON.stringify(parsed.doc)
  db.insert(templateDrafts)
    .values({
      id: doc.templateId,
      title: doc.title,
      docJson: json,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: templateDrafts.id,
      set: { title: doc.title, docJson: json, updatedAt: now, deletedAt: null },
    })
    .run()
  return { id: doc.templateId, title: doc.title, updatedAt: now, doc: parsed.doc }
}

export function listTemplateDrafts(database?: LearningHubDB): DraftRecord[] {
  const db = database ?? getDb()
  const out: DraftRecord[] = []
  for (const r of db
    .select()
    .from(templateDrafts)
    .where(isNull(templateDrafts.deletedAt))
    .orderBy(desc(templateDrafts.updatedAt))
    .all()) {
    const doc = readDoc(r.docJson)
    if (doc) out.push({ id: r.id, title: r.title, updatedAt: r.updatedAt, doc })
  }
  return out
}

export function getTemplateDraft(id: string, database?: LearningHubDB): DraftRecord | null {
  return listTemplateDrafts(database).find((d) => d.id === id) ?? null
}

/** Soft delete. Releases and installed copies of the template stay. */
export function deleteTemplateDraft(
  id: string,
  now = Date.now(),
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const r = db
    .update(templateDrafts)
    .set({ deletedAt: now })
    .where(and(eq(templateDrafts.id, id), isNull(templateDrafts.deletedAt)))
    .run()
  return r.changes > 0
}

/** A release is never edited (VTB-400 rule 4): an existing version is refused. */
export function addTemplateRelease(
  input: { doc: TemplateDocument; version: string; createdAt?: number },
  database?: LearningHubDB,
): ReleaseRecord {
  const db = database ?? getDb()
  const v = parseVersion(input.version)
  if (!v) throw new TemplateStoreError('bad-version', 'version must look like 1.2.3')
  const parsed = parseTemplateDocument(input.doc)
  if (!parsed.ok) throw new TemplateStoreError('invalid', parsed.issues[0]?.message ?? 'invalid')
  const version = `${v.major}.${v.minor}.${v.patch}`
  const id = `${parsed.doc.templateId}@${version}`
  const createdAt = input.createdAt ?? Date.now()
  const hash = documentHash(parsed.doc)
  return withTransaction((tx) => {
    if (tx.select().from(templateReleases).where(eq(templateReleases.id, id)).get())
      throw new TemplateStoreError('exists', `release ${version} already exists`)
    tx.insert(templateReleases)
      .values({
        id,
        templateId: parsed.doc.templateId,
        version,
        hash,
        docJson: JSON.stringify(parsed.doc),
        createdAt,
      })
      .run()
    return { templateId: parsed.doc.templateId, version, hash, createdAt, doc: parsed.doc }
  }, db)
}

/**
 * Record that the creator confirmed rights on a release. Set once: a second call keeps the first
 * time, so the stored value is when the creator first confirmed. Returns false when the release
 * does not exist.
 */
export function confirmTemplateReleaseRights(
  input: { templateId: string; version: string; at?: number },
  database?: LearningHubDB,
): { ok: boolean; rightsConfirmedAt?: number } {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(templateReleases)
    .where(
      and(
        eq(templateReleases.templateId, input.templateId),
        eq(templateReleases.version, input.version),
      ),
    )
    .get()
  if (!row) return { ok: false }
  if (row.rightsConfirmedAt !== null) return { ok: true, rightsConfirmedAt: row.rightsConfirmedAt }
  const at = input.at ?? Date.now()
  db.update(templateReleases)
    .set({ rightsConfirmedAt: at })
    .where(eq(templateReleases.id, row.id))
    .run()
  return { ok: true, rightsConfirmedAt: at }
}

export function listTemplateReleases(
  templateId: string,
  database?: LearningHubDB,
): ReleaseRecord[] {
  const db = database ?? getDb()
  const out: ReleaseRecord[] = []
  for (const r of db
    .select()
    .from(templateReleases)
    .where(eq(templateReleases.templateId, templateId))
    .orderBy(desc(templateReleases.createdAt), desc(templateReleases.id))
    .all()) {
    const doc = readDoc(r.docJson)
    if (doc && documentHash(doc) === r.hash)
      out.push({
        templateId: r.templateId,
        version: r.version,
        hash: r.hash,
        createdAt: r.createdAt,
        ...(r.rightsConfirmedAt !== null ? { rightsConfirmedAt: r.rightsConfirmedAt } : {}),
        doc,
      })
  }
  return out
}

export function saveTemplateInstall(
  id: string,
  install: InstalledTemplate,
  now = Date.now(),
  database?: LearningHubDB,
): InstallRecord {
  const db = database ?? getDb()
  const json = JSON.stringify(install)
  db.insert(templateInstalls)
    .values({
      id,
      templateId: install.templateId,
      version: install.version,
      installJson: json,
      installedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: templateInstalls.id,
      set: { version: install.version, installJson: json, updatedAt: now },
    })
    .run()
  return { id, installedAt: now, updatedAt: now, install }
}

function readInstall(row: typeof templateInstalls.$inferSelect): InstallRecord | null {
  try {
    const i = JSON.parse(row.installJson) as InstalledTemplate
    const base = parseTemplateDocument(i.base)
    const doc = parseTemplateDocument(i.doc)
    if (!base.ok || !doc.ok) return null
    return {
      id: row.id,
      installedAt: row.installedAt,
      updatedAt: row.updatedAt,
      install: { ...i, base: base.doc, doc: doc.doc },
    }
  } catch {
    return null
  }
}

export function listTemplateInstalls(database?: LearningHubDB): InstallRecord[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(templateInstalls)
    .orderBy(desc(templateInstalls.installedAt))
    .all()
    .map(readInstall)
    .filter((r): r is InstallRecord => r !== null)
}

export function removeTemplateInstall(id: string, database?: LearningHubDB): boolean {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    tx.delete(templateInstallUpdates).where(eq(templateInstallUpdates.installId, id)).run()
    return tx.delete(templateInstalls).where(eq(templateInstalls.id, id)).run().changes > 0
  }, db)
}

export function listInstallUpdates(installId: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  return db
    .select()
    .from(templateInstallUpdates)
    .where(eq(templateInstallUpdates.installId, installId))
    .orderBy(desc(templateInstallUpdates.id))
    .all()
    .map((r) => ({
      from: r.fromVersion,
      to: r.toVersion,
      at: r.appliedAt,
      conflicts: JSON.parse(r.conflictsJson) as MergeConflict[],
    }))
}

export type ApplyUpdateResult =
  | {
      ok: true
      applied: boolean
      install: InstalledTemplate
      conflicts: MergeConflict[]
      level: string
    }
  | { ok: false; code: string; message: string }

/**
 * Apply a stored release to an installed copy. One transaction: the install row and the update
 * row change together or not at all, and a second call with the same release changes nothing.
 */
export function applyTemplateUpdate(
  installId: string,
  version: string,
  now = Date.now(),
  database?: LearningHubDB,
): ApplyUpdateResult {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const row = tx.select().from(templateInstalls).where(eq(templateInstalls.id, installId)).get()
    const rec = row ? readInstall(row) : null
    if (!rec)
      return {
        ok: false,
        code: 'not-found',
        message: 'installed copy not found',
      } as ApplyUpdateResult
    const relRow = tx
      .select()
      .from(templateReleases)
      .where(
        and(
          eq(templateReleases.templateId, rec.install.templateId),
          eq(templateReleases.version, version),
        ),
      )
      .get()
    const doc = relRow ? readDoc(relRow.docJson) : null
    if (!relRow || !doc || documentHash(doc) !== relRow.hash)
      return { ok: false, code: 'not-found', message: `release ${version} not found` }
    const r: MergeResult = mergeUpdate(rec.install, { version: relRow.version, doc })
    if (!r.ok) return { ok: false, code: r.code, message: r.message }
    if (r.applied) {
      tx.update(templateInstalls)
        .set({ version: r.install.version, installJson: JSON.stringify(r.install), updatedAt: now })
        .where(eq(templateInstalls.id, installId))
        .run()
      tx.insert(templateInstallUpdates)
        .values({
          installId,
          fromVersion: rec.install.version,
          toVersion: r.install.version,
          appliedAt: now,
          conflictsJson: JSON.stringify(r.conflicts),
        })
        .run()
    }
    return {
      ok: true,
      applied: r.applied,
      install: r.install,
      conflicts: r.conflicts,
      level: r.level,
    }
  }, db)
}
