'use client'

/**
 * Save an exported page on the user's own device (DSG-9002). The file is made here, so nothing is
 * uploaded and the app keeps no copy: a build that failed refuses before any file is made.
 */
import { canSavePageFile, type PageExportFile } from '@learning-hub/core/pages/export'

export function savePageFile(file: PageExportFile): void {
  if (!canSavePageFile(file)) throw new Error('the page file was not built')
  const blob = new Blob([file.text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.rel = 'noopener'
  link.click()
  URL.revokeObjectURL(url)
}
