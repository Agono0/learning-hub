/**
 * Publish checklist and confirmation (spec 49, VTB-430). A last review before a release leaves
 * the creator's device. Publishing is shown, confirmed and never automatic: nothing in this
 * module publishes, it only decides whether the button may be enabled and what the dialog says.
 *
 * Pure functions over the document. The UI calls `evaluatePublish` on every change and
 * `dryRunRelease` when the creator asks to check the package.
 */
import { checkAssets } from '../template-doc/assets'
import type { TemplateDocument } from '../template-doc/schema'
import { languageDirection, missingStrings } from '../template-doc/strings'
import {
  validateTemplateDocument,
  type KindLookup,
  type ValidationIssue,
} from '../template-doc/validate'
import { buildRelease, verifyRelease, type ReleaseManifest } from './build'
import {
  checkInstallable,
  computeNeeds,
  currentAppOffer,
  type InstallableCheck,
  type ReleaseNeeds,
} from './needs'

export const PUBLISH_VISIBILITIES = ['invite', 'link'] as const
export type PublishVisibility = (typeof PUBLISH_VISIBILITIES)[number]

/** Longest change note a release carries. */
export const PUBLISH_CHANGE_NOTE_MAX = 500

export type ChecklistCode =
  | 'document-error'
  | 'document-warning'
  | 'asset'
  | 'dynamic-ref'
  | 'incomplete-language'
  | 'no-rtl-variant'
  | 'rights-unconfirmed'
  | 'note-too-long'
  | 'no-change-note'
  | 'not-installable'

export interface ChecklistItem {
  code: ChecklistCode
  severity: 'error' | 'warning'
  /** Dot path or id the builder can focus, when there is one. */
  target?: string
  /** Short, untranslated facts the UI puts into its own translated sentence. */
  params: Record<string, string | number>
}

export interface PublishInput {
  doc: TemplateDocument
  version: string
  visibility: PublishVisibility
  /** Visibility the channel already has, when this template was published before. */
  currentVisibility: PublishVisibility | null
  /** The creator ticked "I made this or have the rights, and it holds no personal data". */
  rightsConfirmed: boolean
  /** The creator confirmed a second time after choosing link visibility. */
  linkConfirmed: boolean
  changeNote: string
  /** True when an earlier release exists, so a change note is expected. */
  hasPreviousRelease: boolean
  kinds?: KindLookup
  appVersion: string
}

export interface PublishSummary {
  version: string
  visibility: PublishVisibility
  /** Bytes of the document file. */
  size: number
  fileCount: number
  languages: string[]
  needs: ReleaseNeeds
  changeNote: string
}

export interface PublishEvaluation {
  items: ChecklistItem[]
  errors: ChecklistItem[]
  warnings: ChecklistItem[]
  /** True while the build step has nothing to say against publishing. */
  checksPass: boolean
  /** True when the visibility change needs the second confirmation (rule 3). */
  needsLinkConfirmation: boolean
  /** The button may be enabled: no error, rights confirmed, link confirmed when required. */
  canPublish: boolean
  summary: PublishSummary | null
}

/** Moving from invite to link is the stronger action. A first publish to link counts too. */
export function needsLinkConfirmation(
  current: PublishVisibility | null,
  next: PublishVisibility,
): boolean {
  return next === 'link' && current !== 'link'
}

const fromIssue = (i: ValidationIssue, severity: 'error' | 'warning'): ChecklistItem => ({
  code: severity === 'error' ? 'document-error' : 'document-warning',
  severity,
  target: i.nodeId ?? (i.path || undefined),
  params: { code: i.code, message: i.message },
})

