/**
 * The l9 courses surface in the register it now speaks, for scripts/browser-render.mjs.
 *
 * Two of the lane's panels, mounted the way their routes mount them: the shared-course panel (the
 * `l9.shared` group) and the raid panel (the `l9.raid` group). Both take their translator as a prop
 * and both carry their own column, so nothing here imposes a width the app does not have.
 *
 * The point of the frame is the register, not the layout: the strings on screen are the lane's own
 * Arabic, so a frame that reads MSA where the catalog now reads Egyptian says the catalog did not
 * load rather than that the conversion did not land. The spec asserts the catalog is ready and that
 * no raw key reached the screen before it shoots.
 */
import React from 'react'
import { SharedCoursePanel } from '../../../src/components/community/SharedCoursePanel'
import type { SharedCoursePreview } from '../../../src/components/community/SharedCoursePanel'
import { RaidPanel } from '../../../src/components/community/RaidPanel'
import type { RaidView } from '../../../src/components/community/RaidPanel'
import { useAppTranslator } from '../../../src/lib/use-app-translator'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const requests = frameRequests()
window.fetch = (async (input: RequestInfo | URL) => {
  requests.push(frameUrl(input))
  return frameJson({ ok: true })
}) as typeof window.fetch

/** A course with one unit that has lessons and one that has none, so both plural branches paint. */
const preview: SharedCoursePreview = {
  title: 'Reading the sky without a telescope',
  subtitle: 'Four evenings of naked-eye astronomy',
  description:
    'What you can see from a rooftop in Cairo, in the order it becomes visible, and what each thing is.',
  level: 'beginner',
  language: 'ar',
  estHours: 4,
  units: [
    { title: 'The moon and its phases', lessonCount: 3 },
    { title: 'The planets you can actually find', lessonCount: 0 },
  ],
}

const raid: RaidView = {
  id: 'raid-frame-1',
  status: 'active',
  limit: 8,
  joined: 4,
  placesLeft: 4,
  open: true,
  // Four places taken by other people and this visitor is not one of them: one coherent state, so
  // the panel offers the join button and not the leave button.
  viewerJoined: false,
  target: 100,
  total: 65,
  remaining: 35,
  percent: 65,
  endsAt: null,
}

function Sample() {
  const t = useAppTranslator()
  return (
    <div>
      <SharedCoursePanel
        preview={preview}
        access={{
          canReadPreview: true,
          canEnrol: true,
          needsInvite: false,
          needsAccount: false,
        }}
        busy={false}
        enrolled={false}
        onEnrol={() => {}}
        t={t}
      />
      <RaidPanel
        raid={raid}
        result={null}
        refusal={null}
        busy={false}
        onJoin={() => {}}
        onLeave={() => {}}
        t={t}
      />
    </div>
  )
}

// The numerals preference is a stored setting too, and a frame that leaves it out only ever shows
// the default. `?numerals=arab` shoots the same surface with the reader's Arabic-Indic choice.
const numerals = new URLSearchParams(window.location.search).get('numerals')
if (numerals === 'arab' || numerals === 'latn') {
  window.localStorage.setItem('language.numerals', JSON.stringify(numerals))
}

frameLocale()
frameMount(<Sample />)
