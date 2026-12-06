import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { A11Y_RULES } from '../../src/lib/a11y-rules'

/**
 * The last three files the `click-needs-keyboard` rule used to baseline.
 *
 * Two were real gaps: the schedule tray/day pair and the canvas link target. Both now carry the
 * same role + tabIndex + key handler the rest of the sweep uses, so the rule passes without an
 * exemption. The third is a pointer shortcut over the template editor's outline tree, which
 * already works from the keyboard, so it is exempted with a stated reason. This test holds the
 * keyboard path itself, not just the rule's silence: delete a handler and it fails.
 */
const SCHEDULE = join(__dirname, '../../app/schedule/page.tsx')
const CANVAS = join(__dirname, '../../app/canvas/page.tsx')
const TEMPLATE_EDITOR = join(__dirname, '../../src/components/template-studio/TemplateEditor.tsx')

const source = (path: string) => readFileSync(path, 'utf8')
const rule = A11Y_RULES.find((r) => r.id === 'click-needs-keyboard')!
const window = (s: string, needle: string, size = 700) => {
  const at = s.indexOf(needle)
  expect(at, needle).toBeGreaterThan(-1)
  return s.slice(at, at + size)
}

describe('the last three click-needs-keyboard sites', () => {
  it('the rule finds nothing left in any of them', () => {
    for (const path of [SCHEDULE, CANVAS, TEMPLATE_EDITOR])
      expect(rule.check(source(path))).toEqual([])
  })

  it('schedule: the tray chip and the day row are both real controls', () => {
    const s = source(SCHEDULE)
    const chip = window(s, 'onDragStart={() => setDraggingTaskId(t.id)}')
    expect(chip).toContain('role="button"')
    expect(chip).toContain('tabIndex={0}')
    expect(chip).toContain("if (e.key !== 'Enter' && e.key !== ' ') return")
    expect(chip).toContain('e.preventDefault()')

    const day = window(s, 'onDrop={() => dropOn(d.day)}')
    expect(day).toContain('role="button"')
    expect(day).toContain('tabIndex={0}')
    expect(day).toContain('dropOn(d.day)')
    expect(day).toContain('e.preventDefault()')
    // Seven identically named controls would be useless to a screen reader.
    expect(day).toContain('aria-label={`${dayLabel(d.day)}')
  })

  it('canvas: a link target is a real control while a connection is being drawn', () => {
    const c = window(source(CANVAS), 'const linkTarget = linkFrom !== null', 1600)
    expect(c).toContain("role={linkTarget ? 'button' : undefined}")
    expect(c).toContain('tabIndex={linkTarget ? 0 : undefined}')
    expect(c).toContain('clickItem(item.id)')
    expect(c).toContain('e.preventDefault()')
  })

  it('template editor: the exemption names the tree, and the tree is the keyboard path', () => {
    const t = source(TEMPLATE_EDITOR)
    const reason = window(t, 'data-a11y-pointer-shortcut="', 200).match(
      /data-a11y-pointer-shortcut="([^"]+)"/,
    )?.[1]
    expect(reason).toBeTruthy()
    expect(reason!.length).toBeGreaterThan(30)
    expect(reason!.toLowerCase()).toContain('keyboard')
    expect(t).toContain('role="tree"')
    expect(t).toContain('role="treeitem"')
    expect(t).toContain('onKeyDown={onTreeKey}')
  })
})
