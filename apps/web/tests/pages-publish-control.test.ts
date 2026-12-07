/**
 * Publish control (spec 04 PGS-290…295) — the per-page publish dialog was written, given a lane
 * catalog and a route, and imported by nothing: `/p/[token]` served what it published while no
 * surface could turn publishing on. These pin the pieces the page toolbar now mounts: the control
 * is one button that opens nothing until it is asked, and the two helpers the dialog reads its
 * state through.
 *
 * Server render only: no fetch runs, so the control is in its unloaded state.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import {
  PublishControl,
  absoluteAddress,
  publishBadgeKey,
  publishNeedsShare,
  type PublishPayload,
  type PublishState,
} from '../src/components/pages/PublishDialog'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'

const t = (key: string): string => key

/** A publish row in the given status; every other field is the "never published" value. */
const state = (status: PublishState['status']): PublishState => ({
  status,
  token: null,
  address: null,
  includeChildren: false,
  searchIndex: false,
  visibleProperties: [],
  publishedAt: null,
  expiresAt: null,
  revokedAt: null,
  revokedBy: null,
  revokedReason: null,
})

/** A GET /api/pages/[id]/publish payload for a page in the given share and publish state. */
const payload = (
  linkState: PublishPayload['linkState'],
  status: PublishState['status'] = 'off',
): PublishPayload => ({
  publish: state(status),
  page: {
    id: 'page-1',
    title: en_legacy['switcher.kind.page'],
    locked: false,
    hasChildren: false,
    privateBlockCount: 0,
    properties: [],
  },
  linkState,
  canPublish: linkState === 'anyone',
  rules: { visible: [], never: [] },
})

describe('PublishControl', () => {
  it('renders one control button and no dialog until it is opened', () => {
    const html = renderToString(
      React.createElement(PublishControl, {
        workspaceId: 'ws-1',
        pageId: 'page-1',
        t,
        onRequestShare: () => {},
      }),
    )
    expect(html.match(/<button/g) ?? []).toHaveLength(1)
    expect(html).not.toContain('role="dialog"')
  })
})

describe('publishBadgeKey', () => {
  it('badges a live or taken-down page and nothing else', () => {
    expect(publishBadgeKey(null)).toBeNull()
    expect(publishBadgeKey(state('off'))).toBeNull()
    expect(publishBadgeKey(state('live'))).toBe('publish.badge.live')
    expect(publishBadgeKey(state('gone'))).toBe('publish.badge.gone')
  })
})

describe('publishNeedsShare', () => {
  it('sends an unshared, unpublished page to Share and nothing else', () => {
    // Not shared yet, not live: the dialog could only refuse, so the control points at Share.
    expect(publishNeedsShare(payload('off'))).toBe(true)
    expect(publishNeedsShare(payload('workspace'))).toBe(true)
    // Shared publicly: the dialog has work to do.
    expect(publishNeedsShare(payload('anyone'))).toBe(false)
    // Live pages keep the control even if the share row changed, so takedown stays reachable.
    expect(publishNeedsShare(payload('workspace', 'live'))).toBe(false)
    expect(publishNeedsShare(payload('anyone', 'live'))).toBe(false)
    // Nothing loaded (or the read failed): no refusal is guessed at.
    expect(publishNeedsShare(null)).toBe(false)
  })
})

describe('absoluteAddress', () => {
  it('leaves an absolute address alone and a path relative without a window', () => {
    expect(absoluteAddress(null)).toBeNull()
    expect(absoluteAddress('https://example.test/p/abc')).toBe('https://example.test/p/abc')
    expect(absoluteAddress('/p/abc')).toBe('/p/abc')
  })
})
