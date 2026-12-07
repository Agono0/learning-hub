'use client'

/**
 * The mount point of `ReportWrongAnswer` (spec 20.22 LMS-219): one question on the course exam
 * result, where the learner sees what was marked. A closed link opens the report form for exactly
 * that item, so the item id is the bank item the learner just saw and never something they type.
 *
 * A report is recorded in a workspace (the route needs a member), so the link only appears once the
 * learner has an active workspace; without one the form could not send and a dead control is worse
 * than none.
 */
import React, { useEffect, useState } from 'react'
import { Button } from '@/ui'
import { readDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ReportWrongAnswer } from './ReportWrongAnswer'

const WORKSPACE_KEY = 'pages-active-workspace'

export function ReportMarkedAnswer({ itemId }: { itemId: string }) {
  const { t } = useAppTranslator()
  const [hasWorkspace, setHasWorkspace] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setHasWorkspace(Boolean(readDeviceStorage(WORKSPACE_KEY)))
  }, [])

  if (!hasWorkspace) return null
  return open ? (
    <div data-testid="report-marked-answer">
      <ReportWrongAnswer itemId={itemId} />
    </div>
  ) : (
    <Button variant="ghost" onClick={() => setOpen(true)} data-testid="report-marked-answer-open">
      {t('reportWrongAnswer.open')}
    </Button>
  )
}
