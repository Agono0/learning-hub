/**
 * Render proof for the access overview (spec 11.103, PRM-1070 to PRM-1079).
 *
 * NOT a test and NOT a build. It renders `AccessOverviewView` with react-dom/server into static
 * HTML, compiles the app's own stylesheet for that HTML, loads it in headless Chromium at a desktop
 * and a phone width, in English and in Arabic RTL, and FAILS NON-ZERO when any element runs past the
 * viewport or the page scrolls sideways. Screenshots land in /tmp/access-overview-shots/.
 *
 * Usage: npx tsx --tsconfig tsconfig.overview.json scripts/access-overview-render.tsx
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { chromium } from '@playwright/test'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import type { OverviewPayload } from '../apps/web/src/components/AccessOverviewView'

const OUT = '/tmp/access-overview-shots'
const ROOT = path.resolve(__dirname, '..')

const payload: OverviewPayload = {
  ok: true,
  rows: [
    {
      workspaceId: 'w-team',
      name: 'Team workspace',
      kind: 'page-workspace',
      state: 'active',
      membership: 'active',
      role: 'editor',
      guest: false,
      suspended: false,
      archived: false,
      reachableCount: 12,
    },
    {
      workspaceId: 'w-guest',
      name: 'Partner company',
      kind: 'page-workspace',
      state: 'active',
      membership: 'guest',
      role: 'viewer',
      guest: true,
      suspended: false,
      archived: false,
      reachableCount: 3,
    },
    {
      workspaceId: 'w-paused',
      name: 'Old team',
      kind: 'workspace',
      state: 'active',
      membership: 'suspended',
      role: 'commenter',
      guest: false,
      suspended: true,
      archived: false,
      reachableCount: null,
    },
    {
      workspaceId: 'w-archived',
      name: 'Archived workspace',
      kind: 'workspace',
      state: 'archived',
      membership: 'active',
      role: 'admin',
      guest: false,
      suspended: false,
      archived: true,
      reachableCount: 40,
    },
  ],
  limitKeys: [
    'access.overview.limit.link',
    'access.overview.limit.audience',
    'access.overview.limit.check',
    'access.overview.limit.suspended',
    'access.overview.limit.export',
    'access.overview.limit.activity',
    'access.overview.limit.security',
  ],
  detail: {
    workspaceId: 'w-team',
    powers: {
      held: [
        'content.read',
        'content.comment',
        'content.create',
        'content.edit',
        'content.delete',
        'sharing.invite',
        'members.read',
      ],
      missing: ['members.role', 'members.remove', 'settings.workspace'],
      ownerExclusive: ['danger.transfer-ownership', 'danger.delete-workspace'],
      readOnly: false,
    },
    list: {
      matched: 12,
      truncated: true,
      cap: 200,
      manageOnly: false,
      groups: [
        {
          folderId: 'f1',
          folderTitle: 'Reading folder with a long name for clipping',
          items: [
            {
              pageId: 'p1',
              title: 'Inside the folder',
              folderId: 'f1',
              role: 'editor',
              manageable: true,
              linkOnly: false,
            },
            {
              pageId: 'p2',
              title: 'A page reached only by a shared link',
              folderId: 'f1',
              role: 'viewer',
              manageable: false,
              linkOnly: true,
            },
          ],
        },
        {
          folderId: null,
          folderTitle: null,
          items: [
            {
              pageId: 'p3',
              title: 'Root page',
              folderId: null,
              role: 'admin',
              manageable: true,
              linkOnly: false,
            },
          ],
        },
      ],
    },
  },
}

const empty: OverviewPayload = { ok: true, rows: [], limitKeys: [], detail: null }

function page(locale: 'en' | 'ar', body: OverviewPayload, css: string): string {
  const View = (
    globalThis as unknown as {
      __View: typeof import('../apps/web/src/components/AccessOverviewView').AccessOverviewView
    }
  ).__View
  const html = renderToStaticMarkup(
    <View
      locale={locale}
      data={body}
      failed={false}
      forMember={null}
      selected={body.detail ? 'w-team' : null}
      manageOnly={false}
      onSelect={() => {}}
      onToggleManage={() => {}}
    />,
  )
  return `<!doctype html><html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>${css}</style></head><body class="bg-[var(--color-hub-bg,#faf9f5)]">${html}</body></html>`
}

async function css(): Promise<string> {
  const from = path.join(ROOT, 'apps/web/app/globals.css')
  const source = readFileSync(from, 'utf8')
  const result = await postcss([tailwind()]).process(source, { from })
  return result.css
}

async function main() {
  // tsx compiles JSX with the classic runtime here, so React must exist before the view loads.
  ;(globalThis as unknown as { React: typeof React }).React = React
  const { AccessOverviewView } = await import('../apps/web/src/components/AccessOverviewView')
  ;(globalThis as unknown as { __View: typeof AccessOverviewView }).__View = AccessOverviewView
  mkdirSync(OUT, { recursive: true })
  const sheet = await css()
  const browser = await chromium.launch()
  const failures: string[] = []
  try {
    for (const locale of ['en', 'ar'] as const) {
      for (const [label, body] of [
        ['filled', payload],
        ['empty', empty],
      ] as const) {
        for (const width of [1280, 390]) {
          const file = path.join(OUT, `${label}-${locale}-${width}.html`)
          writeFileSync(file, page(locale, body, sheet))
          const ctx = await browser.newContext({ viewport: { width, height: 900 } })
          const tab = await ctx.newPage()
          await tab.goto(`file://${file}`)
          await tab.waitForTimeout(150)
          const found = await tab.evaluate(() => {
            const root = document.documentElement
            const wide: string[] = []
            for (const el of Array.from(document.querySelectorAll('main *'))) {
              const r = (el as HTMLElement).getBoundingClientRect()
              if (r.width === 0) continue
              if (r.right > root.clientWidth + 1 || r.left < -1) {
                wide.push(
                  `${el.tagName.toLowerCase()} ${(el as HTMLElement).className}`.slice(0, 90),
                )
              }
            }
            return { scroll: root.scrollWidth, client: root.clientWidth, wide: wide.slice(0, 6) }
          })
          await tab.screenshot({
            path: path.join(OUT, `${label}-${locale}-${width}.png`),
            fullPage: true,
          })
          await ctx.close()
          const tag = `${label}/${locale}/${width}`
          if (found.scroll > found.client + 1) {
            failures.push(`${tag}: page scrolls horizontally (${found.scroll} > ${found.client})`)
          }
          if (found.wide.length > 0)
            failures.push(`${tag}: past the viewport: ${found.wide.join(' | ')}`)
          console.log(
            `${tag} scroll=${found.scroll} client=${found.client} wide=${found.wide.length}`,
          )
        }
      }
    }
  } finally {
    await browser.close()
  }
  if (failures.length > 0) {
    console.error('\nCLIPPING:\n' + failures.join('\n'))
    process.exit(1)
  }
  console.log('\nno clipping in en or ar, at 1280 and 390')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
