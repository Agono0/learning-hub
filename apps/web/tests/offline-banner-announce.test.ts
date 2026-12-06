/**
 * Spec 16.76 UIC-003 rule 7: when the banner appears it announces once, so a screen reader user who
 * is not looking at that part of the page still learns the connection dropped.
 *
 * The banner itself needs a DOM to mount, which this branch does not have, so the transition rule is
 * a pure function and the component's use of it is pinned by reading the file. Both are here.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { announcementForVisibility } from '@/ui/offline-banner-announce'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const MESSAGE = "You're offline. Saved data still works."
const at = (wasVisible: boolean, isVisible: boolean) => ({ wasVisible, isVisible })

describe('offline banner announcement', () => {
  it('speaks when the banner appears', () => {
    expect(announcementForVisibility(at(false, true), MESSAGE)).toBe(MESSAGE)
  })

  it('stays silent while it remains on screen', () => {
    expect(announcementForVisibility(at(true, true), MESSAGE)).toBeNull()
  })

  it('stays silent when a banner that is not visible stays not visible', () => {
    expect(announcementForVisibility(at(false, false), MESSAGE)).toBeNull()
    expect(announcementForVisibility(at(true, false), MESSAGE)).toBeNull()
  })

  it('speaks again after coming back online and dropping again', () => {
    expect(announcementForVisibility(at(true, false), MESSAGE)).toBeNull()
    expect(announcementForVisibility(at(false, true), MESSAGE)).toBe(MESSAGE)
  })

  it('refuses to announce empty text', () => {
    expect(announcementForVisibility(at(false, true), '   ')).toBeNull()
  })
})

describe('OfflineBanner wiring', () => {
  const source = readFileSync(join(WEB, 'src/ui/OfflineBanner.tsx'), 'utf8')

  it('announces through the shared announcer, not a local region', () => {
    expect(source).toContain("import { useAnnounce } from './LiveAnnouncer'")
    expect(source).toContain('announcementForVisibility(')
    expect(source).toContain('if (message) announce(message)')
  })

  it('remembers whether the banner was visible, so a re-render is not a second announcement', () => {
    expect(source).toContain('const previousVisible = useRef(false)')
    expect(source).toContain('previousVisible.current = visible')
  })
})

/**
 * The pill is the surface that survives the dedupe, so the policy moves onto it rather than being
 * left behind with the banner that goes. It imports the rule; a copy of it here would be the same
 * duplication one layer down.
 */
describe('ReachabilityBanner wiring', () => {
  const pill = readFileSync(join(WEB, 'src/components/ReachabilityBanner.tsx'), 'utf8')

  it('announces through the shared announcer with the same once-per-appearance rule', () => {
    expect(pill).toContain("from '@/ui/LiveAnnouncer'")
    expect(pill).toContain('announcementForVisibility(')
    expect(pill).toContain('if (announcement) announce(announcement)')
    expect(pill).toContain('const previousVisible = useRef(false)')
    expect(pill).toContain('previousVisible.current = visible')
  })

  it('imports the policy instead of carrying a second copy of it', () => {
    expect(pill).toContain("from '@/ui/offline-banner-announce'")
    expect(pill).not.toContain('function announcementForVisibility')
  })

  it('a rule that spoke on every render would fail the cases above', () => {
    // The control for the wiring: if the pill announced whenever it rendered, the second
    // observation below would return the message instead of null.
    expect(announcementForVisibility(at(false, true), MESSAGE)).toBe(MESSAGE)
    expect(announcementForVisibility(at(true, true), MESSAGE)).toBeNull()
  })
})
