import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MentionsSection } from '@/components/pages/LinksPanel'

/**
 * The mentions section is a panel, not a list of boxes (spec 05 KNW-311, the peer lead's
 * review of #1325). These render the section with the same props the panel passes and read
 * the classes, so a restyle that quietly drops the card surface, puts a second primary on
 * the screen or makes the rare "ignore this title" control as loud as "link it" fails here
 * rather than in a screenshot nobody looks at.
 */

const messages: Record<string, string> = {
  'links.mentions.heading': 'Unlinked mentions',
  'links.mentions.linkAll': 'Link all {count}',
  'links.mentions.linkAllLabel': 'Link all {count} mentions to {title}',
  'links.mentions.linkIt': 'Link it',
  'links.mentions.linkItLabel': 'Link {match} in {page}',
  'links.mentions.ignore': 'Ignore',
  'links.mentions.ignoreLabel': 'Ignore {match} in {page}',
  'links.mentions.ignoreTitle': 'Ignore this title here',
  'links.mentions.ignoreTitleLabel': 'Ignore every mention of {title} on this page',
  'links.mentions.resultWithIgnored': '{linked} linked, {skipped} skipped, {ignored} ignored',
  'links.mentions.empty': 'No other page names this one without linking.',
}
const t = (key: string, values?: Record<string, string | number>) =>
  (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(values?.[k] ?? ''))

// Class attributes are matched by token, not by the whole string: `Button` composes the variant
// class with a size class (`btn btn-md`), so `class="btn"` pinned a markup shape rather than the
// design. Tokens are exact, so `btn-secondary` never counts as a primary.
const withToken = (html: string, token: string) =>
  [...html.matchAll(/class="([^"]*)"/g)].filter((m) => m[1].split(/\s+/).includes(token)).length

const mention = (n: number) => ({
  pageId: `p${n}`,
  blockId: `b${n}`,
  pageTitle: n === 1 ? 'Reading journal' : n === 2 ? 'Course notes' : 'Weekly review',
  snippet: 'Studied memory today.',
  match: 'memory',
  index: n,
})

/**
 * The buttons in the rendered section, as class-token lists. `Button` renders the variant class and a
 * size class together (`btn-secondary btn-md`), so a class has to be matched as a token: an exact
 * `class="btn"` stopped matching the moment the section moved onto the shared button.
 */
function buttons(html: string): string[][] {
  return [...html.matchAll(/<button[^>]*class="([^"]*)"/g)].map((m) => m[1].split(/\s+/))
}

function render(over: Partial<React.ComponentProps<typeof MentionsSection>> = {}) {
  return renderToStaticMarkup(
    React.createElement(MentionsSection, {
      mentions: [mention(1), mention(2), mention(3)],
      mentionResult: null,
      linkingAll: false,
      t,
      onOpen: () => {},
      linkIt: () => {},
      linkAll: () => {},
      ignore: () => {},
      ...over,
    }),
  )
}

describe('mentions section design', () => {
  it('sits on the panel card surface with one inset row per mention', () => {
    const html = render()
    expect(html).toContain('class="panel space-y-3"')
    expect(html.match(/panel-inset/g) ?? []).toHaveLength(3)
    expect(html).toContain('aria-labelledby="unlinked-mentions"')
    expect(html).toContain('id="unlinked-mentions"')
  })

  it('puts exactly one primary action on the section: Link all', () => {
    const html = render()
    expect(withToken(html, 'btn')).toBe(1)
    expect(html).toContain('Link all 3')
  })

  it('keeps link it as the row action and both ignore actions quiet', () => {
    const html = render()
    expect(withToken(html, 'btn-secondary')).toBe(3)
    expect(withToken(html, 'btn-ghost')).toBe(6)
    // The rare, wide-scope ignore is the smallest thing in the row and sits away from the
    // two row actions, so it never outshouts "Link it".
    expect(html.match(/<span class="text-xs font-normal text-tertiary">/g) ?? []).toHaveLength(3)
  })

  it('offers no link all for a single mention', () => {
    const html = render({ mentions: [mention(1)] })
    expect(html).not.toContain('Link all')
    expect(html).toContain('Link it')
  })

  it('shows the result in the success callout once the rows are linked away', () => {
    const html = render({ mentions: [], mentionResult: '3 linked, 0 skipped, 0 ignored' })
    expect(html).toContain('3 linked, 0 skipped, 0 ignored')
    expect(html).not.toContain('Link it')
    expect(html).not.toContain('No other page names this one without linking.')
  })

  it('says the list is empty when there is nothing to link and nothing just happened', () => {
    expect(render({ mentions: [], mentionResult: null })).toContain(
      'No other page names this one without linking.',
    )
  })
})
