import type { Metadata } from 'next'
import { Bookmarks } from '@/components/Bookmarks'
import { ResumePanel } from '@/components/ResumePanel'

export const metadata: Metadata = { title: 'Bookmarks' }

/** Standalone bookmarks surface (spec 04.02 PGS-051). */
export default function BookmarksPage() {
  return (
    <>
      <Bookmarks />
      <ResumePanel />
    </>
  )
}
