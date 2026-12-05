/**
 * /exam-sim/profiles: the resume banner sits under the page title, in the page's own frame (#2575).
 *
 * The route used to render the banner above the studio in its own `container max-w-3xl pt-6` div,
 * so a running sitting put a resume prompt above the page title, in a different container from the
 * studio's `mx-auto w-full max-w-3xl p-4`. The banner now renders inside the studio's container,
 * right after its PageHeader, which is how ExamHistoryStudio already places it. The banner itself
 * is unchanged. Read from source: the order and the frame are properties of the markup.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const page = read('../app/exam-sim/profiles/page.tsx')
const studio = read('../src/components/exam-profiles/ExamProfilesStudio.tsx')

describe('/exam-sim/profiles banner placement', () => {
  it('the route no longer wraps the banner in a frame of its own', () => {
    expect(page).not.toContain('ExamResumeBanner')
    expect(page).not.toContain('container')
  })

  it('the studio renders the banner inside its container, after the page header', () => {
    const frame = studio.indexOf('data-testid="exam-profiles-studio"')
    const header = studio.indexOf('<PageHeader', frame)
    const banner = studio.indexOf('<ExamResumeBanner />', frame)
    expect(frame).toBeGreaterThan(-1)
    expect(header).toBeGreaterThan(frame)
    expect(banner).toBeGreaterThan(header)
    // Once, and before the studio's own panels (the profile list and the editor).
    expect(studio.split('<ExamResumeBanner />').length - 1).toBe(1)
    expect(banner).toBeLessThan(studio.indexOf('profilesQ.isError ?', frame))
  })
})
