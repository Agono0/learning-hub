/**
 * Server render of Settings > About and credits, from the real shipped
 * credits.json, in English and Arabic.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'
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
    // The row count printed is far below the file count.
    expect((out.match(/<li class="min-w-0 space-y-1 text-sm"/g) ?? []).length).toBeLessThan(
      data.assets.length / 3,
    )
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
        'about.notices.scope.prod',
        'about.notices.scope.dev',
        'settings.packs.aboutLink',
      ])
        expect(has(key), `${locale} ${key}`).toBe(true)
    }
  })
})
