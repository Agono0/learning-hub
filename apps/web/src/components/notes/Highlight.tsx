import { highlightSegments } from '@learning-hub/core/commands/fuzzy'

/** Render `text` with matched characters emphasised (used by the switcher and palette). */
export function Highlight({ text, indices }: { text: string; indices: readonly number[] }) {
  return (
    <>
      {highlightSegments(text, indices).map((seg, i) =>
        seg.match ? (
          <mark key={i} className="bg-transparent font-semibold text-ac-text">
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </>
  )
}
