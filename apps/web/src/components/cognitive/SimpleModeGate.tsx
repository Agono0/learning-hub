'use client'

/**
 * SimpleModeGate: wraps a part of a screen that simple mode hides (SET-3).
 *
 * It decides by the section it is given, through the same `isSectionHiddenInSimpleMode` the
 * settings rows use, so the settings page wraps its advanced section once and a section added to
 * the hidden list later disappears without anyone editing the page. A hidden part is replaced by one
 * plain sentence and the way back, never by nothing: a person who turned simple mode on is not
 * locked out of what they had before.
 */
import type { ReactNode } from 'react'
import { isSectionHiddenInSimpleMode } from '@learning-hub/core/cognitive/simple'
import { useAppTranslator } from '@/lib/use-app-translator'
import { setSimpleMode, useSimpleMode } from '@/lib/simple-mode'
import { Button } from '@/ui'

export function SimpleModeGate({ section, children }: { section: string; children: ReactNode }) {
  const simple = useSimpleMode()
  const t = useAppTranslator()
  if (!simple || !isSectionHiddenInSimpleMode(section)) return <>{children}</>
  return (
    <div
      role="note"
      data-testid="simple-mode-gate"
      className="panel flex flex-wrap items-center justify-between gap-3 text-sm text-secondary"
    >
      <p>{t.t('cognitive.gate.hidden')}</p>
      <Button variant="ghost" onClick={() => setSimpleMode(false)}>
        {t.t('cognitive.gate.show')}
      </Button>
    </div>
  )
}
