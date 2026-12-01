/**
 * Digest settings and the shared runner (spec 09 COL-039): settings round-trip with defaults, the
 * quiet window moves delivery instead of dropping it, and the runner is what both the route and the
 * scheduler call.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'digest-sched-')), 'sched.db')

let store: typeof import('@learning-hub/db')

beforeAll(async () => {
  store = await import('@learning-hub/db')
})

describe('digest settings', () => {
  it('starts with no digest and a morning hour', () => {
    const settings = store.getDigestSettings('local')
    expect(settings).toMatchObject({ frequency: null, localHour: 8, emailEnabled: false })
    expect(settings.quietStart).toBeNull()
  })

  it('saves a subset and leaves the rest alone', () => {
    store.saveDigestSettings({ userId: 'local', frequency: 'daily' })
    expect(store.getDigestSettings('local').frequency).toBe('daily')
    store.saveDigestSettings({ userId: 'local', localHour: 7, emailEnabled: true })
    expect(store.getDigestSettings('local')).toMatchObject({
      frequency: 'daily',
      localHour: 7,
      emailEnabled: true,
    })
    store.saveDigestSettings({ userId: 'local', quietStart: 1320, quietEnd: 420 })
    expect(store.getDigestSettings('local')).toMatchObject({ quietStart: 1320, quietEnd: 420 })
  })

  it('lists only the people with a digest on', () => {
    store.saveDigestSettings({ userId: 'quiet-person', emailEnabled: true })
    const subscribers = store.listDigestSubscribers().map((settings) => settings.userId)
    expect(subscribers).toContain('local')
    expect(subscribers).not.toContain('quiet-person')
  })
})

describe('quiet hours', () => {
  const settings = (quietStart: number | null, quietEnd: number | null) => ({
    userId: 'local',
    frequency: 'daily' as const,
    localHour: 8,
    emailEnabled: false,
    quietStart,
    quietEnd,
  })

  const at = (hour: number, minute = 0) => {
    const date = new Date(2026, 4, 12, hour, minute, 0, 0)
    return date.getTime()
  }

  it('moves delivery to the end of a window that crosses midnight', () => {
    const window = settings(22 * 60, 7 * 60)
    expect(store.quietUntil(at(23), window)).toBe(at(7, 0) + 24 * 60 * 60 * 1000)
    expect(store.quietUntil(at(6, 30), window)).toBe(at(7))
    expect(store.quietUntil(at(12), window)).toBeNull()
  })

  it('moves delivery to the end of a window inside one day', () => {
    const window = settings(9 * 60, 11 * 60)
    expect(store.quietUntil(at(10), window)).toBe(at(11))
    expect(store.quietUntil(at(8, 59), window)).toBeNull()
    expect(store.quietUntil(at(11), window)).toBeNull()
  })

  it('is not quiet at all without a window', () => {
    expect(store.quietUntil(at(3), settings(null, null))).toBeNull()
  })
})

describe('runDigestFor', () => {
  it('reports the digest as off for a person who never set one', () => {
    const workspace = store.createPageWorkspace('Runner off')
    const result = store.runDigestFor({ userId: 'runner-off', workspaceId: workspace.id })
    expect(result.sent).toBe(false)
    if (!result.sent) expect(result.reason).toBe('digest.off')
  })

  it('reports an empty period and records nothing', () => {
    const workspace = store.createPageWorkspace('Runner empty')
    store.saveDigestSettings({ userId: 'runner-empty', frequency: 'daily' })
    const result = store.runDigestFor({ userId: 'runner-empty', workspaceId: workspace.id })
    expect(result.sent).toBe(false)
    if (!result.sent) expect(result.reason).toBe('digest.empty')
    expect(store.latestDigestRun('runner-empty')).toBeNull()
  })

  it('carries a mention once, records the run and sets the next time', () => {
    const workspace = store.createPageWorkspace('Runner send')
    const page = store.createStoredPage({
      workspaceId: workspace.id,
      title: 'Rollout',
      markdown: 'Body.',
    })
    const now = Date.now()
    store.createCommentThread(
      { id: 'thread-runner', workspaceId: workspace.id, pageId: page.id, createdBy: 'local' },
      { now: now - 2_000 },
    )
    store.addThreadComment(
      {
        id: 'comment-runner',
        threadId: 'thread-runner',
        body: 'Can you confirm the rollout window?',
        authorId: 'nour',
        mentionedUserIds: ['runner-send'],
      },
      { now: now - 1_000 },
    )
    store.saveDigestSettings({ userId: 'runner-send', frequency: 'daily' })

    const first = store.runDigestFor({
      userId: 'runner-send',
      workspaceId: workspace.id,
      now,
      since: now - 10_000,
    })
    expect(first.sent).toBe(true)
    if (first.sent) {
      expect(first.digest.sections[0].section).toBe('mentions')
      expect(first.run.eventCount).toBeGreaterThan(0)
      expect(first.nextAt).toBeGreaterThan(now)
    }
    expect(store.latestDigestRun('runner-send')).not.toBeNull()

    const second = store.runDigestFor({
      userId: 'runner-send',
      workspaceId: workspace.id,
      now,
      since: now - 10_000,
    })
    expect(second.sent).toBe(false)
  })
})
