/**
 * The join page says its own failures in the reader's language, and a language change does not send
 * the page back to "loading".
 *
 * `load` used to translate two catalog keys inside the callback and list neither the translator nor
 * `t.t` as a dependency, so the sentence stayed in the language the load ran in. Listing the
 * translator is the wrong repair here: it changes identity whenever a catalog lands, and `load` is
 * what the mount effect calls - the page would go from "you are following this channel" back to
 * "opening the shared channel" and offer Join again. The message is stored as its key and resolved
 * at render instead, and both halves of that decision are pinned below.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const share = vi.hoisted(() => ({ call: vi.fn() }))
const links = vi.hoisted(() => ({ origin: null as string | null }))

vi.mock('@/components/share/api', () => ({
  shareAction: (...args: unknown[]) => share.call(...args),
}))
vi.mock('@/lib/share-links', () => ({ appOrigin: () => links.origin }))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

import { JoinFlow } from '@/components/share/JoinFlow'
import { writeStoredSetting } from '@/lib/settings-store'

const SENTENCE = {
  en: 'This window has no web address to fetch the channel from.',
  ar: 'ليس لهذه النافذة عنوان ويب لجلب القناة منه.',
}

const manifest = {
  channelId: 'c1',
  type: 'deck' as const,
  title: 'Algebra, week 3',
  authorHandle: 'nour',
  visibility: 'link' as const,
  currentVersion: 1,
  versions: [
    {
      version: 1,
      publishedAt: '2026-12-01T00:00:00.000Z',
      changelog: '',
      checksum: 'abc',
      items: [],
    },
  ],
}

const calls = () => share.call.mock.calls.length

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  links.origin = null
  share.call.mockReset()
  share.call.mockImplementation((body: { action: string }) => {
    if (body.action === 'fetch-manifest') return Promise.resolve({ manifest })
    if (body.action === 'check-access') return Promise.resolve({ allowed: true })
    return Promise.resolve({})
  })
})
afterEach(cleanup)

describe('the join page', () => {
  it("says a missing web address in the reader's language", async () => {
    render(<JoinFlow channelId="c1" hostBaseUrl={null} inviteToken={null} />)

    expect(await screen.findByText(SENTENCE.en)).toBeTruthy()

    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })

    expect(await screen.findByText(SENTENCE.ar)).toBeTruthy()
    expect(screen.queryByText(SENTENCE.en)).toBeNull()
    expect(calls()).toBe(0)
  })

  it('stays joined when the language changes, and fetches the manifest once', async () => {
    links.origin = 'https://app.example'
    render(<JoinFlow channelId="c1" hostBaseUrl={null} inviteToken={null} />)

    fireEvent.click(await screen.findByText('Join this channel'))
    expect(await screen.findByText('You are following this channel.')).toBeTruthy()
    expect(calls()).toBe(3)

    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })

    await waitFor(() => expect(screen.queryByText('Opening the shared channel…')).toBeNull())
    expect(screen.getByText('You are following this channel.')).toBeTruthy()
    expect(calls()).toBe(3)
  })
})
