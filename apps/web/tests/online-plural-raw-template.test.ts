/**
 * A plural message read with no params is the raw template.
 *
 * `t.t(key)` returns the catalog string untouched when no params are passed, and the Arabic
 * messages for these keys are ICU plurals. Five call sites then ran `.replace('{n}', n)` on it,
 * which matches nothing in `{n, plural, ...}`, so an Arabic reader saw the template itself.
 * PresenceStrip is rendered in Arabic here; the other four files are a source check, because their
 * rows sit behind a fetch. Counts are formatted by the translator, not typed into the test.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createAppTranslator } from '../src/lib/app-translator'
import { PresenceStrip } from '../src/components/PresencePanel'
import { en as l9En } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as l7En } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
/** The lanes' own keys, so a key that leaves its catalog fails here instead of being typed twice. */
const K = Object.fromEntries([...Object.keys(l9En), ...Object.keys(l7En)].map((k) => [k, k])) as Record<string, string>

describe('the presence strip in Arabic', () => {
  const t = createTranslator('ar')
  const out = html(
    React.createElement(PresenceStrip, {
      view: { listed: [{ alias: 'ann', hidden: false }], rest: 4, count: 5 },
      t,
    }),
  )
  it('shows the formatted count and the rest, not a plural template', () => {
    expect(out).toContain(t.t(K['l9.presence.count']!, { n: 5 }))
    expect(out).toContain(t.t(K['l9.presence.rest']!, { n: 4 }))
  })
  it('contains no braces and no plural keyword', () => {
    expect(out).not.toMatch(/[{}]|plural/)
  })
})

describe('source check: no placeholder replaced by hand on a translated message', () => {
  const root = join(__dirname, '..', 'src', 'components')
  const files = [
    'PresencePanel.tsx',
    'GroupMessagesPanel.tsx',
    'CommunityItemsPanel.tsx',
    'GuildLeavePanel.tsx',
  ]
  it.each(files)('%s passes params to t.t instead of .replace', (name) => {
    expect(readFileSync(join(root, name), 'utf8')).not.toMatch(/\.t\([^)]*\)\s*\.replace\(\s*'\{/)
  })
})

describe('the English forms of the three counted messages', () => {
  const t = createTranslator('en')
  it.each(['l9.messages.thread', 'l9.community.cards'])('%s differs between one and many', (key) => {
    expect(t.t(key, { n: 1 }).replace(/1/, 'N')).not.toBe(t.t(key, { n: 2 }).replace(/2/, 'N'))
  })
})

describe('the no-script search page note in Arabic', () => {
  it('formats the page cap instead of showing the plural template', () => {
    const { t } = createAppTranslator('ar', 'latn')
    const note = t(K['l7.noscript.site.search.partial']!, { n: 200 })
    expect(note).not.toMatch(/[{}]|plural/)
    expect(note).not.toBe(t(K['l7.noscript.site.search.partial']!))
  })
})

/**
 * Hold the class. A translated message passed through \`.replace('{x}', ...)\` shows its template
 * whenever the Arabic message is a plural. The files below are fixed (0 allowed) or latent: the
 * Arabic message for their keys has no plural today, so they render, and they break the day one is
 * added. Latent counts are a ceiling: a new one fails, and a fix lowers it. Source check only; a
 * result held in a variable before the \`.replace\` is not seen.
 */
describe('source check: translator output replaced by hand', () => {
  const web = join(__dirname, '..')
  const SITE = /\bt(?:\.t)?\(\s*'[^']*'\s*\)\s*\.replace\(\s*'\{/g
  const allowed: Record<string, number> = {
    'src/components/PresencePanel.tsx': 0,
    'src/components/GroupMessagesPanel.tsx': 0,
    'src/components/CommunityItemsPanel.tsx': 0,
    'src/components/GuildLeavePanel.tsx': 0,
    'src/server/handlers/s/[publicId]/plain/search/route.ts': 0,
    // latent: no Arabic plural yet (l5-security-vault lane)
    'src/components/LogRedactionAudit.tsx': 1,
    'src/components/VaultMetadataNote.tsx': 2,
    'src/components/TelemetryPolicyNote.tsx': 1,
  }
  it.each(Object.entries(allowed))('%s has at most %i', (rel, max) => {
    const text = readFileSync(join(web, rel), 'utf8')
    expect((text.match(SITE) ?? []).length).toBeLessThanOrEqual(max)
  })
})
