/**
 * A discussion search that failed is not a search that found nothing (#2854).
 *
 * `run` caught the rejection and set the hits to `[]`, and the box drew "Nothing found. Ask it as a
 * question." - a claim about this course's questions that a read which never answered cannot make.
 * The box keeps the failure now, says the search could not run, and offers the one action that can
 * change the answer.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CATALOGS, createTranslator, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { en as discussionEn } from '@learning-hub/core/i18n/catalogs/lanes/lms-discussion'

import { SearchBox } from '../../app/courses/lesson/LessonDiscussion'

const LANES = Object.values(LANE_FILES)
const EN: Record<string, string> = Object.assign({}, ...LANES.map((l) => l.en))

const t = createTranslator('en') as unknown as React.ComponentProps<typeof SearchBox>['t']

let fail = false

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

beforeEach(() => {
  fail = false
  registerCatalog('en', { ...CATALOGS.en, ...EN })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => (fail ? json({ error: 'boom' }, 500) : json({ hits: [], mode: 'fts5' }))),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const search = async () => {
  const field = document.querySelector('input') as HTMLInputElement
  fireEvent.change(field, { target: { value: 'photosynthesis' } })
  fireEvent.click(screen.getByRole('button', { name: discussionEn['lmsd.search.button']! }))
}

describe('the discussion search box', () => {
  it('says the search could not run instead of saying nothing was found', async () => {
    fail = true
    render(<SearchBox t={t} courseId={7} />)
    await search()
    expect(await screen.findByText(discussionEn['lmsd.search.failed']!)).toBeTruthy()
    expect(screen.queryByText(discussionEn['lmsd.search.empty']!)).toBeNull()
    expect(screen.getByRole('button', { name: discussionEn['lmsd.search.retry']! })).toBeTruthy()
  })

  it('keeps "nothing found" for a search that answered with no hits', async () => {
    render(<SearchBox t={t} courseId={7} />)
    await search()
    expect(await screen.findByText(discussionEn['lmsd.search.empty']!)).toBeTruthy()
  })

  it('runs the search again when the retry is pressed', async () => {
    fail = true
    render(<SearchBox t={t} courseId={7} />)
    await search()
    await screen.findByText(discussionEn['lmsd.search.failed']!)
    fail = false
    fireEvent.click(screen.getByRole('button', { name: discussionEn['lmsd.search.retry']! }))
    expect(await screen.findByText(discussionEn['lmsd.search.empty']!)).toBeTruthy()
  })
})
