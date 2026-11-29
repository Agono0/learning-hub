'use client'
import { useEffect, useState } from 'react'
import { PublishedForm } from '@/components/forms/PublishedForm'

/**
 * The public form page: `/f?l=<link id>`. The link id is read in the browser
 * so the page also builds in the static export, which cannot host a
 * dynamic `/f/:id` segment. The page answers noindex through its metadata
 * and the API sends the same header (FRS-001 rule 10).
 */
export default function PublicFormPage() {
  const [linkId, setLinkId] = useState<string | null>(null)
  useEffect(() => {
    setLinkId(new URLSearchParams(window.location.search).get('l') ?? '')
  }, [])
  if (linkId === null) return <p role="status">Loading the form</p>
  if (!linkId)
    return (
      <main className="mx-auto max-w-xl p-4">
        <h1 className="text-xl font-semibold">This form is not available</h1>
        <p>The link is incomplete.</p>
      </main>
    )
  return <PublishedForm linkId={linkId} />
}
