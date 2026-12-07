/**
 * The three destructive controls #5067 named ask first, and the one that can be undone says so.
 *
 * A source delete writes a tombstone, so its notice carries the Undo that clears it; a saved
 * selection and a task template delete for good, so those two ask and stop there. The assertions are
 * source reads because the behaviour under test is which control calls which question, and jsdom has
 * no server for the delete to reach.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = join(WEB, '..', '..')

const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

describe('#5067 destructive controls', () => {
  it('the source delete asks with the source named, and the notice offers an undo', () => {
    const page = read('app/sources/page.tsx')
    expect(page).toContain("title: t('capsrc.deleteTitle', { title: s.title })")
    expect(page).toContain('onClick={() => void confirmRemove(s)}')
    expect(page).toContain("action: { label: t('capsrc.undo'), onSelect: () => restore.mutate(id) }")
    expect(page).toContain('{confirmDialog}')
    // The undo is a real route, and the tombstone it clears is a column the delete wrote.
    expect(existsSync(join(WEB, 'app/api/capture/sources/[id]/restore/route.ts'))).toBe(true)
    const repo = readFileSync(join(REPO, 'packages/db/src/repos/capture-organize.ts'), 'utf8')
    expect(repo).toContain('export function restoreSource')
  })

  it('a saved selection asks with the selection named before it deletes', () => {
    const component = read('src/components/study-session/SavedSelections.tsx')
    expect(component).toContain("title: t.t('l11b.selection.deleteTitle', { name: row.name })")
    expect(component.indexOf('const ok = await ask(')).toBeLessThan(
      component.indexOf("apiSend(`/api/selections/${row.id}`, 'DELETE')"),
    )
  })

  it('a task template asks with the template named before it deletes', () => {
    const component = read('src/components/tasks/TaskTemplatePicker.tsx')
    expect(component).toContain("title: t('pln.templates.deleteTitle', { name: row.titlePattern })")
    expect(component.indexOf('const ok = await ask(')).toBeLessThan(
      component.indexOf('apiSend(`/api/task-templates/${row.id}`, \'DELETE\')'),
    )
  })

  it('each question has its words in both locales', () => {
    const lanes = join(REPO, 'packages/core/src/i18n/catalogs/lanes')
    for (const [file, key] of [
      ['cap-capture-organize.ts', 'capsrc.deleteTitle'],
      ['cap-capture-organize.ar.ts', 'capsrc.deleteTitle'],
      ['l11b-saved-selections.ts', 'l11b.selection.deleteTitle'],
      ['l11b-saved-selections.ar.ts', 'l11b.selection.deleteTitle'],
      ['pln-task-templates.ts', 'pln.templates.deleteTitle'],
      ['pln-task-templates.ar.ts', 'pln.templates.deleteTitle'],
    ] as const) {
      expect(readFileSync(join(lanes, file), 'utf8')).toContain(`'${key}'`)
    }
  })
})
