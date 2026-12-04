/**
 * ReadingSourceTools speaks the interface language, live.
 *
 * Two things pinned here: the consequence sentence under each data category is the catalog's
 * sentence (never the raw tail of its key), and a language switch while the panel is mounted reaches
 * it, because the reading translator follows the stored `language.locale` setting.
 */
import React from 'react'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DATA_CATEGORIES } from '@learning-hub/core/reading/data-map'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { writeStoredSetting } from '@/lib/settings-store'
import { ReadingSourceTools } from '@/components/reading/ReadingSourceTools'

const source = {
  id: 1,
  title: 'Doc',
  kind: 'text',
  content: 'hello world',
  position: 0,
  status: 'unread',
}

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('ReadingSourceTools locale', () => {
  it('has an English and an Arabic sentence for every data category', () => {
    for (const category of DATA_CATEGORIES) {
      const key = `l6.data.consequence.${category}`
      expect(en[key as keyof typeof en], key).toBeTruthy()
      expect(ar[key as keyof typeof ar], key).toBeTruthy()
    }
  })

  it('shows the sentence, not a key tail, and follows a live locale switch', async () => {
    const { container } = render(
      <ReadingSourceTools
        source={source}
        highlights={[]}
        onChanged={() => {}}
        onDeleted={() => {}}
      />,
    )
    const sentence = en['l6.data.consequence.positions']
    await waitFor(() => expect(container.textContent).toContain(sentence))
    expect(container.textContent).not.toMatch(/·\s*positions\b/)
    expect(container.textContent).toContain(en['l6.cleanup.clean'])

    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })
    await waitFor(() =>
      expect(container.textContent).toContain(ar['l6.data.consequence.positions']),
    )
    expect(container.textContent).not.toContain(sentence)
    expect(container.textContent).toContain(ar['l6.cleanup.clean'])
  })
})
