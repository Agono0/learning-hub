/**
 * Spec 16.76 UIC-003 rule 3: the provider announces through the core queue rather than only
 * importing it. The queue's own rules are covered in live-announcer-queue.test.ts; this pins that
 * the provider uses them.
 *
 * The mount-level proof needs a DOM. This repo has none on main yet: #1181 adds happy-dom for the
 * one component that mounts, and this head deliberately does not add that dependency a second time.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const source = readFileSync(join(WEB, 'src/ui/LiveAnnouncer.tsx'), 'utf8')

/**
 * The argument names are read out of the provider rather than pinned to literals: the provider
 * clamps the prop to `text` before queueing, and a rename must not be able to pass as a wiring
 * change (or a wiring change as a rename). What is pinned is the shape: the provider's own queue
 * ref, its priority and a timestamp.
 */
const queueCall = source.match(
  /queueAnnouncement\(\s*queueRef\.current,\s*([A-Za-z_$][\w$]*)\s*,\s*priority\s*,\s*Date\.now\(\)\s*\)/,
)

/**
 * The argument names are read out of the provider rather than pinned to literals: the provider
 * clamps the prop to `text` before queueing, and a rename must not be able to pass as a wiring
 * change (or a wiring change as a rename). What is pinned is the shape: the provider's own queue
 * ref, its priority and a timestamp.
 */
const queueCall = source.match(
  /queueAnnouncement\(\s*queueRef\.current,\s*([A-Za-z_$][\w$]*)\s*,\s*priority\s*,\s*Date\.now\(\)\s*\)/,
)

describe('LiveAnnouncerProvider wiring', () => {
  it('queues through the shared queue instead of announcing directly', () => {
    expect(source).toContain("from './live-announcer-queue'")
    expect(
      queueCall,
      'the provider queues its announcement on its own queue ref with its priority',
    ).not.toBeNull()
    expect(source).toContain('takeNextAnnouncement(queueRef.current)')
  })

  it('queues the announcement it was asked to make, and only speaks an accepted one', () => {
    // The value that reaches the queue is the clamped announcement, so the clamp and the queue
    // call cannot drift apart; a message that never gets queued never gets spoken.
    expect(queueCall?.[1]).toBeTruthy()
    expect(source).toContain(`const ${queueCall?.[1]} = clampAnnouncement(message)`)
    expect(source).toContain('queueRef.current = result.state')
    expect(source).toMatch(/if \(!result\.accepted\) return\s*\n\s*speak\(\)/)
    // The announce that queues is the one the context hands to every caller.
    expect(source).toContain('<LiveAnnouncerContext.Provider value={{ announce }}>')
  })

  it('has no direct announce path left beside the queue', () => {
    expect(source).not.toContain('setAssertiveMessage(text)')
    expect(source).not.toContain('setPoliteMessage(text)')
    expect(source).toContain('set(item.message)')
  })

  it('clears its timers when the provider unmounts', () => {
    expect(source).toContain('for (const timer of timersRef.current) clearTimeout(timer)')
  })
})
