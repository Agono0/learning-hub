/**
 * Profile duplication and starting points from an attempt (spec 24/02 ARE-018). Pure.
 *
 * A duplicate is an independent draft: the copy gets its own config object, so an edit to the copy
 * never reaches the source. Its names follow the "copy of X" pattern in both languages and stay
 * inside the 120 character name limit the save route enforces. A profile made from an attempt reads
 * the attempt's stored config text, never the live profile, so the paper that was sat is the paper
 * that gets copied. The stored copy always starts unshared: sharing is not part of a draft.
 */
import { validateExamProfile } from './validate'
import type { ExamLanguage, ExamProfileConfig, ExamProfileDraft } from './types'

/** Longest name the save route accepts, in UTF-16 code units (the zod `max(120)` count). */
export const COPY_NAME_MAX = 120
export const COPY_PREFIX_EN = 'Copy of '
export const COPY_PREFIX_AR = 'نسخة من '

/**
 * `prefix` followed by the trimmed name, cut at a whole character so a name never ends in half a
 * surrogate pair. A blank name gives the bare prefix, trimmed.
 */
export function copyName(name: string, prefix: string): string {
  const base = name.trim()
  if (base === '') return prefix.trimEnd()
  let out = ''
  for (const ch of base) {
    if (prefix.length + out.length + ch.length > COPY_NAME_MAX) break
    out += ch
  }
  return prefix + out
}

/** A structural copy through the same JSON form the database stores, so no shared references remain. */
function cloneConfig(config: ExamProfileConfig): ExamProfileConfig {
  return JSON.parse(JSON.stringify(config)) as ExamProfileConfig
}

/**
 * The names a copy carries in both languages (ARE-018 rule 2). One prefix rule
 * for the English name and one for the Arabic name, so a copied profile is a
 * copy in both: the caller resolves each prefix from the catalog, because the
 * wording belongs to the interface language and never to this module.
 */
export function copyNames(
  source: { nameEn: string; nameAr: string },
  prefixes: { en: string; ar: string },
): { nameEn: string; nameAr: string } {
  return {
    nameEn: copyName(source.nameEn, prefixes.en),
    nameAr: copyName(source.nameAr, prefixes.ar),
  }
}

/** The independent draft that "duplicate" writes: the same paper under a "copy of" name. */
export function duplicateDraft(source: ExamProfileDraft): ExamProfileDraft {
  return {
    nameEn: copyName(source.nameEn, COPY_PREFIX_EN),
    nameAr: copyName(source.nameAr, COPY_PREFIX_AR),
    regionTag: source.regionTag,
    language: source.language,
    sourceNote: source.sourceNote,
    config: cloneConfig(source.config),
  }
}

export type DraftFromSnapshotResult =
  | { ok: true; draft: ExamProfileDraft }
  | { ok: false; reason: 'snapshot_unreadable' | 'snapshot_invalid' }

/**
 * The draft for a new profile made from an attempt's stored config text. The caller supplies the
 * names and the rest of the metadata it chooses. Text that is not JSON, or a config that no
 * longer passes the current validation, is refused with a reason rather than copied half-broken.
 */
export function draftFromSnapshot(
  configJson: string,
  meta: {
    nameEn: string
    nameAr: string
    regionTag: string
    language: ExamLanguage
    sourceNote: string
  },
): DraftFromSnapshotResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(configJson)
  } catch {
    return { ok: false, reason: 'snapshot_unreadable' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'snapshot_unreadable' }
  }
  const draft: ExamProfileDraft = { ...meta, config: parsed as ExamProfileConfig }
  if (validateExamProfile(draft).length > 0) return { ok: false, reason: 'snapshot_invalid' }
  return { ok: true, draft }
}
