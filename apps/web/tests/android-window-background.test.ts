import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const res = join(process.cwd(), '..', 'native', 'src-tauri', 'gen', 'android', 'app', 'src', 'main', 'res')

describe('the Android window background', () => {
  for (const theme of ['values/themes.xml', 'values-night/themes.xml']) {
    it(`is set in ${theme}`, () => {
      const xml = readFileSync(join(res, theme), 'utf8')
      expect(xml).toContain('<item name="android:windowBackground">@color/launch_background</item>')
    })
  }

  it('names a colour that exists, and it is the manifest background', () => {
    const colours = readFileSync(join(res, 'values/colors.xml'), 'utf8')
    expect(colours).toContain('<color name="launch_background">#FF181715</color>')
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), 'public', 'manifest.webmanifest'), 'utf8'),
    ) as { background_color: string }
    expect(manifest.background_color.toLowerCase()).toBe('#181715')
  })
})
