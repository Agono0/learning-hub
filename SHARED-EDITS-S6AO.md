# S6-AO: shared files

This slice edited none of the shared lines. No migration was added, no registry row, no nav entry, no
`module-callers-baseline.json` row, and nothing under `apps/web/app/api` changed.

Files touched, all in slice-owned or component code:

- `apps/web/src/components/pages/blocks/BlockEditor.tsx` (row direction, callout wrap)
- `apps/web/src/components/pages/editor/SegmentView.tsx` (list, task, quote direction)
- `apps/web/src/components/pages/editor/renderers/MermaidBlock.tsx` (height cap)
- `apps/web/src/components/pages/ThreadPanel.tsx` (filter chip gap)
- `apps/web/src/components/ink/NoteRegionsPanel.tsx` (row flex)
- `packages/core/src/blocks/mermaid-lite.ts` (edge endpoints at the node border)
- `apps/web/render-preview/s6ao/*` (new harness), `docs/render-verdicts/s6ao-editor.md` (new)

The one file another section may also want: `apps/web/src/components/pages/ThreadPanel.tsx`. The
change is two class names in the filter row and no logic; a later slice editing the same block should
keep the `inline-flex ... gap-2` shape or the counts glue together again under RTL.
