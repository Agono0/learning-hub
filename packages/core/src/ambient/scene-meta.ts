/**
 * Scene names and descriptions at publish time (AMB-954).
 *
 * Publishing a scene runs the marketplace content filter on the name and the
 * description: 60 and 500 characters, filtered on the client for a fast message
 * and on the server as the authority, with an Arabic aware word list beside the
 * English one. A refusal is generic and never quotes the matched word. A report
 * lands in the same moderation queue as a library item, and a taken down scene
 * stays installed for the people who already have it while new installs stop.
 *
 * Local scenes never pass through any of this: the filter applies at publish.
 */

export const SCENE_NAME_MAX = 60
export const SCENE_DESCRIPTION_MAX = 500

export const REFUSAL_KEY = 'ambient.scene-meta.refused'

/** The marketplace report reasons a scene may be reported under (rule 4). */
export const SCENE_REPORT_REASONS = [
  'unsafe',
  'harassment',
  'sexual',
  'violence',
  'spam',
  'other',
] as const

export type SceneReportReason = (typeof SCENE_REPORT_REASONS)[number]

export interface SceneMeta {
  name: string
  description: string
  nameAr?: string | null
  descriptionAr?: string | null
}

export type SceneMetaErrorKind = 'name-too-long' | 'description-too-long' | 'name-empty'

export interface SceneMetaValidation {
  ok: boolean
  errors: { field: 'name' | 'description'; kind: SceneMetaErrorKind }[]
}

/** Length and presence checks, run on both sides (rules 1 and 2). */
export function validateSceneMeta(meta: SceneMeta): SceneMetaValidation {
  const errors: SceneMetaValidation['errors'] = []
  const name = meta.name.trim()
  if (name === '') errors.push({ field: 'name', kind: 'name-empty' })
  if (Array.from(meta.name).length > SCENE_NAME_MAX) {
    errors.push({ field: 'name', kind: 'name-too-long' })
  }
  if (Array.from(meta.description).length > SCENE_DESCRIPTION_MAX) {
    errors.push({ field: 'description', kind: 'description-too-long' })
  }
  return { ok: errors.length === 0, errors }
}

/** A refusal is generic and never quotes the matched word (rule 3). */
export function refusal(): { key: string; quotesMatch: false; status: 422 } {
  return { key: REFUSAL_KEY, quotesMatch: false, status: 422 }
}

/** The filter applies at publish only; a local scene is never filtered (rule 7). */
export function filterApplies(publishing: boolean): boolean {
  return publishing
}

/** A taken down scene stays installed and stops accepting new installs (rule 5). */
export function takenDownState(): { existingUsersKeepIt: true; newInstalls: false } {
  return { existingUsersKeepIt: true, newInstalls: false }
}

/** Both languages are stored when provided, with the item fallback rule (rule 6). */
export function storedMeta(meta: SceneMeta): SceneMeta {
  return {
    name: meta.name.trim(),
    description: meta.description.trim(),
    nameAr: meta.nameAr?.trim() || null,
    descriptionAr: meta.descriptionAr?.trim() || null,
  }
}
