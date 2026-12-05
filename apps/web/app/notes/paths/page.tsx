'use client'

import React from 'react'

import { NotePathsStudio } from '@/components/notes/NotePathsStudio'
import { MotionSurface } from '@/motion'

/** Note paths: the workspace by namespace, the titles that cannot be one, and what a link reads like. */
export default function NotePathsPage() {
  return (
    <MotionSurface id="notes.paths">
      <NotePathsStudio />
    </MotionSurface>
  )
}
