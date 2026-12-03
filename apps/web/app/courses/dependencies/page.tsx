import { CourseDependencyPanels } from '@/components/CourseDependencyPanels'

export const metadata = { title: 'Course dependencies' }

/**
 * Course dependencies (spec LMS-211, LMS-212). Open it with `?deck=12` to see who an edit to a
 * deck reaches, or `?track=3` to see a track's order against its courses' prerequisites.
 */
export default async function CourseDependenciesPage({
  searchParams,
}: {
  searchParams: Promise<{ deck?: string; track?: string }>
}) {
  const params = await searchParams
  const deckId = Number(params.deck)
  const trackId = Number(params.track)
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Course dependencies</h1>
      <CourseDependencyPanels
        deckId={Number.isInteger(deckId) && deckId > 0 ? deckId : undefined}
        trackId={Number.isInteger(trackId) && trackId > 0 ? trackId : undefined}
      />
    </main>
  )
}
