import type { A11yRule } from '@learning-hub/core/quality-suites'
import type { BudgetAction, OutageReason } from '@learning-hub/core/reliability'
import type { OutageVerdict } from '@learning-hub/core/reliability/outages'
import type { TargetRefusal } from '@learning-hub/core/reliability/targets'
import type { CertificateRule, RevocationClass } from '@learning-hub/core/exam-profiles'
import type { ReliabilityPanelKey } from '@learning-hub/core/i18n/catalogs/lanes/reliability-panel'
import type { QualityCopyKey } from './quality-checks-copy'

/** Exhaustive maps keep domain additions from silently inventing translation keys. */
export const QUALITY_RULE_KEYS = {
  'img-alt': 'rule_img_alt',
  'form-label': 'rule_form_label',
  'button-name': 'rule_button_name',
  'heading-order': 'rule_heading_order',
  'tabindex-positive': 'rule_tabindex_positive',
} as const satisfies Record<A11yRule, QualityCopyKey>

export const BUDGET_ACTION_KEYS = {
  ship: 'reliability.budget.ship',
  'ship-with-caution': 'reliability.budget.caution',
  'pause-features': 'reliability.budget.pause-features',
  'fix-first': 'reliability.budget.fix-first',
} as const satisfies Record<BudgetAction, ReliabilityPanelKey>

export const OUTAGE_REASON_KEYS = {
  'too-short': 'reliability.reason.too-short',
  'too-few-failures': 'reliability.reason.too-few-failures',
  'share-below-floor': 'reliability.reason.share-below-floor',
  'no-definition': 'reliability.reason.no-definition',
  'definition-met': 'reliability.outageYes',
} as const satisfies Record<OutageReason, ReliabilityPanelKey>

export const OUTAGE_VERDICT_KEYS = {
  outage: 'reliability.verdict.outage',
  degradation: 'reliability.verdict.degradation',
  'not-an-outage': 'reliability.verdict.not-an-outage',
  'excluded-maintenance': 'reliability.verdict.excluded-maintenance',
} as const satisfies Record<OutageVerdict, ReliabilityPanelKey>

export const TARGET_REFUSAL_KEYS = {
  'unknown-surface': 'reliability.refusal.unknown-surface',
  'no-source': 'reliability.refusal.no-source',
  'negative-budget': 'reliability.refusal.negative-budget',
  'change-needs-reason': 'reliability.refusal.change-needs-reason',
} as const satisfies Record<TargetRefusal, ReliabilityPanelKey>

export const CERTIFICATE_REASON_KEYS = {
  score_changed: 'exam.verify.reason.score_changed',
  withdrawn_by_holder: 'exam.verify.reason.withdrawn_by_holder',
  issuer_revoked: 'exam.verify.reason.issuer_revoked',
} as const satisfies Record<RevocationClass, string>

export const CERTIFICATE_RULE_KEYS = {
  single_sitting: 'exam.verify.rule.single_sitting',
  best_of_paper: 'exam.verify.rule.best_of_paper',
  latest_of_paper: 'exam.verify.rule.latest_of_paper',
} as const satisfies Record<CertificateRule, string>
