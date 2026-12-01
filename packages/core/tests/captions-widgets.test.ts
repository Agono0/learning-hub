import { describe, expect, it } from 'vitest'
import {
  MAX_GAP_MS,
  captionTrackFor,
  captionsOn,
  checkPublish,
  parseCaptions,
  transcriptFrom,
  validateCaptions,
} from '../src/media/captions'
import {
  REFRESH_INTERVAL_MS,
  STALE_AFTER_MS,
  lockScreenSafe,
  renderWidget,
  shouldRefresh,
  tapTarget,
  themeFor,
} from '../src/widgets/snapshot'

const vtt = `WEBVTT

00:00:00.000 --> 00:00:02.000
first line

00:00:02.500 --> 00:00:05.000
second line`

describe('captions (A11-003)', () => {
  it('parses webvtt and srt into cues with a one-based index', () => {
    const { cues, broken } = parseCaptions(vtt, 'vtt')
    expect(broken).toEqual([])
    expect(cues.map((c) => c.text)).toEqual(['first line', 'second line'])
    expect(cues[0]).toMatchObject({ index: 1, startMs: 0, endMs: 2000 })
    const srt = '1\n00:00:01,000 --> 00:00:02,000\nhi\n'
    expect(parseCaptions(srt, 'srt').cues[0]).toMatchObject({
      startMs: 1000,
      endMs: 2000,
      text: 'hi',
    })
  })

  it('reports a broken cue with its index', () => {
    const { broken } = parseCaptions('00:00:05.000 --> 00:00:04.000\nbackwards', 'vtt')
    expect(broken).toEqual([1])
  })

  it('fails a gap over five seconds with the cue number', () => {
    const cues = [
      { index: 1, startMs: 0, endMs: 1000, text: 'a' },
      { index: 2, startMs: 1000 + MAX_GAP_MS + 1, endMs: 10_000, text: 'b' },
    ]
    const result = validateCaptions(cues)
    expect(result.ok).toBe(false)
    expect(result.issues[0]).toMatchObject({ cue: 1, kind: 'gap' })
  })

  it('accepts a gap of exactly five seconds', () => {
    expect(
      validateCaptions([
        { index: 1, startMs: 0, endMs: 1000, text: 'a' },
        { index: 2, startMs: 1000 + MAX_GAP_MS, endMs: 9000, text: 'b' },
      ]).ok,
    ).toBe(true)
  })

  it('fails overlapping cues and an empty cue', () => {
    const overlap = validateCaptions([
      { index: 1, startMs: 0, endMs: 5000, text: 'a' },
      { index: 2, startMs: 4000, endMs: 6000, text: 'b' },
    ])
    expect(overlap.issues[0]).toMatchObject({ cue: 1, kind: 'overlap' })
    const empty = validateCaptions([{ index: 1, startMs: 0, endMs: 1000, text: '  ' }])
    expect(empty.issues[0]).toMatchObject({ cue: 1, kind: 'empty' })
  })

  it('builds the transcript from the caption file in time order', () => {
    const { cues } = parseCaptions(vtt, 'vtt')
    expect(transcriptFrom([...cues].reverse())).toBe('first line\nsecond line')
  })

  it('refuses publishing and names each uncaptioned item', () => {
    expect(
      checkPublish([
        { id: 'm1', title: 'Intro', kind: 'video', captionLangs: [] },
        { id: 'm2', title: 'Recap', kind: 'audio', captionLangs: ['ar'] },
        { id: 'm3', title: 'Demo', kind: 'video', captionLangs: [] },
      ]),
    ).toEqual({ ok: false, refused: 'uncaptioned', titles: ['Intro', 'Demo'] })
    expect(
      checkPublish([{ id: 'm1', title: 'Intro', kind: 'video', captionLangs: ['en'] }]),
    ).toEqual({ ok: true })
  })

  it('picks the track by content language and remembers the toggle per item and user', () => {
    const item = { id: 'm1', title: 'x', kind: 'video' as const, captionLangs: ['en', 'ar-EG'] }
    expect(captionTrackFor(item, 'ar-EG')).toBe('ar-EG')
    expect(captionTrackFor(item, 'ar')).toBe('ar-EG')
    expect(captionTrackFor(item, 'fr')).toBeNull()
    expect(captionsOn({}, 'u1', 'm1')).toBe(true)
    expect(captionsOn({ 'captions:u1:m1': false }, 'u1', 'm1')).toBe(false)
    expect(captionsOn({ 'captions:u1:m1': false }, 'u2', 'm1')).toBe(true)
  })
})

describe('widget snapshots (MOB-007)', () => {
  const snapshot = {
    dueCount: 12,
    nextDueAt: 1000,
    updatedAt: 0,
    theme: 'dark' as const,
    deckName: 'Biology',
  }

  it('shows the due count and next review on the home widget', () => {
    expect(renderWidget(snapshot, 'home', 10)).toEqual({
      kind: 'count',
      dueCount: 12,
      nextDueAt: 1000,
      theme: 'dark',
    })
  })

  it('shows the count only on the lock screen and never a deck name', () => {
    expect(renderWidget(snapshot, 'lock', 10)).toEqual({
      kind: 'count',
      dueCount: 12,
      nextDueAt: null,
      theme: 'dark',
    })
    expect(JSON.stringify(renderWidget(snapshot, 'lock', 10))).not.toContain('Biology')
    expect(JSON.stringify(lockScreenSafe(snapshot))).not.toContain('Biology')
  })

  it('shows the last-updated line once the snapshot is over 24 hours old', () => {
    expect(renderWidget(snapshot, 'home', STALE_AFTER_MS + 1)).toEqual({
      kind: 'last-updated',
      updatedAt: 0,
      theme: 'dark',
    })
    expect(renderWidget(snapshot, 'home', STALE_AFTER_MS)).toMatchObject({ kind: 'count' })
    expect(renderWidget(null, 'home', 0)).toBeNull()
  })

  it('refreshes on background and otherwise every fifteen minutes', () => {
    expect(shouldRefresh({ lastRefreshAt: 0, nowMs: 1, backgrounded: true })).toBe(true)
    expect(shouldRefresh({ lastRefreshAt: null, nowMs: 1, backgrounded: false })).toBe(true)
    expect(
      shouldRefresh({ lastRefreshAt: 0, nowMs: REFRESH_INTERVAL_MS - 1, backgrounded: false }),
    ).toBe(false)
    expect(
      shouldRefresh({ lastRefreshAt: 0, nowMs: REFRESH_INTERVAL_MS, backgrounded: false }),
    ).toBe(true)
  })

  it('opens the review screen on tap and follows the system theme', () => {
    expect(tapTarget()).toBe('review')
    expect(themeFor('dark')).toBe('dark')
    expect(themeFor('light')).toBe('light')
  })
})
