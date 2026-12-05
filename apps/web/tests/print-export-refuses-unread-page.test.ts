/**
 * An export whose page could not be read is refused, not written out short (#3128).
 *
 * `/pages/print` exports the root page as a JSON file. When that page's blocks read failed, the
 * export wrote a page header with an empty body, and nothing in the file said so. The print sheet
 * itself is honest - it names the pages it could not read - but a file leaves the app and is opened
 * later, where an empty body and a page that has no blocks are the same thing.
 *
 * The fix is a refusal: loud, recoverable, and it says the content could not be loaded rather than
 * something generic. The alternative (a marked-short file) is recorded on the issue, not here.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const REPO = join(WEB, '..', '..')
const VIEW = join(WEB, 'src', 'components', 'pages', 'PrintView.tsx')
const EN = join(REPO, 'packages', 'core', 'src', 'i18n', 'catalogs', 'legacy-en.ts')
const AR = join(REPO, 'packages', 'core', 'src', 'i18n', 'catalogs', 'ar.ts')

const read = (file: string) => readFileSync(file, 'utf8')

describe('print export', () => {
  const view = read(VIEW)

  it('refuses the export when the root page could not be read', () => {
    expect(view).toContain('blocksFailed.includes(root.id)')
    expect(view).toContain('setExportRefused(true)')
  })

  it('checks before the file is built, not after', () => {
    const guard = view.indexOf('blocksFailed.includes(root.id)')
    const build = view.indexOf('pageExportFile(')
    expect(guard).toBeGreaterThan(-1)
    expect(build).toBeGreaterThan(guard)
  })

  it('says the page could not be loaded, in both languages', () => {
    const en = read(EN)
    const ar = read(AR)
    const enLine = /'vault\.print\.exportRefused':\s*\n?\s*'([^']+)'/.exec(en)
    expect(enLine, 'en key').not.toBeNull()
    expect(enLine![1]).toMatch(/could not be loaded/i)
    expect(ar).toContain("'vault.print.exportRefused'")
    // The Arabic line is a translation, not the English sentence copied across.
    expect(ar).not.toContain('could not be loaded')
  })

  it('still names the pages the sheet could not read', () => {
    // The print path keeps its own honest notice; the refusal is only about the file.
    expect(view).toContain("t('vault.print.blocksFailed'")
  })
})
