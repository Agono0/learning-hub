/**
 * Authored English inside a sentence the interface wrote (spec LMS-186, LAN-003).
 *
 * The lesson surface put a lesson's goal and its reflection prompts into Arabic paragraphs as bare
 * text. A paragraph takes the direction of the chrome around it, so the English full stop moved to
 * the start of the line and the question mark moved off its question.
 *
 * happy-dom lays nothing out, so what is proven here is the structure that decides the layout: the
 * authored run is its own isolate with its own direction, and the punctuation the author wrote sits
 * inside that isolate rather than in the Arabic paragraph. Where the marks land on the line is
 * photographed in a real browser, not here.
 */
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ContentInline } from '@/components/ContentText'

const GOAL = 'Mix problem types instead of blocking them.'
const PROMPT = 'What do you practise in blocks today?'

/** The text the element itself holds, outside any child element. */
function ownText(el: Element): string {
  return Array.from(el.childNodes)
    .filter((n) => n.nodeType === 3)
    .map((n) => n.textContent ?? '')
    .join('')
}

const run = (container: HTMLElement): HTMLElement =>
  container.querySelector('[data-testid="content-inline"]') as HTMLElement

afterEach(cleanup)

describe('an authored run inside a sentence the interface wrote', () => {
  it("keeps the goal's full stop inside the isolated English run, not in the Arabic line", () => {
    const { container } = render(
      <p dir="rtl">
        <span>الهدف:</span> <ContentInline text={GOAL} courseLanguage="en" />
      </p>,
    )
    const line = container.querySelector('p') as HTMLElement
    const isolated = run(container)

    // `bdi` is the isolation: the run is a separate bidi paragraph, not part of the Arabic one.
    expect(isolated.tagName.toLowerCase()).toBe('bdi')
    expect(isolated.getAttribute('dir')).toBe('ltr')
    expect(isolated.getAttribute('lang')).toBe('en')
    // The full stop is inside the run, so it cannot resolve to the Arabic paragraph's direction.
    expect(isolated.textContent).toBe(GOAL)
    expect(isolated.textContent?.endsWith('.')).toBe(true)
    // Nothing of the sentence is left loose in the Arabic line.
    expect(ownText(line)).not.toContain('Mix')
    expect(ownText(line).trim()).toBe('')
    expect(line.textContent).toBe(`الهدف: ${GOAL}`)
  })

  it('keeps the reflection question mark inside its run, on its question', () => {
    const { container } = render(
      <div dir="rtl">
        <span>
          <ContentInline text={PROMPT} courseLanguage="en" />
        </span>
      </div>,
    )
    const isolated = run(container)
    expect(isolated.getAttribute('dir')).toBe('ltr')
    expect(isolated.textContent).toBe(PROMPT)
    expect(isolated.textContent?.endsWith('?')).toBe(true)
    // The question mark is not a sibling the Arabic paragraph could reorder.
    expect(ownText(isolated.parentElement as Element)).toBe('')
  })

  it("keeps an Arabic lesson's goal right to left inside the Arabic line", () => {
    const { container } = render(
      <p dir="rtl">
        <span>الهدف:</span> <ContentInline text="خلط أنواع المسائل بدل حجبها." />
      </p>,
    )
    expect(run(container).getAttribute('dir')).toBe('rtl')
    expect(run(container).textContent).toBe('خلط أنواع المسائل بدل حجبها.')
  })

  it('falls back to the course language for a run with no letters', () => {
    const ar = render(<ContentInline text="123 456" courseLanguage="ar" />)
    expect(run(ar.container).getAttribute('dir')).toBe('rtl')
    cleanup()
    const en = render(<ContentInline text="123 456" courseLanguage="en" />)
    expect(run(en.container).getAttribute('dir')).toBe('ltr')
  })
})
