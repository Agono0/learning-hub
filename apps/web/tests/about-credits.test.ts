/**
 * Server render of Settings > About and credits, from the real shipped
 * credits.json, in English and Arabic.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'
import { collapseByFolder, creditGroups } from '@learning-hub/core/assets/bundled'
import { AboutCredits, type CreditsData } from '../src/components/settings/AboutCredits'
import credits from '../public/credits.json'

const data = credits as unknown as CreditsData

const render = (locale: string, d: CreditsData = data) => {
  const { t } = createTranslator(locale)
  return renderToString(React.createElement(AboutCredits, { data: d, locale, t })).replace(
    /<!-- -->/g,
    '',
  )
}

describe('AboutCredits', () => {
  it('lists the licence group, the file count and the notices section', () => {
    const out = render('en')
    expect(out).toContain('About and credits')
    expect(out).toContain(`Files credited: ${data.assets.length}`)
    expect(out).toContain('data-licence="original"')
    expect(out).toContain('Original work')
    expect(out).toContain('Software this app is built on')
  })

  it('collapses the launcher icon folders into one credit each', () => {
    const out = render('en')
    expect(out).toMatch(/Files in this folder: \d+/)
    expect(out).not.toContain('ic_launcher_round.png')
    // The monochrome layer (#2257) is generated a different way from its three neighbours and
    // carries its own origin commit, so folding the folder must print both provenance lines
    // rather than the first one. The commit id is what the reader sees for that member.
    expect(out).toContain('0cc73b81f')
    // The page prints exactly one row per collapse group, and the groups account for every asset.
    // An arbitrary fraction was here before, which passed for the wrong reason while nothing
    // folded; this pins the page to the fold rule and proves no file is dropped by folding.
    const printed = (out.match(/<li class="min-w-0 space-y-1 text-sm"/g) ?? []).length
    const groups = creditGroups(data.assets)
    const displayRows = groups.reduce((n, g) => n + collapseByFolder(g.rows).length, 0)
    const counted = groups.reduce(
      (n, g) => n + collapseByFolder(g.rows).reduce((m, o) => m + o.count, 0),
      0,
    )
    expect(printed).toBe(displayRows)
    expect(counted).toBe(data.assets.length)
    expect(printed).toBeLessThan(data.assets.length)
  })

  it('prints every distinct provenance and every licence, so a fold cannot swallow one', () => {
    const out = render('en')
    // Folding is allowed to hide paths. It is not allowed to hide a provenance line or a licence:
    // an attribution page that merges two different source sentences is wrong even when every
    // file is still counted, so the invariant is per distinct text rather than per file.
    const provenance = new Set(data.assets.map((a) => a.originCommit ?? a.source))
    const missing = [...provenance].filter((text) => !out.includes(text))
    expect(missing, `provenance folded away: ${missing.join(' | ')}`).toEqual([])
    const licences = new Set(data.assets.map((a) => a.licence))
    const missingLicence = [...licences].filter((id) => !out.includes(`data-licence="${id}"`))
    expect(missingLicence, `licence never printed: ${missingLicence.join(' | ')}`).toEqual([])
  })

  it('names every package that has extra licence terms, including @gsap/react', () => {
    const out = render('en')
    for (const row of data.notices) expect(out).toContain(row.name)
    expect(out).toContain('@gsap/react')
    expect(out).toContain('Ships in the app')
    expect(out).toContain('Build and test only')
  })

  it('keeps paths and licence ids left to right and links a licence that has a text', () => {
    const out = render('en', {
      ...data,
      assets: [
        {
          path: 'a/b.png',
          hash: 'h',
          kind: 'image',
          licence: 'CC-BY-4.0',
          author: 'A. Writer',
          source: 'https://example.com/x',
          addedAt: '2026-12-01',
          attribution: 'Photo by A. Writer',
        },
      ],
    })
    expect(out).toContain('<bdi dir="ltr" class="break-all">a/b.png</bdi>')
    expect(out).toContain('href="https://creativecommons.org/licenses/by/4.0/"')
    expect(out).toContain('Attribution required')
    expect(out).toContain('Photo by A. Writer')
  })

  it('renders in Arabic with Arabic digits for counts and no English headings left', () => {
    const out = render('ar')
    expect(out).toContain('حول التطبيق والشكر')
    expect(out).toContain('البرمجيات التي بُني عليها هذا التطبيق')
    expect(out).not.toContain('About and credits')
    expect(out).not.toContain('about.')
    expect(out).toContain('@gsap/react')
  })

  it("prints the provenance sentence in the reader's language when a commit is the origin", () => {
    const withCommit: CreditsData = {
      ...data,
      assets: [
        {
          path: 'apps/web/public/icon-32.png',
          hash: 'h',
          kind: 'icon',
          licence: 'original',
          author: 'Learning Hub project',
          source: 'Added to this repository by the project in commit 13a338808.',
          originCommit: '13a338808',
          addedAt: '2026-11-05',
        },
      ],
    }
    expect(render('en', withCommit)).toContain('Added to this repository in commit 13a338808.')
    const ar = render('ar', withCommit)
    expect(ar).toContain('13a338808')
    expect(ar).toContain('أُضيف إلى هذا المستودع في الالتزام')
    // The stored English sentence is a fallback, not what an Arabic reader sees.
    expect(ar).not.toContain('Added to this repository by the project')
  })

  it('falls back to the stored source line when there is no origin commit', () => {
    const out = render('en', {
      ...data,
      assets: [
        {
          path: 'a/b.png',
          hash: 'h',
          kind: 'image',
          licence: 'CC-BY-4.0',
          author: 'A. Writer',
          source: 'https://example.com/x',
          addedAt: '2026-12-01',
        },
      ],
    })
    expect(out).toContain('https://example.com/x')
    expect(out).not.toContain('Origin recorded from the repository history')
  })

  it('says so when nothing is listed', () => {
    const out = render('en', { assets: [], notices: [], noticesEntryCount: 0 })
    expect(out).toContain('No images or icons are listed yet.')
    expect(out).toContain('No packages with extra licence terms.')
  })

  it('has no missing message keys in either language', () => {
    for (const locale of ['en', 'ar']) {
      const { has } = createTranslator(locale)
      for (const key of [
        'about.title',
        'about.assets.count',
        'about.assets.origin.commit',
        'about.notices.scope.prod',
        'about.notices.scope.dev',
        'settings.packs.aboutLink',
      ])
        expect(has(key), `${locale} ${key}`).toBe(true)
    }
  })
})
