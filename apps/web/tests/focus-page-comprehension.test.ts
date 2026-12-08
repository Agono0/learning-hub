/**
 * The focus page's shape, as a first-time reader meets it: one card that starts a block, the session
 * panel under it rather than behind a drawer, three named settings groups, and a labelled row of
 * tools. The complaint this answers was that the page was not understandable - fifteen panels
 * behind one unlabelled "Everything else on this page" disclosure, and a session panel that only
 * appeared if you opened it mid-block.
 *
 * Source assertions, not rendered ones: what these pin is the order and the nesting of the page's
 * own tree, which jsdom has no layout to read.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')

const at = (needle: string) => {
  const index = source.indexOf(needle)
  expect(index, `${needle} is on the page`).toBeGreaterThan(-1)
  return index
}

describe('/focus reads as one page', () => {
  it('mounts the session lifecycle on the page, not inside the settings drawer', () => {
    const lifecycle = at('<FocusLifecycle')
    const drawer = at('data-testid="focus-more"')
    // The drawer opens after the lifecycle closes: a break bar, a wrap-up or a restore offer that
    // only appears when a shut drawer is opened is not a control a person can reach.
    expect(drawer).toBeGreaterThan(lifecycle)
    const drawerBody = source.slice(drawer)
    expect(drawerBody).not.toContain('<FocusLifecycle')
  })

  it('names the three settings groups instead of one unlabelled drawer', () => {
    for (const group of ['focus-group-scene', 'focus-group-sound', 'focus-group-rules']) {
      expect(source).toContain(`data-testid="${group}"`)
    }
  })

  it('labels the row of tools and says which of them leave the page', () => {
    const tools = at('data-testid="focus-tools"')
    expect(source.slice(tools, tools + 600)).toContain("tShared('focPhone.tools.title')")
    // Two of the three navigate, so they carry the arrow; the third opens a panel here.
    const row = source.slice(tools, source.indexOf('</section>', tools))
    expect(row.match(/ArrowUpRight/g)?.length).toBe(2)
  })

  it('does not repeat the task field the card above already owns', () => {
    expect(source).toContain('hideTaskField')
  })
})
