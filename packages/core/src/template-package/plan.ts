/** What the release dialog shows: the diff, the lowest allowed level and a suggested version (VTB-500). */
import type { TemplateDocument } from '../template-doc'
import { diffReleases, type ReleaseDiff } from './diff'
import {
  FIRST_VERSION,
  bumpVersion,
  computeLevel,
  formatVersion,
  parseVersion,
  type LevelReason,
  type ReleaseLevel,
} from './version'

export interface PreviousRelease {
  version: string
  doc: TemplateDocument
}

export interface ReleasePlan {
  first: boolean
  diff: ReleaseDiff | null
  level: ReleaseLevel
  reasons: LevelReason[]
  suggested: string
  noChanges: boolean
}

export function planRelease(doc: TemplateDocument, prev: PreviousRelease | null): ReleasePlan {
  const pv = prev ? parseVersion(prev.version) : null
  if (!prev || !pv)
    return {
      first: true,
      diff: null,
      level: 'major',
      reasons: [],
      suggested: formatVersion(FIRST_VERSION),
      noChanges: false,
    }
  const diff = diffReleases(prev.doc, doc)
  const { level, reasons } = computeLevel(diff)
  return {
    first: false,
    diff,
    level,
    reasons,
    suggested: level === 'none' ? formatVersion(pv) : formatVersion(bumpVersion(pv, level)),
    noChanges: diff.total === 0,
  }
}
