/**
 * Message keys owned by spec 47 (debate and arena experiences), the /debate page (DBA-101..106).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'debate.page.title': 'Debate Arena & Protégé',
  'debate.page.subtitle':
    'Judge opposing arguments, expose fallacies, build Toulmin argument graphs, and test theorems with Lakatos Socratic methods.',
  'debate.mode.classic': 'Classic Courtroom',
  'debate.mode.studio': 'Socratic Studio',
  'debate.arena.loadFailed': 'Could not load the arena',
  'debate.arena.retry': 'Try again',
  'debate.case.label': 'Case',
  'debate.case.option': '{topic} ({domain})',
  'debate.case.open': 'Open case',
  'debate.case.startNew': 'Start new case',
  'debate.case.openFailed': 'Could not open the case',
  'debate.case.noneTitle': 'No case open',
  'debate.case.noneBody': 'Choose a case above to start judging.',
  'debate.tabs.label': 'Arena mode',
  'debate.tabs.courtroom': 'Courtroom',
  'debate.tabs.protege': 'Teach Alex',
  'debate.turn.heading': 'Turn {n} · {speaker}',
  'debate.turn.option': 'Turn {n} — {speaker}',
  'debate.extend.title': 'Extend transcript',
  'debate.extend.help':
    'A stored debate can grow one turn at a time. A new turn carries no planted fallacy, so it can be read and ruled on but not flagged.',
  'debate.extend.speaker': 'Speaker',
  'debate.extend.you': 'You (judge)',
  'debate.extend.speakerName': 'Speaker name',
  'debate.extend.learner': 'Learner',
  'debate.extend.turn': 'Turn',
  'debate.extend.turnHint': 'What this side argues next.',
  'debate.extend.add': 'Add turn',
  'debate.extend.failed': 'Turn not added',
  'debate.flag.title': 'Flag a fallacy',
  'debate.flag.which': 'Which argument?',
  'debate.flag.failed': 'Flag not recorded',
  'debate.fallacy.false_dichotomy': 'False dichotomy',
  'debate.fallacy.ad_hominem': 'Ad hominem',
  'debate.fallacy.straw_man': 'Straw man',
  'debate.fallacy.circular_reasoning': 'Circular reasoning',
  'debate.fallacy.slippery_slope': 'Slippery slope',
  'debate.fallacy.appeal_to_authority': 'Appeal to authority',
  'debate.ruling.title': 'Your ruling',
  'debate.ruling.onRecord': 'Ruling on record (score {score}/100)',
  'debate.ruling.synthesis': 'Synthesis',
  'debate.ruling.hint':
    'When is each side right? Name the conditions, not just a winner (15+ characters).',
  'debate.ruling.submit': 'Submit ruling',
  'debate.ruling.revise': 'Revise ruling',
  'debate.ruling.failed': 'Ruling not saved',
  'debate.ruling.score': 'Score {score}/100',
  'debate.ruling.scoreWithXp': 'Score {score}/100 · +{xp} XP',
  'debate.protege.noneTitle': 'No protégé question for this debate',
  'debate.protege.noneBody': 'Open a library case to teach Alex about it.',
  'debate.protege.title': 'Alex (a fellow learner)',
  'debate.protege.explanation': 'Your explanation',
  'debate.protege.hint': 'Plain language. Alex tells you which part is still unclear.',
  'debate.protege.explain': 'Explain to Alex',
  'debate.protege.failed': 'Alex is unreachable',
  'debate.protege.says': 'Alex says',
  'debate.protege.ruleBased': 'Rule-based check of key ideas, not AI grading.',
  'debate.studio.fallacy.straw_man.label': 'Straw Man',
  'debate.studio.fallacy.straw_man.description':
    'Misrepresenting or exaggerating an opposing position to make it easier to knock down.',
  'debate.studio.fallacy.straw_man.trap':
    'Cognitive ease: attacking a caricature is less effortful than refuting nuanced truth.',
  'debate.studio.fallacy.ad_hominem.label': 'Ad Hominem',
  'debate.studio.fallacy.ad_hominem.description':
    'Attacking the speaker’s character, motives, or background instead of their substantive argument.',
  'debate.studio.fallacy.ad_hominem.trap':
    'Affect heuristic: emotional distaste for a person is substituted for logical appraisal of their proposition.',
  'debate.studio.fallacy.false_dichotomy.label': 'False Dilemma / Dichotomy',
  'debate.studio.fallacy.false_dichotomy.description':
    'Artificially constraining complex situations into only two extreme, mutually exclusive options.',
  'debate.studio.fallacy.false_dichotomy.trap':
    'Binary bias: humans naturally polarize spectra into black-and-white categories.',
  'debate.studio.fallacy.circular_reasoning.label': 'Circular Reasoning',
  'debate.studio.fallacy.circular_reasoning.description':
    'The truth of the conclusion is already presupposed as a premise in the argument.',
  'debate.studio.fallacy.circular_reasoning.trap':
    'Re-framing illusion: stating the same claim in different vocabulary mimics deductive progress.',
  'debate.studio.fallacy.appeal_to_authority.label': 'Appeal to False Authority',
  'debate.studio.fallacy.appeal_to_authority.description':
    'Asserting that a claim must be true merely because an authoritative or famous figure endorsed it.',
  'debate.studio.fallacy.appeal_to_authority.trap':
    'Halo effect & deference heuristic: transferring expertise across irrelevant domains.',
  'debate.studio.fallacy.slippery_slope.label': 'Slippery Slope',
  'debate.studio.fallacy.slippery_slope.description':
    'Arguing without causal evidence that one initial step will inevitably cascade into catastrophic extremes.',
  'debate.studio.fallacy.slippery_slope.trap':
    'Catastrophizing & chain-reaction bias: conflating conditional probability P(A|B) with absolute certainty.',
  'debate.studio.fallacy.post_hoc_ergo_propter_hoc.label': 'Post Hoc Ergo Propter Hoc',
  'debate.studio.fallacy.post_hoc_ergo_propter_hoc.description':
    'Assuming that because event Y occurred after event X, event X must have caused event Y.',
  'debate.studio.fallacy.post_hoc_ergo_propter_hoc.trap':
    'Narrative fallacy & causal illusion: chronologically ordered events are automatically perceived as cause and effect.',
  'debate.studio.fallacy.equivocation.label': 'Equivocation',
  'debate.studio.fallacy.equivocation.description':
    'Shifting between different meanings of a word or phrase within the same argument.',
  'debate.studio.fallacy.equivocation.trap':
    'Polysemy blindness: assuming a single lexical label always denotes the same underlying referent.',
  'debate.studio.fallacy.red_herring.label': 'Red Herring',
  'debate.studio.fallacy.red_herring.description':
    'Introducing an emotionally charged or tangentially related topic to divert attention from the real issue.',
  'debate.studio.fallacy.red_herring.trap':
    'Salience capture: bright or provocative distractions hijack executive attention.',
  'debate.studio.fallacy.tu_quoque.label': 'Tu Quoque ("You Too")',
  'debate.studio.fallacy.tu_quoque.description':
    'Dismissing an opponent’s argument because their personal behavior or past history contradicts their claim.',
  'debate.studio.fallacy.tu_quoque.trap':
    'Hypocrisy conflation: treating moral inconsistency as logical invalidity.',
  'debate.studio.fallacy.no_true_scotsman.label': 'No True Scotsman',
  'debate.studio.fallacy.no_true_scotsman.description':
    'Modifying the definition of a category in an ad-hoc manner to dismiss an inconvenient counterexample.',
  'debate.studio.fallacy.no_true_scotsman.trap':
    'Ego preservation & confirmation bias: protecting an overgeneralized dogma by moving definition goalposts.',
  'debate.studio.fallacy.hasty_generalization.label': 'Hasty Generalization',
  'debate.studio.fallacy.hasty_generalization.description':
    'Drawing a universal or sweeping conclusion from a tiny, unrepresentative, or anecdotal sample.',
  'debate.studio.fallacy.hasty_generalization.trap':
    'Law of small numbers: overestimating the representative power of personal anecdotal experiences.',
  'debate.studio.tactic.monster_barring.name': 'Monster-Barring',
  'debate.studio.tactic.monster_barring.value':
    'Protects the core intuition, but risks semantic evasion if overused without clarifying definition boundaries.',
  'debate.studio.tactic.exception_incorporation.name': 'Exception-Incorporation',
  'debate.studio.tactic.exception_incorporation.value':
    'High practical value: preserves 95% of the theorem while guarding against proven edge-case failures.',
  'debate.studio.tactic.lemma_incorporation.name': 'Lemma-Incorporation',
  'debate.studio.tactic.lemma_incorporation.value':
    'Peak Lakatosian discovery: transforms refutation into deep structural insight and universal theorem advancement.',
  'debate.studio.subtitle':
    'Socratic Dialectic Arena & Toulmin Argumentation Model (Lakatos Heuristic Lifecycle)',
  'debate.studio.audioToggle': 'Toggle Audio Cues',
  'debate.studio.xp': '{xp} XP',
  'debate.studio.tab.arena': 'Arena Transcript & Fallacy Spotter',
  'debate.studio.tab.toulmin': 'Toulmin Argument HUD & Graph',
  'debate.studio.tab.lakatos': 'Lakatos Socratic Lab',
  'debate.studio.tab.protege': 'Protégé Peer (Alex)',
  'debate.studio.turns': '{count, plural, one {Dialectic Turn (#)} other {Dialectic Turns (#)}}',
  'debate.studio.turnsHint':
    'Select a turn to inspect argumentation warrants and flag logical fallacies',
  'debate.studio.turnNumber': 'Turn #{n}',
  'debate.studio.radar.title': 'Fallacy Spotter Radar',
  'debate.studio.radar.types': '{count, plural, one {# Formal Type} other {# Formal Types}}',
  'debate.studio.radar.identify': 'Identify the logical fallacy embedded in Turn #{n}:',
  'debate.studio.radar.select': 'Select suspected fallacy...',
  'debate.studio.radar.definition': 'Fallacy Definition',
  'debate.studio.radar.trap': 'Trap: {trap}',
  'debate.studio.radar.flag': 'Flag Fallacy & Score (+{xp} XP)',
  'debate.studio.radar.correct': 'Correct Diagnosis!',
  'debate.studio.radar.disputed': 'Diagnosis Disputed',
  'debate.studio.radar.awarded': '(+{xp} XP)',
  'debate.studio.radar.bullseye': 'Bullseye! You identified {label}: {description}',
  'debate.studio.radar.notQuite':
    "Not quite. {label} involves: {description}. Re-examine the speaker's warrant.",
  'debate.studio.toulmin.attachTitle': 'Attach New Toulmin Element',
  'debate.studio.toulmin.ground': 'Grounds (Empirical Evidence)',
  'debate.studio.toulmin.warrant': 'Warrant (Inferential Bridge)',
  'debate.studio.toulmin.backing': 'Backing (Scientific Theory)',
  'debate.studio.toulmin.qualifier': 'Qualifier (Certainty Bounds)',
  'debate.studio.toulmin.rebuttal': 'Rebuttal (Boundary Exception)',
  'debate.studio.toulmin.placeholder': 'Articulate the element text...',
  'debate.studio.toulmin.attach': 'Attach Node',
  'debate.studio.toulmin.refining': 'Refining {type}: ',
  'debate.studio.toulmin.type.claim': 'claim',
  'debate.studio.toulmin.type.ground': 'ground',
  'debate.studio.toulmin.type.warrant': 'warrant',
  'debate.studio.toulmin.type.backing': 'backing',
  'debate.studio.toulmin.type.qualifier': 'qualifier',
  'debate.studio.toulmin.type.rebuttal': 'rebuttal',
  'debate.studio.lakatos.title': 'Imre Lakatos Proofs & Refutations Crucible (1976)',
  'debate.studio.lakatos.intro':
    'When a conjecture faces a counterexample, dogmatic thinkers surrender or dodge. Lakatosian dialecticians systematically refine theorems via',
  'debate.studio.lakatos.or': 'or',
  'debate.studio.lakatos.monster': 'Monster-Barring',
  'debate.studio.lakatos.exception': 'Exception-Incorporation',
  'debate.studio.lakatos.lemma': 'Lemma-Incorporation',
  'debate.studio.lakatos.step1': 'Step {step}: Primitive Conjecture',
  'debate.studio.lakatos.step2': 'Step {step}: The Socratic Refutation (Counterexample)',
  'debate.studio.lakatos.lemmas': 'Implicit Target Lemmas:',
  'debate.studio.lakatos.step3': 'Step {step}: Select Your Dialectical Tactic',
  'debate.studio.lakatos.step4': 'Step {step}: Formulate Your Refined Conjecture',
  'debate.studio.lakatos.placeholder':
    'Provided that... / Except when... / By strict definition of...',
  'debate.studio.lakatos.submit': 'Submit Heuristic Refinement (+XP)',
  'debate.studio.lakatos.score': 'Score: {score}%',
  'debate.studio.lakatos.xp': '+{xp} XP',
  'debate.studio.protege.title': 'Teach Alex (The Protégé Effect, Chase et al. 2009)',
  'debate.studio.protege.blurb':
    'Alex is your curious study partner. When you explain a concept to teach someone else, your own neural consolidation increases by up to 34%.',
  'debate.studio.protege.inquiry': "Alex's Inquiry:",
  'debate.studio.protege.question':
    "Hey! I'm trying to prepare for our dialectics exam on '{title}'. Can you explain the core mechanism and why the opposing side pushes back?",
  'debate.studio.protege.yourExplanation': 'Your Explanation to Alex:',
  'debate.studio.protege.placeholder':
    'Explain clearly in plain English, touching on key concepts...',
  'debate.studio.protege.send': 'Teach Alex',
  'debate.studio.protege.reaction': "Alex's Reaction:",
  'debate.studio.protege.coverage': 'Concept Coverage: {pct}%',
  'debate.studio.protege.missing': 'Unaddressed core ideas: {list}',
  'debate.studio.verdict.title': 'Learner Closing Verdict (Bloom Level 6 Synthesis)',
  'debate.studio.verdict.placeholder':
    "State the conditional synthesis under which each side is right (e.g. 'Thesis holds when..., whereas Antithesis holds unless...')",
  'debate.studio.verdict.evaluate': 'Evaluate Verdict',
  'debate.studio.verdict.bridgeTitle': 'Convert into FSRS Spaced Repetition Cards',
  'debate.studio.verdict.bridge': 'Deck Bridge',
  'debate.studio.verdict.score': 'Epistemic Synthesis Score: {score}/100',
  'debate.studio.verdict.conditional': 'Conditional Synthesis (+20)',
  'debate.studio.verdict.oneSided': 'One-Sided Verdict',
  'debate.studio.verdict.exported':
    '{count, plural, one {Exported # high-yield Toulmin retrieval card to your deck!} other {Exported # high-yield Toulmin retrieval cards to your deck!}}',
  'debate.studio.lakatos.sep': ', ',
  'debate.studio.feedback.verdict.prefix': 'Rule-based check (not AI grading): {parts}',
  'debate.studio.feedback.verdict.ok':
    'Rule-based check (not AI grading): a conditional, well-grounded synthesis.',
  'debate.studio.feedback.verdict.stateConditions':
    'State the conditions under which each side is right ("when…", "if…").',
  'debate.studio.feedback.verdict.considerAlso': 'Consider also: {list}.',
  'debate.studio.feedback.verdict.addJustification': 'Add a sentence of justification.',
  'debate.studio.feedback.protege.understood':
    'Okay, I think I get "{title}" now. Could you give me one concrete example to check myself?',
  'debate.studio.feedback.protege.unsure':
    'Thanks! I\'m still unsure how "{concept}" fits into {title}. Can you explain that part?',
  'debate.studio.feedback.protege.walkThrough':
    "That's a start — can you walk me through it step by step, in a bit more detail?",
  'debate.studio.feedback.lakatos.tooBrief':
    'Your refined formulation is too brief. Articulate how your chosen Lakatosian tactic resolves the counterexample.',
  'debate.studio.feedback.lakatos.lemmaStrong':
    'Masterful Lemma-Incorporation! You identified the implicit lemma and made it an explicit condition in the theorem.',
  'debate.studio.feedback.lakatos.lemmaWeak':
    'Good attempt at Lemma-Incorporation. To maximize rigor, explicitly state which hidden assumption failed.',
  'debate.studio.feedback.lakatos.exceptionStrong':
    'Excellent Exception-Incorporation! You delimited the boundary domain to protect the conjecture from the counterexample.',
  'debate.studio.feedback.lakatos.exceptionWeak':
    'Exception-Incorporation requires explicit boundary syntax (e.g. "except in cases where...").',
  'debate.studio.feedback.lakatos.monsterStrong':
    'Valid Monster-Barring: You refined the conceptual taxonomy to exclude pathological edge cases.',
  'debate.studio.feedback.lakatos.monsterWeak':
    'Monster-Barring requires defining why the counterexample falls outside the legitimate scope of terms.',
  'debate.studio.feedback.lakatos.surrender':
    'Sober epistemic honesty: You conceded the refutation and prepared the ground for a paradigm shift.',
}
