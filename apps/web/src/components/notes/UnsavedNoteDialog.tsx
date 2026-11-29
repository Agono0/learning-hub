'use client'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface Props {
  open: boolean
  saving: boolean
  error: string | null
  onKeep: () => void
  onSave: () => void
  onDiscard: () => void
}
export function UnsavedNoteDialog({ open, saving, error, onKeep, onSave, onDiscard }: Props) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onKeep()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Unsaved note changes</AlertDialogTitle>
          <AlertDialogDescription>
            Save this note before continuing, discard its unsaved edits, or keep editing. There is
            no automatic recovery copy. A save already in flight may still finish if you leave.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert">Save failed: {error}. Your edits are still here.</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={saving} onClick={onSave}>
            {saving ? 'Saving…' : 'Save and continue'}
          </button>
          <button className="btn-ghost text-danger-text" onClick={onDiscard}>
            Discard and continue
          </button>
          <AlertDialogCancel onClick={onKeep}>Keep editing</AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
