/**
 * Learning HUB UI kit — the shared building blocks every page uses.
 *
 * Rules: calm by default (one primary action per screen), mobile-first,
 * accessible (labels, roles, keyboard), dark-mode aware. Prefer these over
 * hand-rolled markup; add a component here when a pattern repeats twice.
 */
export { Button, ButtonLink, type ButtonProps, type ButtonLinkProps } from './Button'
export { IconButton, type IconButtonProps } from './IconButton'
export { Menu, type MenuItem, type MenuProps } from './Menu'
export { Panel, type PanelProps } from './Panel'
export { BentoGrid, BentoTile, type BentoSize, type BentoTileProps } from './Bento'
export { PageHeader, type PageHeaderProps } from './PageHeader'
export { TextField, TextArea, SelectField } from './Field'
export { Toggle } from './Toggle'
export { Slider } from './Slider'
// Three components are deliberately NOT re-exported here, for the reason Markdown is not: each
// one reaches a dependency no screen asking for a Button should pay for.
//   - `Tabs` and `LeitnerProgression` import `@/motion`, which is framer-motion.
//   - `FeynmanExplanationCard` imports `@learning-hub/core/feynman`, which imports zod.
// A barrel import from any of the ~750 files that use this kit then carries that dependency into
// the route, so import them from their own modules: `@/ui/Tabs`, `@/ui/LeitnerBox`,
// `@/ui/FeynmanExplanationCard`. (#6682, #3017)
//
// The same rule now covers eight components that had no reader through this barrel at all
// (measured in #6682): `RelatedPanel`, `MetacognitiveCalibrationCard`,
// `MetacognitiveCalibrationLivePanel`, `OfflineBanner`, `KeyboardNavGroup`, `InfoHint`,
// `AccessibleFlashcard` and `SkipLink`. Each was imported from its own module by the files that
// use it, so the re-export only carried its graph into the files that import this barrel. Import
// them as `@/ui/RelatedPanel`, `@/ui/InfoHint` and so on.
export { ScrollFade, type ScrollFadeProps } from './ScrollFade'
export { Scroller } from './Scroller'
export { Sheet, type SheetProps } from './Sheet'
export { EmptyState, Badge, Bidi, Callout, LoadingStatus, LtrBlock, Skeleton } from './Feedback'
export { StatCard, type StatCardProps } from './StatCard'
export { ToastProvider, useToast, type ToastInput, type ToastTone } from './Toast'
export { ProgressBar, ProgressRing } from './Progress'
export { InkPad, type InkPadProps } from './InkPad'
// Markdown is deliberately NOT re-exported here: it is the only thing in this barrel that reaches
// the maths renderer (katex), and a barrel import from any of 500 files then pays for it. Import it
// directly: `import { Markdown } from '@/ui/Markdown'`.
export { cx } from './cx'
export { ErrorBoundary } from './ErrorBoundary'

// ── WCAG 2.2 AAA Accessibility Kit ──
export { FocusTrap, type FocusTrapProps } from './FocusTrap'
export {
  LiveAnnouncerProvider,
  useAnnounce,
  LiveRegion,
  type LiveAnnouncerContextValue,
  type LiveAnnouncerProviderProps,
  type LivePriority,
  type LiveRegionProps,
} from './LiveAnnouncer'
export { VisuallyHidden, type VisuallyHiddenProps } from './VisuallyHidden'
export { Modal, type ModalProps } from './Modal'

export { ErrorSummary, type ErrorSummaryProps } from './ErrorSummary'
