/**
 * S6-AJ harness entry: mounts one panel chosen by ?screen=, with mocked transport. Locale and
 * theme come from the query (?lang=ar&theme=dark). Fixtures cover each panel's real states.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '@learning-hub/core/i18n'
import { registerCatalog, CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links.ar'
import { DeadEndsPanel } from '../../src/components/pages/DeadEndsPanel'
import { ExternalLinksPanel } from '../../src/components/pages/ExternalLinksPanel'
import { HeadingAnchorsPanel } from '../../src/components/pages/HeadingAnchorsPanel'
import { HumanIdPanel } from '../../src/components/pages/HumanIdPanel'
import {
  HomeCardsView,
  HomeCustomizePanel,
  HomeNoteBanner,
} from '../../src/components/pages/HomeCustomizePanel'

const q = new URLSearchParams(window.location.search)
const screen = q.get('screen') ?? 'deadends'
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'

// The Arabic catalog loads on demand in the app; the harness registers it up front, plus the
// S6-AJ lane, whose generated aggregator entries land when the section runs gen-lane-catalogs.
registerCatalog('ar', arabicCatalog)
Object.assign(CATALOGS.en, laneEn)
Object.assign(CATALOGS.ar, laneAr)

const t = createTranslator(lang).t

const deadEnds = {
  deadEnds: [
    {
      id: 'page-a',
      title: 'Reading notes on attention',
      incoming: 0,
      suggestions: [
        { id: 'page-b', title: 'Weekly log' },
        { id: 'page-c', title: 'Focus experiments' },
      ],
    },
    {
      id: 'page-d',
      title: 'A very long dead end title that keeps going to probe wrapping on narrow widths',
      incoming: 2,
      suggestions: [],
    },
  ],
  exempt: [
    { id: 'page-e', title: 'Tiny stub', incoming: 0, reason: 'stub' },
    { id: 'page-f', title: 'Old draft', incoming: 1, reason: 'trashed' },
  ],
}

const externalLinks = {
  links: [
    {
      url: 'https://example.com/articles/a-rather-long-external-link-address-for-wrap-probing',
      display: 'example.com/articles/a-rather-long-external-link-address-for-wrap-probing',
      allowed: true,
      refusal: null,
      state: 'timeout',
      stateLabelKey: 'external.state.timeout',
      badge: true,
      crossHostRedirect: false,
      checkedAt: 1733400000000,
      due: true,
    },
    {
      url: 'https://ok.example/',
      display: 'ok.example',
      allowed: true,
      refusal: null,
      state: 'ok',
      stateLabelKey: 'external.state.ok',
      badge: false,
      crossHostRedirect: true,
      checkedAt: 1733400000000,
      due: false,
    },
    {
      url: 'http://192.168.0.1/admin',
      display: '192.168.0.1/admin',
      allowed: false,
      refusal: 'private',
      state: null,
      stateLabelKey: null,
      badge: false,
      crossHostRedirect: false,
      checkedAt: null,
      due: false,
    },
    {
      url: 'https://never.example/',
      display: 'never.example',
      allowed: true,
      refusal: null,
      state: null,
      stateLabelKey: null,
      badge: false,
      crossHostRedirect: false,
      checkedAt: null,
      due: false,
    },
  ],
}

const anchors = {
  anchors: [
    { blockId: 'b1', anchorId: 'a1b2c3', slug: 'intro', text: 'Intro', level: 1, href: '#a1b2c3' },
    {
      blockId: 'b2',
      anchorId: 'd4e5f6',
      slug: 'methods',
      text: 'Methods, a heading long enough to wrap on a narrow screen',
      level: 2,
      href: '#d4e5f6',
    },
  ],
  refused: ['b3'],
  limit: 50,
}

const humanId = {
  format: { kind: 'prefix', prefix: 'ZK' },
  counter: 7,
  inUse: 7,
  next: 'ZK-0008',
}

const homeLayout = {
  layout: [
    { kind: 'continue', order: 0, visible: true },
    { kind: 'today', order: 1, visible: true },
    { kind: 'favorites', order: 2, visible: true },
    { kind: 'recent', order: 3, visible: false },
    { kind: 'catch-up', order: 4, visible: true },
    { kind: 'reviews-due', order: 5, visible: true },
    { kind: 'reminders', order: 6, visible: false },
  ],
  landing: { kind: 'home' },
}

;(globalThis as unknown as { __mock: unknown }).__mock = {
  get: (path: string) => {
    if (path.includes('/api/pages/dead-ends')) return deadEnds
    if (path.includes('/external-links')) return externalLinks
    if (path.includes('/heading-anchors')) return anchors
    if (path.includes('/api/pages/human-id')) return humanId
    if (path.includes('/api/home/layout')) return homeLayout
    return {}
  },
  send: () => ({ ok: true, mixed: true, format: humanId.format }),
}

function Screen() {
  switch (screen) {
    case 'external':
      return <ExternalLinksPanel workspaceId="ws1" pageId="page-1" t={t} />
    case 'anchors':
      return <HeadingAnchorsPanel workspaceId="ws1" pageId="page-1" t={t} />
    case 'humanid':
      return <HumanIdPanel workspaceId="ws1" pageId="page-1" humanId="ZK-0007" canEdit t={t} />
    case 'home':
      return (
        <div>
          <HomeNoteBanner
            note={{
              id: 'n1',
              text: 'Demo day moves to Thursday',
              link: 'https://example.com/demo',
            }}
            onDismiss={() => {}}
            t={t}
          />
          <HomeCardsView
            cards={[
              { id: 'page-x', title: 'Goals', icon: '🎯', cover: null, line: 'Pinned today' },
              {
                id: 'page-y',
                title: 'Reading list with a longer card title',
                icon: null,
                cover: null,
                line: '',
              },
              {
                id: 'page-z',
                title: 'Roadmap',
                icon: '🗺️',
                cover: null,
                line: 'Updated yesterday',
              },
            ]}
            onOpen={() => {}}
            t={t}
          />
          <HomeCustomizePanel workspaceId="ws1" t={t} />
        </div>
      )
    default:
      return <DeadEndsPanel workspaceId="ws1" onOpen={() => {}} t={t} />
  }
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="mx-auto max-w-2xl p-4 text-neutral-900 dark:text-neutral-100">
    <Screen />
  </div>,
)
