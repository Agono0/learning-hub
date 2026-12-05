/**
 * What a scene is called on screen (spec 08.09, AMB-956 rules 1 and 3).
 *
 * A bundled scene carries an English name in its document and a reviewed Arabic name in the core
 * registry. The label is the one place that decides which of the two a reader sees, so the switcher,
 * the immersive screen and anything else that names a scene cannot disagree: Arabic when the locale
 * asks for it and a reviewed name exists, the document name otherwise, and never an empty label for
 * a scene the person made themselves.
 */
import { contentName } from '@learning-hub/core/ambient/content-names'

export interface SceneLabel {
  name: string
  /** True when the name came from the reviewed registry rather than the scene document. */
  translated: boolean
}

export function sceneLabel(id: string, documentName: string, locale: string): SceneLabel {
  const known = contentName(id, locale)
  if (known.name) return { name: known.name, translated: known.translated }
  const fallback = documentName.trim()
  return { name: fallback, translated: false }
}
