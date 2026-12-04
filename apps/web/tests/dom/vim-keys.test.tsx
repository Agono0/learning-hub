/**
 * The Vim key layer (KLM-004): off by default, silent in a text field, and when on it moves focus,
 * ticks a row, presses the delete button and opens search.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const palette = vi.hoisted(() => vi.fn())
vi.mock('@/lib/on-demand-dialogs', () => ({ openCommandPalette: palette }))

const { startVimKeys } = await import('../../src/lib/vim-keys')
const { EDITOR_PREFS_KEY } = await import('../../src/lib/editor-prefs-store')

let stop = () => {}
const press = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  ;(document.activeElement ?? document.body).dispatchEvent(event)
  return event
}
const turnOn = (on: boolean) =>
  localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify({ vimMode: on }))

beforeEach(() => {
  document.body.innerHTML = `
    <main>
      <ul>
        <li><input type="checkbox" id="c1" /><a href="#a" id="a1">one</a></li>
        <li><input type="checkbox" id="c2" /><a href="#b" id="a2">two</a></li>
        <li><input type="checkbox" id="c3" /><a href="#c" id="a3">three</a></li>
      </ul>
      <button id="del" data-vim-delete>Delete</button>
      <input id="field" />
    </main>`
  // jsdom has no layout, so every element counts as shown.
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get() {
      return document.body
    },
  })
  localStorage.clear()
  palette.mockReset()
  stop = startVimKeys()
})
afterEach(() => {
  stop()
})

const focused = () => document.activeElement?.id

describe('with the preference off', () => {
  it('does nothing and leaves the key alone', () => {
    const event = press('j')
    expect(event.defaultPrevented).toBe(false)
    expect(focused()).not.toBe('a1')
  })
})

describe('with the preference on', () => {
  beforeEach(() => turnOn(true))

  it('moves focus with j and k, and jumps with gg and G', () => {
    press('j')
    expect(focused()).toBe('a1')
    press('j')
    expect(focused()).toBe('a2')
    press('k')
    expect(focused()).toBe('a1')
    press('G')
    expect(focused()).toBe('del')
    press('g')
    press('g')
    expect(focused()).toBe('a1')
  })

  it('ticks the focused row with x', () => {
    press('j')
    press('x')
    expect((document.getElementById('c1') as HTMLInputElement).checked).toBe(true)
  })

  it('presses the delete button on dd and opens search on /', () => {
    const clicked = vi.fn()
    document.getElementById('del')!.addEventListener('click', clicked)
    press('d')
    press('d')
    expect(clicked).toHaveBeenCalledTimes(1)
    press('/')
    expect(palette).toHaveBeenCalledTimes(1)
  })

  it('stays out of a text field and out of Ctrl or Meta chords', () => {
    document.getElementById('field')!.focus()
    const typed = press('j')
    expect(typed.defaultPrevented).toBe(false)
    expect(focused()).toBe('field')
    document.getElementById('field')!.blur()
    expect(press('j', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(press('j', { metaKey: true }).defaultPrevented).toBe(false)
  })

  it('does not take keys it has no binding for', () => {
    expect(press('q').defaultPrevented).toBe(false)
  })
})