/** Run every readiness check and say whether publishing is allowed (rules 1, 3, 5). */
export function evaluatePublish(input: PublishInput): PublishEvaluation {
  const { doc } = input
  const items: ChecklistItem[] = []

  const validation = validateTemplateDocument(doc, { kinds: input.kinds, mode: 'publish' })
  for (const e of validation.errors) items.push(fromIssue(e, 'error'))
  for (const w of validation.warnings) items.push(fromIssue(w, 'warning'))

  for (const a of checkAssets(doc, 'publish'))
    items.push({
      code: 'asset',
      severity: 'error',
      target: a.hash || undefined,
      params: { message: a.message },
    })

  const computed = computeNeeds(doc)
  for (const d of computed.dynamicRefs)
    items.push({
      code: 'dynamic-ref',
      severity: 'error',
      target: d.bindingId,
      params: { deckId: d.sourceId },
    })

  // Publishing with missing translations is allowed; the release lists what is incomplete.
  for (const lang of missingStrings(doc).incomplete)
    items.push({ code: 'incomplete-language', severity: 'warning', params: { language: lang } })

  const languages = [...new Set([doc.meta.language, ...doc.meta.languages])].sort()
  const rtlFirst = languageDirection(doc.meta.language) === 'rtl'
  if (!rtlFirst && !languages.some((l) => languageDirection(l) === 'rtl'))
    items.push({ code: 'no-rtl-variant', severity: 'warning', params: {} })

  if (!input.rightsConfirmed)
    items.push({ code: 'rights-unconfirmed', severity: 'error', params: {} })

  const note = input.changeNote.trim()
  if (note.length > PUBLISH_CHANGE_NOTE_MAX)
    items.push({
      code: 'note-too-long',
      severity: 'error',
      params: { chars: note.length, limit: PUBLISH_CHANGE_NOTE_MAX },
    })
  else if (input.hasPreviousRelease && note === '')
    items.push({ code: 'no-change-note', severity: 'warning', params: {} })

  const installable = checkInstallable(computed.needs, currentAppOffer(input.appVersion))
  if (!installable.ok)
    items.push({
      code: 'not-installable',
      severity: 'error',
      params: { widgets: installable.missing.widgets.join(',') },
    })

  const errors = items.filter((i) => i.severity === 'error')
  const warnings = items.filter((i) => i.severity === 'warning')
  const needsLink = needsLinkConfirmation(input.currentVisibility, input.visibility)
  const built = buildRelease(doc, input.version, 0)
  const summary: PublishSummary | null = built.ok
    ? {
        version: built.pkg.manifest.version,
        visibility: input.visibility,
        size: built.pkg.manifest.files.reduce((n, f) => n + f.size, 0),
        fileCount: built.pkg.manifest.files.length,
        languages: built.pkg.manifest.languages,
        needs: built.pkg.manifest.needs,
        changeNote: note,
      }
    : null

  return {
    items,
    errors,
    warnings,
    checksPass: errors.every((e) => e.code === 'rights-unconfirmed'),
    needsLinkConfirmation: needsLink,
    canPublish: errors.length === 0 && summary !== null && (!needsLink || input.linkConfirmed),
    summary,
  }
}

/** Visibility in words, the way the dialog and the details page say it (rule 3). */
export const VISIBILITY_WORDS: Record<PublishVisibility, string> = {
  invite: 'only people with an invite can install',
  link: 'anyone with the link can install',
}

export type DryRunResult =
  | {
      ok: true
      manifest: ReleaseManifest
      installable: InstallableCheck
      /** Bytes and hash of what a learner device would receive. */
      size: number
      hash: string
    }
  | { ok: false; stage: 'build' | 'verify'; failed: string; message: string }

/**
 * Build the package and verify it the way a learner device would, without publishing
 * (rule 6). Nothing is stored and nothing leaves the device.
 */
export function dryRunRelease(
  doc: TemplateDocument,
  version: string,
  appVersion: string,
  now: number,
): DryRunResult {
  const built = buildRelease(doc, version, now)
  if (!built.ok) return { ok: false, stage: 'build', failed: built.code, message: built.message }
  const verified = verifyRelease(built.pkg)
  if (!verified.ok)
    return { ok: false, stage: 'verify', failed: verified.failed, message: verified.message }
  const file = built.pkg.manifest.files[0]
  return {
    ok: true,
    manifest: built.pkg.manifest,
    installable: checkInstallable(built.pkg.manifest.needs, currentAppOffer(appVersion)),
    size: file.size,
    hash: file.hash,
  }
}
