/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 *
 * The element-interactivity studio's own copy sits here as well (#3452): that screen registers this
 * lane for its words, so its panel labels, slider captions and toasts belong in this file rather
 * than in a second lane the same screen would have to load.
 */
export const en: Record<string, string> = {
  'm1.operator.workspaceListUnreadable': 'The workspace list could not be read.',
  'm1.operator.workspaceUnreadable': 'The console could not read this workspace.',
  'm1.operator.actionFailed': 'The action could not be run.',
  'm1.comments.threadNotRestored': 'That thread could not be put back. Nothing changed.',
  'm1.comments.threadNotDeleted': 'That thread could not be deleted. Nothing changed.',
  'm1.links.pageNotCreated':
    'That page could not be created. A page with that title may already exist.',
  'm1.share.channelUnhosted':
    'This hub no longer hosts that channel. Existing subscribers keep their copies.',
  'm1.share.hostedChannelUnreadable': 'Could not read the hosted channel.',
  'm1.share.noWebAddress': 'This window has no web address to fetch the channel from.',
  'common.copy.failed': 'Could not copy. Select the text and copy it by hand.',
  'm1.share.channelNotFound': 'That channel was not found on its host.',
  'm1.study.listNotChecked': 'Could not check the list. Preview again and try once more.',

  // ---- the calendar feed panel's validation refusal and the share dialog's two failures ----
  'm1.calendar.nameAndUrlRequired': 'Give the calendar a name and its https feed URL.',
  'm1.share.settingsNotLoaded': 'The share settings could not be loaded.',
  'm1.share.changeNotSaved': 'That change did not save. Nothing was changed.',
  // ---- the element-interactivity studio (#3452): every panel, slider label, status line and toast.
  // The toasts are state copy, which is this lane's original remit; the panel copy joins them here
  // because this is the lane the studio already registers for its own words. ----
  'm1.interactivity.title': 'Suite and phase workbench',
  'm1.interactivity.credit':
    'John Sweller (1988, 2011) CLT • Pollock et al. (2002) Isolated-Elements Scaffolding • Paas (1992) Efficiency',
  'm1.interactivity.domainSuite': 'Domain Suite:',
  'm1.interactivity.resetProgress': 'Reset progress',
  'm1.interactivity.tab.topology': 'Interaction Topology & Load',
  'm1.interactivity.tab.scaffold': 'Isolated-Elements Crucible',
  'm1.interactivity.tab.efficiency': 'Paas Efficiency Diagnostic',
  'm1.interactivity.tab.deck':
    '{count, plural, one {FSRS Decomposed Deck (# card)} other {FSRS Decomposed Deck (# cards)}}',
  'm1.interactivity.graph.title': 'Topological Interactivity Graph',
  'm1.interactivity.graph.body':
    'Elements coupled via causal, feedback, and constraint edges. Click any element or edge to inspect.',
  'm1.interactivity.graph.density': 'Density: {value}',
  'm1.interactivity.perturb.inject': 'Inject System Perturbation:',
  'm1.interactivity.inspector.title': 'Inspector & Cognitive Breakdown',
  'm1.interactivity.mastered': 'Mastered',
  'm1.interactivity.unmastered': 'Unmastered',
  'm1.interactivity.inspector.definition': 'Isolated Atomic Definition:',
  'm1.interactivity.inspector.complexity': 'Intrinsic Complexity:',
  'm1.interactivity.coupled': 'Coupled',
  'm1.interactivity.pending': 'Pending',
  'm1.interactivity.inspector.coupling': 'Coupling Strength:',
  'm1.interactivity.inspector.empty':
    'Select any node or interaction edge on the left to inspect its cognitive complexity.',
  'm1.interactivity.compare.title': 'Novice vs Expert Chunked Load:',
  'm1.interactivity.compare.novice': 'Novice Schema',
  'm1.interactivity.compare.expert': 'Chunked Expert',
  'm1.interactivity.compare.load': '{count, plural, one {Load: # chunk} other {Load: # chunks}}',
  'm1.interactivity.compare.overloadYes': 'Overload: YES',
  'm1.interactivity.compare.overloadNo': 'Overload: NO',
  'm1.interactivity.scaffold.title': 'Pollock et al. (2002) 3-Phase Isolated-Elements Scaffold',
  'm1.interactivity.scaffold.body':
    'Novices bypass working memory limits by mastering individual elements first, then binary couplings, and finally full systemic cascades.',
  'm1.interactivity.scaffold.current': 'Current Phase: {phase}',
  'm1.interactivity.phase.isolated': 'Isolated Elements',
  'm1.interactivity.phase.pairwise': 'Pairwise Coupling',
  'm1.interactivity.phase.systemic': 'Systemic Synthesis',
  'm1.interactivity.phase1.goal': 'Phase 1 Goal:',
  'm1.interactivity.phase1.body':
    'Master each constituent concept in pure isolation. Interaction edges are temporarily decoupled to keep intrinsic load below working memory capacity.',
  'm1.interactivity.phase2.goal': 'Phase 2 Goal:',
  'm1.interactivity.phase2.body':
    'Now that atomic definitions are solidified into mental representations, learn binary interaction dynamics between linked elements.',
  'm1.interactivity.phase3.goal': 'Phase 3 Goal:',
  'm1.interactivity.phase3.body':
    'Integrate all elements into a unified systemic mental model. Predict cascading multi-step ripples caused by system perturbations.',
  'm1.interactivity.needsReview': 'Needs Review',
  'm1.interactivity.review': 'Review',
  'm1.interactivity.challenge': 'Perturbation Challenge: {name}',
  'm1.interactivity.synthesized': 'Synthesized',
  'm1.interactivity.needsAnalysis': 'Needs Analysis',
  'm1.interactivity.context': 'Perturbation Context:',
  'm1.interactivity.eff.title': 'Instructional Efficiency Simulator',
  'm1.interactivity.eff.body':
    'Adjust your subjective mental effort (Paas 9-point scale) and test performance to calculate real-time efficiency.',
  'm1.interactivity.eff.effort': 'Subjective Mental Effort (R):',
  'm1.interactivity.eff.effort1': '1: Minimal Effort',
  'm1.interactivity.eff.effort5': '5: Moderate Effort',
  'm1.interactivity.eff.effort9': '9: Extreme Overload',
  'm1.interactivity.eff.performance': 'Objective Task Performance (P):',
  'm1.interactivity.eff.perf0': '0%: Complete Failure',
  'm1.interactivity.eff.perf50': '50%: Average',
  'm1.interactivity.eff.perf100': '100%: Flawless Invariance',
  'm1.interactivity.eff.zEffort': 'Z-Standardized Effort (Z_R):',
  'm1.interactivity.eff.zPerformance': 'Z-Standardized Performance (Z_P):',
  'm1.interactivity.eff.efficiency': 'Instructional Efficiency (E):',
  'm1.interactivity.diag.title': 'Cognitive Science Diagnostic Feedback',
  'm1.interactivity.diag.state': 'State:',
  'm1.interactivity.class.optimal': 'OPTIMAL AUTOMATION',
  'm1.interactivity.class.overload': 'COGNITIVE OVERLOAD',
  'm1.interactivity.class.underEngaged': 'UNDER ENGAGED',
  'm1.interactivity.class.effortful': 'EFFORTFUL MASTERY',
  'm1.interactivity.class.efficient': 'EFFICIENT LEARNING',
  'm1.interactivity.diag.optimal.label': 'High Performance with Low Mental Effort:',
  'm1.interactivity.diag.optimal.body':
    'Excellent schema automation. Constituents have been chunked into long-term memory macro-structures, freeing up working memory for creative transfer.',
  'm1.interactivity.diag.overload.label': 'High Mental Effort with Sub-Par Performance:',
  'm1.interactivity.diag.overload.head': 'Working memory threshold exceeded. Drop back to',
  'm1.interactivity.diag.overload.phase': 'Phase 1: Isolated Elements',
  'm1.interactivity.diag.overload.tail': 'immediately to avoid cognitive paralysis.',
  'm1.interactivity.diag.under.label': 'Low Effort with Low Performance:',
  'm1.interactivity.diag.under.body':
    'Under-engagement detected. Increase challenge desirability or active generation retrieval ladder.',
  'm1.interactivity.diag.effortful.label': 'High Performance at High Effort:',
  'm1.interactivity.diag.effortful.body':
    'Systemic mastery achieved, but schema consolidation is still in progress. Additional spaced retrieval will automate the chunk.',
  'm1.interactivity.diag.efficient.label': 'Balanced Efficiency:',
  'm1.interactivity.diag.efficient.body':
    'Productive learning zone. Intrinsic load matches current working memory headroom.',
  'm1.interactivity.diag.reference': 'Formal Reference:',
  'm1.interactivity.deck.title':
    '{count, plural, one {FSRS-6 Decomposed Stability Deck (# card)} other {FSRS-6 Decomposed Stability Deck (# cards)}}',
  'm1.interactivity.deck.body':
    'Card stability S_0 is scaled by schema chunking efficiency (Pollock et al. 2002).',
  'm1.interactivity.deck.copy': 'Copy Deck JSON',
  'm1.interactivity.deck.solution': 'Solution:',
  'm1.interactivity.toast.mastered': 'Atomic element mastery verified! Intrinsic load isolated.',
  'm1.interactivity.toast.incorrect': 'Incorrect. Review the atomic definition before coupling.',
  'm1.interactivity.toast.coupled': 'Binary interaction coupling internalized!',
  'm1.interactivity.toast.misconception':
    'Coupling misconception detected. Inspect the causal interaction description.',
  'm1.interactivity.toast.synthesized':
    'Full systemic cascade invariance synthesized! Schema chunked.',
  'm1.interactivity.toast.predictFailed':
    'System perturbation prediction failed. Trace transitive feedback edges.',
  'm1.interactivity.toast.reset': 'Scaffold session reset to Phase 1: Isolated Elements.',
  'm1.interactivity.toast.copied': 'Copied decomposed FSRS deck JSON to clipboard!',
  'm1.interactivity.toast.perturbed':
    'Perturbation injected on {element}! Watch the cascade ripple.',
}
