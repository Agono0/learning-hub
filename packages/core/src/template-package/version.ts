/** Version numbers and release levels (VTB-500). The system computes the minimum level from the diff. */
import { MAX_DIFF_CHANGES, type Change, type ReleaseDiff } from './diff'

export type ReleaseLevel = 'none' | 'patch' | 'minor' | 'major'
const ORDER: ReleaseLevel[] = ['none', 'patch', 'minor', 'major']

export interface Version {
  major: number
  minor: number
  patch: number
}

const RE = /^(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/

export function parseVersion(text: string): Version | null {
  const m = RE.exec(text.trim())
  return m ? { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) } : null
}
export const formatVersion = (v: Version) => `${v.major}.${v.minor}.${v.patch}`
export function compareVersions(a: Version, b: Version): -1 | 0 | 1 {
  for (const k of ['major', 'minor', 'patch'] as const)
    if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1
  return 0
}
export const FIRST_VERSION: Version = { major: 1, minor: 0, patch: 0 }

export function bumpVersion(v: Version, level: Exclude<ReleaseLevel, 'none'>): Version {
  if (level === 'major') return { major: v.major + 1, minor: 0, patch: 0 }
  if (level === 'minor') return { major: v.major, minor: v.minor + 1, patch: 0 }
  return { ...v, patch: v.patch + 1 }
}

export interface LevelReason {
  level: ReleaseLevel
  change: Change
  text: string
}

function levelOf(c: Change): { level: ReleaseLevel; text: string } {
  switch (c.kind) {
    case 'node-removed':
      return c.touchesLearnerState
        ? { level: 'major', text: `removes node ${c.id} which can hold learner input` }
        : { level: 'minor', text: `removes node ${c.id}` }
    case 'node-kind':
      return { level: 'major', text: `changes the widget kind of node ${c.id}` }
    case 'page-removed':
      return { level: 'major', text: `removes page ${c.id}` }
    case 'variable-removed':
      return { level: 'major', text: `removes variable ${c.id}` }
    case 'variable-changed':
      return { level: 'major', text: `changes variable ${c.id}, which can hold learner state` }
    case 'lock':
      return c.touchesLearnerState
        ? { level: 'major', text: `changes who owns node ${c.id} (${c.detail})` }
        : { level: 'minor', text: `changes access on node ${c.id}` }
    case 'node-moved':
      return c.touchesLearnerState
        ? { level: 'major', text: `moves node ${c.id} which can hold learner input` }
        : { level: 'minor', text: `moves node ${c.id}` }
    case 'node-added':
    case 'page-added':
    case 'variable-added':
    case 'node-order':
    case 'page-changed':
    case 'hidden':
    case 'binding':
    case 'breakpoint':
      return { level: 'minor', text: `${c.kind.replace('-', ' ')} ${c.id}` }
    case 'token':
      return c.structural
        ? { level: 'minor', text: `adds or removes token ${c.id}` }
        : { level: 'patch', text: `changes a value in token ${c.id}` }
    case 'style':
      return c.structural
        ? { level: 'minor', text: `changes the layout of node ${c.id} (${c.detail})` }
        : { level: 'patch', text: `changes a style value on node ${c.id} (${c.detail})` }
    case 'meta':
      return { level: 'patch', text: 'changes template details' }
    default:
      return { level: 'patch', text: `${c.kind} ${c.id}` }
  }
}

/** The lowest level a release may claim, with the reasons for anything above patch. */
export function computeLevel(diff: ReleaseDiff): { level: ReleaseLevel; reasons: LevelReason[] } {
  if (diff.total === 0) return { level: 'none', reasons: [] }
  const reasons: LevelReason[] = diff.changes.map((change) => ({ change, ...levelOf(change) }))
  let level: ReleaseLevel = diff.truncated || diff.total > MAX_DIFF_CHANGES ? 'major' : 'patch'
  for (const r of reasons) if (ORDER.indexOf(r.level) > ORDER.indexOf(level)) level = r.level
  return { level, reasons: reasons.filter((r) => r.level === level && level !== 'patch') }
}

export type ClaimResult =
  | { ok: true; version: Version }
  | {
      ok: false
      code: 'no-changes' | 'not-higher' | 'level-too-low' | 'bad-version'
      reasons: string[]
    }

/**
 * Check a creator's claimed next version against the previous release and the diff. A claim below
 * the computed level is refused with the reasons (VTB-500 rule 5). A version not above the latest
 * is refused (rule 7).
 */
export function checkClaim(
  prev: Version | null,
  claimed: string,
  diff: ReleaseDiff | null,
): ClaimResult {
  const next = parseVersion(claimed)
  if (!next) return { ok: false, code: 'bad-version', reasons: ['version must look like 1.2.3'] }
  if (!prev || !diff) return { ok: true, version: next }
  if (diff.total === 0)
    return { ok: false, code: 'no-changes', reasons: [`no changes since ${formatVersion(prev)}`] }
  if (compareVersions(next, prev) <= 0)
    return {
      ok: false,
      code: 'not-higher',
      reasons: [`${claimed} is not higher than ${formatVersion(prev)}`],
    }
  const need = computeLevel(diff)
  const claimedLevel: ReleaseLevel =
    next.major > prev.major ? 'major' : next.minor > prev.minor ? 'minor' : 'patch'
  if (ORDER.indexOf(claimedLevel) < ORDER.indexOf(need.level))
    return {
      ok: false,
      code: 'level-too-low',
      reasons: need.reasons.length
        ? need.reasons.map((r) => r.text)
        : [`needs at least ${need.level}`],
    }
  return { ok: true, version: next }
}
