'use client'

/**
 * CopyRunSummary — copies a plain-text recap of the finished run.
 *
 * Local only: the text is built in the browser from the run's own numbers
 * and handed to the clipboard. Nothing is uploaded or shared by this button.
 */
import { useState } from 'react'
import { Clipboard } from 'lucide-react'
import { formatRunShareText, type ShareRunInput } from '@learning-hub/core/arena/share'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10a-arena-economy'

export function CopyRunSummary({ run }: { run: ShareRunInput }): React.ReactElement {
  const { t, dir } = useAppTranslator()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(formatRunShareText(run, { t, dir }))
      setState('copied')
    } catch {
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), 2500)
  }

  return (
    <Button variant="secondary" data-testid="arena-copy-summary" onClick={() => void copy()}>
      <Clipboard className="me-2 h-4 w-4" aria-hidden="true" />
      {state === 'copied'
        ? t('arena.copy.copied')
        : state === 'failed'
          ? t('arena.copy.failed')
          : t('arena.copy.summary')}
    </Button>
  )
}
