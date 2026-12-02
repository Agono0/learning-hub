/**
 * Spec 16.76 UIC-003 rule 3: the provider announces through the core queue rather than only
 * importing it. The queue's own rules are covered in live-announcer-queue.test.ts; this pins that
 * the provider uses them.
 *
 * The mount-level proof needs a DOM. This repo has none on main yet: #1181 adds happy-dom for the
 * one component that mounts, and this head deliberately does not add that dependency a second time.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(join(process.cwd(), 'src/ui/LiveAnnouncer.tsx'), 'utf8')

describe('LiveAnnouncerProvider wiring', () => {
  it('queues through the shared queue instead of announcing directly', () => {
    expect(source).toContain("from './live-announcer-queue'")
    expect(source).toContain('queueAnnouncement(queueRef.current, message, priority, Date.now())')
    expect(source).toContain('takeNextAnnouncement(queueRef.current)')
    expect(source).toContain('if (!result.accepted) return')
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
