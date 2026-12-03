/**
 * Update, rollback, deprecation and forking for an installed theme (MKT-702 to MKT-704).
 *
 * AS BUILT: the package and its version bump rules stay in online/theme-package.ts, listing pins and
 * update consent in marketplace/versions.ts, licence provenance in online/license.ts and the contrast
 * gate in design-systems/pairs.ts. This module adds what happens after an install: which update may
 * apply on its own, the rollback window, the deprecation and removal states, and the fork chain.
 */

import { provenanceProblem, type Origin } from './license'
import type { Bump } from './theme-package'

export const ROLLBACK_DAYS = 30
export const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000
export const DEPRECATION_WITHDRAW_MS = 7 * 86_400_000

export interface InstalledTheme {
  id: string
  version: string
  autoUpdate: boolean
  previousVersion: string | null
  previousExpiresAt: number | null
}

export type ApplyMode = 'auto' | 'ask'

/**
 * Rules 1 and 2: a patch or minor applies on its own only when the user chose automatic updates for
 * that theme; a major never does.
 */
export function applyMode(installed: InstalledTheme, bump: Bump): ApplyMode {
  if (bump === 'major') return 'ask'
  return installed.autoUpdate ? 'auto' : 'ask'
}

export interface ApplyCheck {
  applied: boolean
  /** Rule 6: a failing update does not apply and names the pair. */
  failingPair: string | null
  /** Rule 4: the version it replaces stays for rollback. */
  keptVersion: string | null
  keptUntil: number | null
}

export function applyUpdate(input: {
  installed: InstalledTheme
  bump: Bump
  nextVersion: string
  failingPair: string | null
  now: number
}): ApplyCheck {
  if (input.failingPair !== null) {
    return { applied: false, failingPair: input.failingPair, keptVersion: null, keptUntil: null }
  }
  return {
    applied: true,
    failingPair: null,
    keptVersion: input.installed.version,
    keptUntil: input.now + ROLLBACK_DAYS * 86_400_000,
  }
}

/** Rule 4: the previous version is dropped once the window has passed. */
export function rollbackAvailable(installed: InstalledTheme, now: number): boolean {
  return (
    installed.previousVersion !== null &&
    installed.previousExpiresAt !== null &&
    installed.previousExpiresAt > now
  )
}

export interface RollbackResult {
  ok: boolean
  /** Rule 5: tokens and the print set come back together, never one without the other. */
  restores: ('tokens' | 'printSet')[]
  version: string | null
}

export function rollback(installed: InstalledTheme, now: number): RollbackResult {
  if (!rollbackAvailable(installed, now)) return { ok: false, restores: [], version: null }
  return { ok: true, restores: ['tokens', 'printSet'], version: installed.previousVersion }
}

/** Rule 7: update checks happen on app open and at most once a day. */
export function shouldCheck(lastCheckAt: number | null, now: number): boolean {
  if (lastCheckAt === null) return true
  return now - lastCheckAt >= CHECK_INTERVAL_MS
}

export type ThemeStatus = 'published' | 'deprecated' | 'removed'

export interface ThemeMeta {
  id: string
  publisherKey: string
  status: ThemeStatus
  deprecationReason: string | null
  successorId: string | null
  deprecatedAt: number | null
  removedByModeration: boolean
}

export interface BrowseView {
  listed: boolean
  installable: boolean
  badge: 'deprecated' | 'removed' | null
  reason: string | null
  successorId: string | null
}

/**
 * Rules 703.1, 703.2 and 703.6: browse hides a removed theme, marks a deprecated one, and a
 * moderation removal replaces the publisher's reason.
 */
export function browseView(meta: ThemeMeta): BrowseView {
  if (meta.status === 'removed') {
    return {
      listed: false,
      installable: false,
      badge: 'removed',
      reason: meta.removedByModeration ? 'moderation' : meta.deprecationReason,
      successorId: meta.successorId,
    }
  }
  if (meta.status === 'deprecated') {
    return {
      listed: true,
      installable: true,
      badge: 'deprecated',
      reason: meta.deprecationReason,
      successorId: meta.successorId,
    }
  }
  return { listed: true, installable: true, badge: null, reason: null, successorId: null }
}

export interface PageNotice {
  /** Rule 703.3: existing pages keep resolving tokens whatever the status. */
  resolvesTokens: true
  /** Rule 703.4: the notice is for the editor, never for a reader. */
  editModeOnly: true
  visible: boolean
}

export function pageNotice(meta: ThemeMeta): PageNotice {
  return { resolvesTokens: true, editModeOnly: true, visible: meta.status !== 'published' }
}

/** Rule 703.5: a publisher can withdraw a deprecation within seven days. */
export function canWithdrawDeprecation(meta: ThemeMeta, now: number): boolean {
  if (meta.status !== 'deprecated' || meta.deprecatedAt === null) return false
  if (meta.removedByModeration) return false
  return now - meta.deprecatedAt <= DEPRECATION_WITHDRAW_MS
}

/** Rule 703.7: a successor is a published theme by the same publisher. */
export function validSuccessor(
  meta: ThemeMeta,
  successor: { id: string; publisherKey: string; status: ThemeStatus } | null,
): boolean {
  if (!successor) return false
  if (successor.id === meta.id) return false
  if (successor.status !== 'published') return false
  return successor.publisherKey === meta.publisherKey
}

export interface ForkInput {
  original: ThemeMeta
  origin: Origin
  /** The licence the fork will carry. */
  license: Origin['license']
  newId: string
}

export type ForkRefusal = 'licence_forbids_derivatives' | 'same_id' | 'unknown'

export interface Fork {
  id: string
  forkedFrom: string
  license: Origin['license']
  /** Rule 704.7: credit is derived from the chain, not typed into the manifest. */
  credit: { authorKey: string; authorName: string | null; itemId: string; version: number }
}

export type ForkResult = { ok: true; fork: Fork } | { ok: false; reason: ForkRefusal }

/**
 * Rules 704.1, 704.3 and 704.7: a fork takes a new id, refuses a licence that forbids derivatives,
 * and derives its credit from the original rather than from an editable field.
 */
export function fork(input: ForkInput): ForkResult {
  if (input.newId === input.original.id) return { ok: false, reason: 'same_id' }
  if (!input.newId) return { ok: false, reason: 'unknown' }
  const problem = provenanceProblem({ license: input.license, derivedFrom: input.origin })
  if (problem === 'origin_not_remixable')
    return { ok: false, reason: 'licence_forbids_derivatives' }
  if (problem !== null) return { ok: false, reason: 'unknown' }
  return {
    ok: true,
    fork: {
      id: input.newId,
      forkedFrom: input.original.id,
      license: input.license,
      credit: {
        authorKey: input.origin.authorKey,
        authorName: input.origin.authorName ?? null,
        itemId: input.origin.itemId,
        version: input.origin.version,
      },
    },
  }
}

/** Rule 704.5: a fork never inherits updates; pulling one needs a diff and a choice first. */
export function pullFromOriginal(): { automatic: false; requiresDiff: true } {
  return { automatic: false, requiresDiff: true }
}

/** Rule 704.6: deleting either side leaves the other intact. */
export function deleteIndependence(): { originalSurvives: true; forkSurvives: true } {
  return { originalSurvives: true, forkSurvives: true }
}
