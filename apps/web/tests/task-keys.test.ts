/**
 * Task list key handling through the shortcut map (spec 16/115 SCQ-002).
 */
import { describe, expect, it } from 'vitest'
import { isTypingTarget, taskKeyAction, type TaskKeyEvent } from '../src/lib/task-keys'

const ev = (key: string, o: Partial<TaskKeyEvent> = {}): TaskKeyEvent => ({
  key,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...o,
})

describe('taskKeyAction', () => {
  it('maps the shipped defaults', () => {
    expect(taskKeyAction(ev('j'), {})).toBe('cursor-down')
    expect(taskKeyAction(ev('J'), {})).toBe('cursor-down')
    expect(taskKeyAction(ev('k'), {})).toBe('cursor-up')
    expect(taskKeyAction(ev('x'), {})).toBe('select')
    expect(taskKeyAction(ev('Enter'), {})).toBe('open')
    expect(taskKeyAction(ev('Enter', { shiftKey: true }), {})).toBe('complete')
    expect(taskKeyAction(ev('?', { shiftKey: true }), {})).toBe('cheat-sheet')
    expect(taskKeyAction(ev('Escape'), {})).toBe('cancel')
  })

  it('honors an override and the old key stops working', () => {
    const o = { 'task.cursor-down': 'n' }
    expect(taskKeyAction(ev('n'), o)).toBe('cursor-down')
    expect(taskKeyAction(ev('j'), o)).toBeNull()
  })

  it('an unassigned binding does nothing', () => {
    expect(taskKeyAction(ev('x'), { 'task.select': '' })).toBeNull()
  })

  it('works on the Arabic layout through the physical key', () => {
    expect(taskKeyAction(ev('\u062c', { code: 'KeyJ' }), {})).toBe('cursor-down')
    expect(taskKeyAction(ev('\u062c'), {})).toBeNull()
  })

  it('never fires while typing, composing or with the command key', () => {
    expect(taskKeyAction(ev('j', { target: { tagName: 'INPUT' } }), {})).toBeNull()
    expect(
      taskKeyAction(ev('j', { target: { tagName: 'div', isContentEditable: true } }), {}),
    ).toBeNull()
    expect(taskKeyAction(ev('j', { isComposing: true }), {})).toBeNull()
    expect(taskKeyAction(ev('j', { metaKey: true }), {})).toBeNull()
  })

  it('holding a key repeats the cursor only', () => {
    expect(taskKeyAction(ev('j', { repeat: true }), {})).toBe('cursor-down')
    expect(taskKeyAction(ev('x', { repeat: true }), {})).toBeNull()
    expect(taskKeyAction(ev('Enter', { repeat: true }), {})).toBeNull()
  })

  it('a modified press is not a default shortcut', () => {
    expect(taskKeyAction(ev('j', { ctrlKey: true }), {})).toBeNull()
  })
})

describe('isTypingTarget', () => {
  it('flags inputs, textareas, selects and editable areas', () => {
    for (const tagName of ['input', 'TEXTAREA', 'Select']) {
      expect(isTypingTarget({ tagName })).toBe(true)
    }
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTypingTarget({ tagName: 'DIV' })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe('the shortcuts switch', () => {
  it('fires nothing when the map is off', () => {
    for (const key of ['j', 'k', 'x', 'enter', '?', 'escape']) {
      expect(taskKeyAction(ev(key), {}, false)).toBeNull()
    }
    expect(taskKeyAction(ev('enter', { shiftKey: true }), {}, false)).toBeNull()
  })

  it('keeps doing what it did when the map is on', () => {
    expect(taskKeyAction(ev('j'), {}, true)).toBe('cursor-down')
    expect(taskKeyAction(ev('?'), {}, true)).toBe('cheat-sheet')
    expect(taskKeyAction(ev('x'), {}, true)).toBe('select')
  })
})
