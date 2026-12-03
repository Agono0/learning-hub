'use client'

/**
 * /notes/transfer — the notes transfer screen (spec 15: XAR-002 export and archive,
 * IPT-001 dry run before any write, IPT-004 repeat import, update and rollback).
 *
 * The page is deliberately thin: the screen itself is `NotesTransferPanel`, so the
 * behaviour can be driven by a test without a server. The route exists because the
 * six endpoints behind it were reachable only by hand before.
 */
import React from 'react'
import { ClayIn } from '@/lib/motion'
import { NotesTransferPanel } from '@/components/notes/NotesTransferPanel'

export default function NotesTransferPage() {
  return (
    <ClayIn as="div" className="pb-8">
      <NotesTransferPanel />
    </ClayIn>
  )
}
