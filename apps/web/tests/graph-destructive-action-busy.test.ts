/**
 * The one destructive control on /graph shows that it is working (issue #2347).
 *
 * `AlertDialogAction` fires `deleteEdgeMutation.mutate` and closes the dialog with no binding on
 * `isPending`, so a slow delete could be started twice and the dialog never said it was running.
 * A source ratchet: the binding is what the finding named, and it is easy to drop in a rewrite of
 * the dialog.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const page = readFileSync(new URL('../app/graph/page.tsx', import.meta.url), 'utf8')

describe('the graph dependency dialog', () => {
  it('disables its destructive action while the delete is pending', () => {
    const action = /<AlertDialogAction[\s\S]*?<\/AlertDialogAction>/.exec(page)
    expect(action).not.toBeNull()
    expect(action![0]).toContain('disabled={deleteEdgeMutation.isPending}')
  })
})
