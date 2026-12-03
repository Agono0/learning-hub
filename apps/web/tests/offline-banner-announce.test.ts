/**
 * Spec 16.76 UIC-003 rule 7: when the banner appears it announces once, so a screen reader user who
 * is not looking at that part of the page still learns the connection dropped.
 *
 * The banner itself needs a DOM to mount, which this branch does not have, so the transition rule is
 * a pure function and the component's use of it is pinned by reading the file. Both are here.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { announcementForVisibility } from '@/ui/offline-banner-announce'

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
  const source = readFileSync(join(process.cwd(), 'src/ui/OfflineBanner.tsx'), 'utf8')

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
