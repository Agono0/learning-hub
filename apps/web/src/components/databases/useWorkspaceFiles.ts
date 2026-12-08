'use client'
import React from 'react'
import { listWorkspaceFiles, type WorkspaceFileView } from '@/lib/database-files'

/**
 * One list of the workspace's files per page load.
 *
 * A table shows a files cell as a count, and a count can only say "three" when it can also say
 * which of the three no longer exists - so the read-only cell needs the names as much as the
 * editor does. Both read this one list rather than each fetching their own (#6388).
 */
let cached: WorkspaceFileView[] | null = null
let inflight: Promise<WorkspaceFileView[]> | null = null

function load(): Promise<WorkspaceFileView[]> {
  if (cached) return Promise.resolve(cached)
  if (!inflight)
    inflight = listWorkspaceFiles()
      .then((rows) => (cached = rows))
      .catch(() => (cached = []))
  return inflight
}

/** A file the editor just stored joins the shared list, so the count includes it at once. */
export function rememberWorkspaceFile(file: WorkspaceFileView) {
  cached = [...(cached ?? []), file]
}

export function useWorkspaceFiles(): WorkspaceFileView[] | null {
  const [files, setFiles] = React.useState<WorkspaceFileView[] | null>(cached)
  React.useEffect(() => {
    if (cached) return
    let live = true
    void load().then((rows) => live && setFiles(rows))
    return () => {
      live = false
    }
  }, [])
  return files
}
