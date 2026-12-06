/**
 * Customize opens on the shipped dashboard too (report 2026-12-05: "dashboard customization does
 * not work at all").
 *
 * The page rendered the editor behind `customizing && layout.doc`, and `doc` is null until a layout
 * has been saved. On the dashboard every learner starts with, the button therefore flipped a state
 * flag that nothing read: the first tap did nothing, and the flag stayed on, so the next tap (after
 * a template had been applied) turned the editor back off. The editor now opens on
 * `layout.editable`, which is the saved document or the shipped order promoted to placements.
 *
 * The assertion is on the page source because the bug is in which prop the page reads, and a
 * rendered-page test would need the whole dashboard payload to reach the same branch.
 */
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

const page = fs.readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8')

describe('the Customize button', () => {
  it('renders the editor whenever customize mode is on, not only when a layout exists', () => {
    // The state is `editing` since the four-systems refactor (`b17bb28066`); the property is the
    // same one, so the assertion follows the name rather than the old string.
    expect(page).toContain('{editing ? (')
    expect(page).not.toContain('editing && layout.doc')
    // The saved-document gate now belongs to the reading branch, which is what keeps the editor
    // out of it.
    expect(page).toContain('layout.persisted && layout.doc')
  })

  it('starts the editor from the document the learner is looking at', () => {
    expect(page).toContain('initial={layout.editable}')
  })

  it('gives the editor the same widget bodies reading mode renders', () => {
    expect(page).toContain('renderPreview={renderWidget}')
    expect(page).toContain('render={renderWidget}')
  })
})
