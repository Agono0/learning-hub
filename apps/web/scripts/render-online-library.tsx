/**
 * Renders the library's licence and rating surfaces to a static HTML file, so the page can be
 * looked at on a box where the dev server does not come up.
 *
 * What it renders is the real components (`LibraryPanels.tsx`) with fixture data, inside the app's
 * own stylesheet compiled by the same Tailwind plugin the app uses. What it does not prove: the
 * page's own wiring (which query feeds which prop) - that stays the route test's job.
 *
 *   npx tsx scripts/render-online-library.tsx /tmp/online.html
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --screenshot=/downloads/online-library-licence.png --window-size=1440,1400 file:///tmp/online.html
 */
import { writeFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Badge } from '@/ui/Feedback'
import {
  GovernanceChecklistPanel,
  InstalledThemesPanel,
  LibraryPublishPanel,
  LibraryRating,
  LibraryStatusChip,
} from '@/components/online/LibraryPanels'
import { NAV, navGroupLabel, navItemLabel } from '@/components/nav'
import { createTranslator } from '@learning-hub/core/i18n/index'

const out = process.argv[2] ?? '/tmp/online.html'
const itemId = 'item_' + 'a'.repeat(32)

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
client.setQueryData(['library-rating', itemId], {
  ok: true,
  itemId,
  score: 4.18,
  count: 7,
  distribution: { '1': 0, '2': 0, '3': 1, '4': 3, '5': 3 },
  flagged: false,
})

client.setQueryData(['online-status'], {
  ok: true,
  open: true,
  installedItemsWork: true,
  checkedAt: Date.parse('2026-12-03T00:00:00.000Z'),
})

client.setQueryData(['online-governance'], {
  ok: true,
  complete: false,
  remaining: ['member_theme_decided', 'contrast_minimum', 'exit_plan'],
  rows: [
    { item: 'default_design', verified: true, satisfied: true },
    { item: 'policy_set', verified: true, satisfied: true },
    { item: 'member_theme_decided', verified: false, satisfied: false },
    { item: 'contrast_minimum', verified: false, satisfied: false },
    { item: 'audit_enabled', verified: true, satisfied: true },
    { item: 'exit_plan', verified: false, satisfied: false },
  ],
})

client.setQueryData(['online-themes'], {
  ok: true,
  themes: [
    {
      themeId: 'midnight-ledger',
      name: 'Midnight Ledger',
      version: '1.1.0',
      author: 'Sam',
      license: 'CC-BY-4.0',
      rtl: false,
      previousVersion: '1.0.0',
      rollbackAvailable: true,
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ],
})

const { t } = createTranslator('en')
const explore = NAV.find((group) => group.group === 'Explore')
const onlineItem = explore?.items.find((item) => item.href === '/online')

// The real navigation model, so the shot shows the /online entry the app will show, with the label
// it takes from the catalog rather than a word typed here.
const sidebar = h(
  'nav',
  { className: 'w-56 shrink-0 border-r border-neutral-200 p-3 dark:border-(--hub-border)' },
  h(
    'div',
    { className: 'text-xs font-bold uppercase tracking-wide text-tertiary' },
    explore ? navGroupLabel(explore.group, t) : 'Explore',
  ),
  h(
    'ul',
    { className: 'mt-2 space-y-1' },
    (explore?.items ?? []).map((item) =>
      h(
        'li',
        { key: item.href },
        h(
          'a',
          {
            href: item.href,
            className:
              item.href === '/online'
                ? 'block rounded bg-indigo-600/15 px-2 py-1 text-sm font-semibold text-ac-text'
                : 'block rounded px-2 py-1 text-sm text-secondary',
          },
          navItemLabel(item, t),
        ),
      ),
    ),
  ),
  h(
    'p',
    { className: 'mt-2 text-[11px] text-faint' },
    onlineItem ? '/online, from the nav model' : 'MISSING /online ENTRY',
  ),
)

const body = renderToStaticMarkup(
  h(
    QueryClientProvider,
    { client },
    h(
      'div',
      { className: 'flex min-h-screen' },
      sidebar,
      h(
        'main',
        { className: 'mx-auto max-w-3xl space-y-6 p-8' },
        h('h1', { className: 'text-xl font-bold' }, 'Community Library'),
        h(LibraryStatusChip),
        // The listed item: its licence and its score, as the library card shows them.
        h(
          'div',
          { className: 'rounded-lg border border-neutral-200 p-4 dark:border-(--hub-border)' },
          h(
            'div',
            { className: 'flex items-center justify-between' },
            h(
              'span',
              { className: 'flex items-center gap-1.5' },
              h(Badge, { tone: 'accent' }, 'Deck'),
              h(Badge, { tone: 'neutral' }, 'CC-BY-4.0'),
            ),
            h('span', { className: 'text-xs text-tertiary' }, 'By Fixture Learner'),
          ),
          h('h4', { className: 'mt-2 text-base font-bold' }, 'Memory biases, drilled'),
          h(
            'p',
            { className: 'mt-1 text-xs text-faint' },
            'Thirty biases with retrieval prompts, remixed from a CC0 deck.',
          ),
          h(
            'div',
            { className: 'mt-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)' },
            h(LibraryRating, { itemId, authorKey: 'pk_fixture', installed: true }),
          ),
        ),
        h(InstalledThemesPanel),
        h(LibraryPublishPanel, { onPublished: () => {} }),
        h(GovernanceChecklistPanel),
      ),
    ),
  ),
)

const markup = `<!doctype html>
<html lang="en" class="dark">
<head><meta charset="utf-8"><title>/online library — licence and score</title>
<style>__CSS__</style></head>
<body class="bg-(--hub-bg) text-(--hub-text)">${body}</body>
</html>
`

async function css(): Promise<string> {
  try {
    const postcss = (await import('postcss')).default
    const tailwind = (await import('@tailwindcss/postcss')).default
    const { readFileSync } = await import('node:fs')
    const source = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
    const result = await postcss([tailwind()]).process(source, {
      from: new URL('../app/globals.css', import.meta.url).pathname,
    })
    return result.css
  } catch (error) {
    console.warn('[render] stylesheet not compiled, writing unstyled markup:', String(error))
    return ''
  }
}

css().then((sheet) => {
  writeFileSync(out, markup.replace('__CSS__', sheet))
  console.log(`[render] wrote ${out} (${sheet.length} bytes of css)`)
})
