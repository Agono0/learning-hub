/**
 * Learning HUB UI kit — the shared building blocks every page uses.
 *
 * Rules: calm by default (one primary action per screen), mobile-first,
 * accessible (labels, roles, keyboard), dark-mode aware. Prefer these over
 * hand-rolled markup; add a component here when a pattern repeats twice.
 */
export { Button, ButtonLink, type ButtonProps, type ButtonLinkProps } from './Button'
export { IconButton, type IconButtonProps } from './IconButton'
export { InfoHint, type InfoHintProps } from './InfoHint'
export { Menu, type MenuItem, type MenuProps } from './Menu'
export { Panel, type PanelProps } from './Panel'
export { BentoGrid, BentoTile, type BentoSize, type BentoTileProps } from './Bento'
export { PageHeader, type PageHeaderProps } from './PageHeader'
export { TextField, TextArea, SelectField } from './Field'
export { Toggle } from './Toggle'
export { Slider } from './Slider'
// Three components are deliberately NOT re-exported here, for the reason Markdown is not: each
// one imports `@/motion`, which is framer-motion, and a barrel import from any of the ~750 files
// that use this kit then carries framer-motion into the route. `LeitnerBox` also imports a lane
// catalog for its side effect (`./lane-catalogs/l7-review-flow`), which lands on every importer.
// Import them from their own modules: `@/ui/Tabs`, `@/ui/LeitnerBox`, `@/ui/FeynmanExplanationCard`.
// `FeynmanExplanationCard`'s `@learning-hub/core/feynman` import is `type`-only, so zod was never
// a runtime door here; it is a type-graph door and is not a reason for this cut. (#6682)
export { ScrollFade, type ScrollFadeProps } from './ScrollFade'
export { Scroller } from './Scroller'
export { Sheet, type SheetProps } from './Sheet'
export { EmptyState, Badge, Bidi, Callout, LoadingStatus, LtrBlock, Skeleton } from './Feedback'
export { StatCard, type StatCardProps } from './StatCard'
export {
  MetacognitiveCalibrationCard,
  type MetacognitiveCalibrationCardProps,
} from './MetacognitiveCalibrationCard'
export {
  MetacognitiveCalibrationLivePanel,
  type MetacognitiveCalibrationLivePanelProps,
  type LiveCalibrationState,
} from './MetacognitiveCalibrationLivePanel'

export { ToastProvider, useToast, type ToastInput, type ToastTone } from './Toast'
export { ProgressBar, ProgressRing } from './Progress'
export { InkPad, type InkPadProps } from './InkPad'
export { RelatedPanel } from './RelatedPanel'
// Markdown is deliberately NOT re-exported here: it is the only thing in this barrel that reaches
// the maths renderer (katex), and a barrel import from any of 500 files then pays for it. Import it
// directly: `import { Markdown } from '@/ui/Markdown'`.
export { cx } from './cx'
export { ErrorBoundary } from './ErrorBoundary'
export { OfflineBanner } from './OfflineBanner'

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
export { KeyboardNavGroup, type KeyboardNavGroupProps } from './KeyboardNavGroup'
export { AccessibleFlashcard, type AccessibleFlashcardProps } from './AccessibleFlashcard'
export { Modal, type ModalProps } from './Modal'
export { SkipLink, type SkipLinkProps } from './SkipLink'

export { ErrorSummary, type ErrorSummaryProps } from './ErrorSummary'
