'use client'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../../app/notes/notes-lane-catalogs'

interface Props {
  open: boolean
  saving: boolean
  error: string | null
  onKeep: () => void
  onSave: () => void
  onDiscard: () => void
}
export function UnsavedNoteDialog({ open, saving, error, onKeep, onSave, onDiscard }: Props) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <AlertDialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onKeep()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('editor.notes.unsaved.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('editor.notes.unsaved.body')}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert">{t('editor.notes.unsaved.failed', { error })}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={saving} onClick={onSave}>
            {saving ? t('editor.notes.unsaved.saving') : t('editor.notes.unsaved.save')}
          </button>
          <button className="btn-ghost text-danger-text" onClick={onDiscard}>
            {t('editor.notes.unsaved.discard')}
          </button>
          <AlertDialogCancel onClick={onKeep}>{t('editor.notes.unsaved.keep')}</AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
