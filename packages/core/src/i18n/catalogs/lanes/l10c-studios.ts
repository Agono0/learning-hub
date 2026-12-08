/**
 * Message keys owned by L10c studios and scaffolding (spec 39 to 46, 48). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'studios.notes.count': '{count} / {max}',
  'studios.notes.left': '{left} characters left',
  'studios.notes.atLimit':
    'Limit reached. A note holds {max} characters, so anything longer is cut.',
  'studios.notes.saving': 'Saving...',
  'studios.spatial.historyFailed':
    'Past attempts could not be loaded. New answers still count in this session.',
  'studios.spatial.saveFailed': 'The last answer was not saved. It still counts in this session.',
  'studios.notes.saved': 'Saved',
  'studios.notes.loading': 'Loading notes...',
  'studios.notes.failed':
    'Could not save. Your text is still here. Check the connection and try again.',
  'studios.notes.tooLong':
    'This note is over {max} characters, so it was not saved. Shorten it and try again.',
  'studios.notes.retry': 'Try again',
  'studios.notes.editFailed': 'The change was not saved. The note is unchanged.',
  'studios.load.banner.title': 'Review page banner',
  'studios.load.banner.intro':
    'Ask the review engine what banner these numbers would show during a review.',
  'studios.load.banner.check': 'Check banner',
  'studios.load.banner.checking': 'Checking...',
  'studios.load.banner.none': 'No banner. The review page stays quiet for these numbers.',
  'studios.load.banner.error': 'The review engine did not answer. Nothing was changed. Try again.',
  'studios.load.banner.worked_example':
    'You have missed several cards in a row. Slow down and study the worked answer before the next one.',
  'studios.load.banner.format_stepdown':
    'This card is taking a lot of editing. Try the multiple-choice or cloze version first.',
  'studios.load.banner.scaffold_hint':
    'This one is taking longer than usual. Use a hint before you commit an answer.',
  'studios.spatial.shepard_metzler_crucible': 'Shepard-Metzler Crucible',
  'studios.spatial.hegarty_kinematics': 'Hegarty Kinematics',
  'studios.spatial.stem_spatial_lab': 'STEM Spatial Lab',
  'studios.spatial.fsrs_spatial_deck': 'FSRS Spatial Deck',
  'studios.spatial.3d_mental_rotation_chiral': '3D Mental Rotation & Chiral Enantiomer Crucible',
  'studios.spatial.roger_shepard_jacqueline_metzler':
    'Roger Shepard & Jacqueline Metzler (1971): Reaction time is a direct linear function of angular disparity (RT = α + β·θ).',
  'studios.spatial.stimulus': 'Stimulus:',
  'studios.spatial.new_disparity_trial': 'New Disparity Trial:',
  'studios.spatial.random_trial': 'Random Trial',
  'studios.spatial.reference_target_figure_a': 'Reference Target Figure (A)',
  'studios.spatial.yaw_y_axis_horizontal': 'Yaw (Y-Axis Horizontal):',
  'studios.spatial.comparison_figure_b': 'Comparison Figure (B)',
  'studios.spatial.test_rotation_angle_yaw': 'Test Rotation Angle (Yaw):',
  'studios.spatial.congruence_vs_chirality_judgment': 'Congruence vs Chirality Judgment',
  'studios.spatial.is_figure_b_congruent':
    'Is Figure B congruent to Figure A through 3D rigid rotation, or is it a non-superimposable mirror enantiomer?',
  'studios.spatial.congruent_so3_rotated': 'Congruent (SO3 Rotated)',
  'studios.spatial.mirror_enantiomer_chiral': 'Mirror Enantiomer (Chiral)',
  'studios.spatial.mary_hegarty_kinematic_simulation': 'Mary Hegarty Kinematic Simulation Engine',
  'studios.spatial.humans_reason_about_mechanical':
    'Humans reason about mechanical machines by piecemeal mental animation: tracing causality link-by-link along the kinematic chain.',
  'studios.spatial.predict_clockwise': 'Predict Clockwise',
  'studios.spatial.kinematic_node': 'Kinematic Node',
  'studios.spatial.coupling_type': 'Coupling Type',
  'studios.spatial.speed_rpm': 'Speed (RPM)',
  'studios.spatial.actual_direction': 'Actual Direction',
  'studios.spatial.your_prediction': 'Your Prediction',
  'studios.spatial.pending': 'Pending',
  'studios.spatial.multidisciplinary_stem_spatial_reasoning':
    'Multidisciplinary STEM Spatial Reasoning Lab',
  'studios.spatial.uttal_et_al_2013':
    'Uttal et al. (2013): Spatial visualization skills transfer powerfully across STEM fields (d ≈ 0.47).',
  'studios.spatial.interactive_orbit_yaw': 'Interactive Orbit (Yaw):',
  'studios.spatial.spatial_verification_questions': 'Spatial Verification Questions:',
  'studios.spatial.rationale': 'Rationale:',
  'studios.spatial.spatial_spaced_repetition_fsrs':
    'Spatial Spaced Repetition (FSRS-6) Retention Deck',
  'studios.spatial.long_term_spatial_consolidation':
    'Long-term spatial consolidation through scheduled model-checking and kinematic flashcards.',
  'studios.spatial.session_progress': 'Session Progress:',
  'studios.spatial.fsrs_cognitive_explanation': 'FSRS Cognitive Explanation:',
  'studios.spatial.rate_mental_retrieval_difficulty': 'Rate Mental Retrieval Difficulty:',
  'studios.spatial.spatial_cognition_telemetry': 'Spatial Cognition Telemetry',
  'studios.spatial.disparity': 'Disparity:',
  'studios.spatial.svi_index': 'SVI Index',
  'studios.spatial.composite_spatial_dexterity': 'Composite spatial dexterity',
  'studios.spatial.rotation_speed': 'Rotation Speed',
  'studios.spatial.shepard_metzler_benchmark': 'Shepard-Metzler benchmark',
  'studios.spatial.kinematics': 'Kinematics',
  'studios.spatial.hegarty_causal_coherence': 'Hegarty causal coherence',
  'studios.spatial.chirality_acc': 'Chirality Acc.',
  'studios.spatial.reflection_vs_rotation': 'Reflection vs rotation',
  'studios.spatial.reaction_time_latency': 'Reaction Time Latency:',
  'studios.spatial.adaptive_spatial_training_focus': 'Adaptive Spatial Training Focus:',
  'studios.dual.visual_schematizer': 'Visual Schematizer',
  'studios.dual.mayer_ctml_audit': 'Mayer CTML Audit',
  'studios.dual.segmented_tour': 'Segmented Tour',
  'studios.dual.domain_schema': 'Domain Schema:',
  'studios.dual.click_any_proposition_to':
    'Click any proposition to highlight its grounding visual imagen on the diagram:',
  'studios.dual.grounded': 'Grounded',
  'studios.dual.visuospatial_imagens_canvas': 'Visuospatial Imagens Canvas',
  'studios.dual.bind_referential_link': 'Bind Referential Link',
  'studios.dual.create_referential_binding': 'Create Referential Binding:',
  'studios.dual.cancel': 'Cancel',
  'studios.dual.confirm_binding': 'Confirm Binding',
  'studios.dual.spatial_contiguity_principle_integrated':
    'Spatial Contiguity Principle: Integrated labels near graphics eliminate split-attention.',
  'studios.dual.mayer_cognitive_theory_of':
    'Mayer Cognitive Theory of Multimedia Learning (CTML) Audit',
  'studios.dual.rigorous_verification_of_the':
    'Rigorous verification of the 12 multimedia learning science principles.',
  'studios.dual.identified_violations': 'Identified Violations',
  'studios.dual.no_ctml_principle_violations':
    'No CTML principle violations detected in active schema!',
  'studios.dual.learning_science_recommendations': 'Learning Science Recommendations',
  'studios.dual.maintain_high_referential_link':
    'Maintain high referential link coupling and keep captions integrated directly inside or adjacent to visual objects to sustain low extraneous load.',
  'studios.dual.learner_paced_segmentation_eliminates':
    'Learner-paced segmentation eliminates temporal split-attention.',
  'studios.dual.paced_segmenting': 'Paced Segmenting',
  'studios.dual.active_operational_phase': 'Active Operational Phase:',
  'studios.dual.previous_step': 'Previous Step',
  'studios.dual.all_process_steps': 'All Process Steps',
  'studios.dual.fsrs_dual_coded_flashcard': 'FSRS Dual-Coded Flashcard Deck',
  'studios.dual.cards_generated_with_initial':
    'Cards generated with initial stability scaled by the Paivio Additive Multiplier.',
  'studios.dual.copy_json': 'Copy JSON',
  'studios.dual.export_to_review_engine': 'Export to Review Engine',
  'studios.dual.front_dual_coded_stimulus': 'Front Dual-Coded Stimulus',
  'studios.dual.back_referential_synthesis': 'Back Referential Synthesis',
  'studios.dual.dual_coding_mayer_ctml': 'Dual-Coding & Mayer CTML HUD',
  'studios.dual.paivio_1971_additive_dual':
    'Paivio (1971) Additive Dual-Channel Model • Mayer (2014) Multimedia Learning',
  'studios.dual.2x_dual_retrieval_paths': '2x Dual Retrieval Paths',
  'studios.dual.paivio_dual_channel_subsystems': 'Paivio Dual-Channel Subsystems',
  'studios.dual.verbal_logogens': 'Verbal (Logogens)',
  'studios.dual.sequential_propositions_mathematical_lemmas':
    'Sequential propositions & mathematical lemmas.',
  'studios.dual.visual_imagens': 'Visual (Imagens)',
  'studios.dual.synchronous_spatial_topology_state':
    'Synchronous spatial topology & state diagrams.',
  'studios.dual.dual_channel_balance_ratio': 'Dual-Channel Balance Ratio:',
  'studios.dual.referential_link_density': 'Referential Link Density:',
  'studios.dual.mayer_ctml_compliance_score': 'Mayer CTML Compliance Score',
  'studios.dual.spatial_contiguity': 'Spatial Contiguity',
  'studios.dual.coherence_purity': 'Coherence Purity',
  'studios.dual.signaling_salience': 'Signaling Salience',
  'studios.dual.segmenting_steps': 'Segmenting Steps',
  'studios.dual.full_compliance_with_mayer':
    'Full compliance with Mayer multimedia learning invariants. Zero split-attention.',
  'studios.repr.multi_representational_fluency_studio': 'Multi-Representational Fluency Studio',
  'studios.repr.ainsworth_deft_lesh_5': 'Ainsworth DeFT · Lesh 5-Mode Model',
  'studios.repr.cross_modal_representational_competence': 'Cross-Modal Representational Competence',
  'studios.repr.bridge_abstract_formalisms_with':
    'Bridge abstract formalisms with executable code, geometric topology, and grounded physical analogies to dismantle the Ainsworth coordination barrier.',
  'studios.repr.1_multi_modal_explorer': '1. Multi-Modal Explorer',
  'studios.repr.ainsworth_complementary_views': 'Ainsworth Complementary Views',
  'studios.repr.2_translation_crucible': '2. Translation Crucible',
  'studios.repr.lesh_cross_modal_isomorphisms': 'Lesh Cross-Modal Isomorphisms',
  'studios.repr.3_fsrs_translation_deck': '3. FSRS Translation Deck',
  'studios.repr.spaced_isomorphism_practice': 'Spaced Isomorphism Practice',
  'studios.repr.shaaron_ainsworth_2006': 'Shaaron Ainsworth (2006)',
  'studios.repr.deft_cognitive_coordination': 'DeFT Cognitive Coordination',
  'studios.repr.primary_modality': 'Primary Modality:',
  'studios.repr.contrast_with': 'Contrast With:',
  'studios.repr.constituent_invariants': 'Constituent Invariants:',
  'studios.repr.cognitive_affordance': 'Cognitive Affordance:',
  'studios.repr.cognitive_limitation': 'Cognitive Limitation:',
  'studios.repr.richard_lesh_1987': 'Richard Lesh (1987)',
  'studios.repr.representational_translation_crucible': 'Representational Translation Crucible',
  'studios.repr.map_structural_components_between':
    'Map structural components between distinct representational modes to eliminate the Ainsworth coordination gap and achieve multi-representational fluency.',
  'studios.repr.back_to_explorer': 'Back to Explorer',
  'studios.repr.view_translation_deck': 'View Translation Deck',
  'studios.repr.ainsworth_structural_translation_isomorphism':
    'Ainsworth Structural Translation Isomorphism:',
  'studios.repr.goldstone_son_2005_concreteness':
    'Goldstone & Son (2005) Concreteness Fading Principle:',
  'studios.repr.fsrs_6_cross_modal': 'FSRS-6 Cross-Modal Bridge',
  'studios.repr.multi_representational_translation_flashcards':
    'Multi-Representational Translation Flashcards',
  'studios.repr.retain_isomorphic_mappings_and':
    'Retain isomorphic mappings and DeFT cognitive links across representations in long-term memory using FSRS-6 spaced retrieval.',
  'studios.repr.translation_query': 'Translation Query:',
  'studios.repr.isomorphic_target': 'Isomorphic Target:',
  'studios.repr.deft_rule': 'DeFT Rule:',
  'studios.repr.ainsworth_deft_lesh_model': 'Ainsworth DeFT · Lesh Model',
  'studios.repr.fluency_index': 'Fluency Index',
  'studios.repr.composite_of_accuracy_modality':
    'Composite of accuracy, modality diversity, and translation coherence.',
  'studios.repr.coordination_gap': 'Coordination Gap',
  'studios.repr.friction_or_disorientation_when':
    'Friction or disorientation when coordinating between representations.',
  'studios.repr.cross_modal_coherence': 'Cross-Modal Coherence',
  'studios.repr.speed_and_consistency_of':
    'Speed and consistency of structural mapping across paired representations.',
  'studios.repr.high_translation_friction': 'High Translation Friction',

  'studios.spatial.action_0': 'Reset Sequence',
  'studios.spatial.action_1': 'Spatial cognition studio navigation tabs',
  'studios.dual.action_0': 'Copied Dual-Coded JSON to clipboard!',
  'studios.dual.action_1': 'Could not export the cards. Try again.',
  'studios.dual.action_2': 'Verbal Logogens',
  'studios.dual.action_3': 'Next Step',
  'studios.dual.action_4': 'Mayer (2014) Validated',
  'studios.repr.action_0': 'Representational Fluency HUD',
  'studios.repr.action_1': 'Test Translations',
  'studios.repr.action_2': 'Next Problem',
  'studios.repr.action_3': 'Deck Copied!',
  'studios.repr.action_4': 'Copy Cards',
  'studios.repr.action_5': 'Added to My Deck',
  'studios.repr.action_6': 'Could not add, retry',
  'studios.repr.action_7': 'Add to My Deck',
  'studios.repr.action_8': 'Saving...',
  'studios.repr.action_9': 'Single Modality View',
  'studios.repr.action_10': 'Side-by-Side Dual View',

  'studios.chrome.label_0': 'Piecemeal 2D Rotator',
  'studios.chrome.label_1': 'Constrained 3D Animator',
  'studios.chrome.label_2': 'Holistic Spatial Synthesizer',
  'studios.chrome.label_3': 'Master Spatial Modeler',
  'studios.chrome.label_4':
    'High cognitive load on depth disparity; relies on sequential 2D slices',
  'studios.chrome.label_5':
    'Rotates 3D frames with moderate speed; susceptible to chirality inversions',
  'studios.chrome.label_6': 'Simulates continuous 3D rotations and multi-step kinematic chains',
  'studios.chrome.label_7': 'Seamless coordinate frame switching and rapid mental SO(3) invariance',
  'studios.chrome.label_8': 'Optimally Dual-Coded',
  'studios.chrome.label_9': 'Partially Dual-Coded',
  'studios.chrome.label_10': 'Purely Verbal (High Load)',
  'studios.chrome.label_11': 'Purely Visual (Unanchored)',
  'studios.chrome.label_12':
    'Balanced verbal & pictorial codes with dense referential bindings. Maximum additive retention.',
  'studios.chrome.label_13':
    'Both channels active, but referential density or balance can be improved.',
  'studios.chrome.label_14':
    'Unanchored text with zero visuospatial support. High cognitive load risk.',
  'studios.chrome.label_15': 'Diagrammatic elements without semantic proposition anchors.',
  'studios.chrome.label_16': 'Symbolic / Formal',
  'studios.chrome.label_17': 'Equations',
  'studios.chrome.label_18': 'Computational / Code',
  'studios.chrome.label_19': 'Algorithm',
  'studios.chrome.label_20': 'Geometric / Visual',
  'studios.chrome.label_21': 'Geometry',
  'studios.chrome.label_22': 'Concrete / Physical',
  'studios.chrome.label_23': 'Analogy',
  'studios.chrome.label_24': 'Verbal / Narrative',
  'studios.chrome.label_25': 'Story',
  'studios.spatial.historyLoading': 'Loading practice history...',
  'studios.spatial.historyEmpty': 'No saved attempts yet. Answer a rotation trial to begin.',
  'studios.spatial.historyCount': 'Practice history: {count} attempts',
  'studios.dual.empty': 'No schemata available. Add a schema to begin.',
  'studios.dual.exportPending': 'Exporting cards...',
  'studios.dual.exportSuccess': 'Exported {count} dual-coded cards to review engine!',
  'studios.dual.cardsCount':
    'FSRS Cards ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'studios.dual.logogenCount':
    'Verbal Logogens ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'studios.dual.tourStep': 'Segmented Process Tour (Step {step} of {total})',
  'studios.dual.selectStep': 'Go to step {step}',
  'studios.repr.saveFailed': 'Could not add the cards. Your practice is unchanged. Try again.',
  'studios.repr.tier.unimodal_novice': 'UNIMODAL NOVICE',
  'studios.repr.tier.bimodal_translator': 'BIMODAL TRANSLATOR',
  'studios.repr.tier.multimodal_integrator': 'MULTIMODAL INTEGRATOR',
  'studios.repr.tier.polymath_fluent': 'POLYMATH FLUENT',
  'studios.repr.exploredCount': '{count}/5 Modalities Explored',
  'studios.repr.latencyLabel': 'Avg Translation Latency:',
  'studios.repr.solvedLabel': 'Translation Challenges Solved:',
  'studios.repr.cardsCount': '{count} Cards',
  'studios.repr.coreInvariant': 'Core Invariant:',
  'studios.repr.sourceElement': 'Source Element:',
  'studios.repr.concretenessStep': 'Concreteness Step:',
  'studios.spatial.fastRotation': 'Fast Mental Rotation (+{ms} ms lead)',
  'studios.spatial.slowRotation': 'Piecemeal latency overhead (+{ms} ms)',

  // ---- Cognitive load studio ----
  'studios.clt.tabsLabel': 'Cognitive Load Studio Tabs',
  'studios.clt.tabFlow': 'Real-Time Flow Balancer',
  'studios.clt.tabPaas': 'Paas 2D Efficiency & Arousal',
  'studios.clt.tabScaffold': 'Sweller Scaffolding Crucible',
  'studios.clt.tabFsrs': 'FSRS Cognitive Modulation',
  'studios.clt.fadingStrategyLabel': 'Strategy:',
  'studios.clt.fadingStrategyBackward': 'Fade the last step',
  'studios.clt.fadingStrategyForward': 'Fade the first step',
  'studios.clt.benchmarkDomain': 'Curricular Benchmark Domain',
  'studios.clt.telemetryTitle': 'Live Retrieval Telemetry & Cognitive Friction Sliders',
  'studios.clt.profiles': 'Profiles:',
  'studios.clt.zoneOptimal': 'Optimal Flow',
  'studios.clt.zoneOverload': 'Severe Overload',
  'studios.clt.latency': 'Response Latency:',
  'studios.clt.latencyInstant': 'Instant (0.4s)',
  'studios.clt.latencyStall': 'Stall (>15s)',
  'studios.clt.jitter': 'Hesitation Jitter (SD):',
  'studios.clt.jitterRhythmic': 'Rhythmic (0ms)',
  'studios.clt.jitterPause': 'Severe Pause (600ms)',
  'studios.clt.churn': 'Edit Churn (Backspaces):',
  'studios.clt.churnClean': 'Clean (0)',
  'studios.clt.churnHigh': 'High Churn (12)',
  'studios.clt.errorBurst': 'Recent Error Burst:',
  'studios.clt.errorBurstHigh': '5 Consecutive Errors',
  'studios.clt.priorMastery': 'Learner Prior Mastery:',
  'studios.clt.masteryNovice': 'Novice (10%)',
  'studios.clt.masteryExpert': 'Expert (100%)',
  'studios.clt.taskChallenge': 'Target Task Challenge:',
  'studios.clt.challengeTrivial': 'Trivial (10%)',
  'studios.clt.challengeHigh': 'High Challenge (100%)',
  'studios.clt.synthesisTitle': 'Diagnostic Telemetry Synthesis & Recommendations',
  'studios.clt.synthesisBalanced':
    "Telemetry signals indicate balanced working memory allocation within Cowan's 4-chunk capacity.",
  'studios.clt.flowTitle': 'Csikszentmihalyi Flow Corridor',
  'studios.clt.flowDesc':
    'Balance between task challenge and retrieval skill. The channel corridor demands a ratio near 1.0 (±15%).',
  'studios.clt.currentZone': 'Current Zone:',
  'studios.clt.ratio': 'Challenge/Skill Ratio:',
  'studios.clt.coherence': 'Corridor Coherence:',
  'studios.clt.coherenceLabel': 'Corridor Coherence',
  'studios.clt.guidance': 'Pedagogical Guidance:',
  'studios.clt.intervention': 'Prescribed Micro-Intervention',
  'studios.clt.paasTitle': 'Paas 2D Cognitive Efficiency Matrix',
  'studios.clt.paasDesc':
    'Calculates instructional efficiency E = (z(Performance) - z(Mental Effort)) / √2 comparing standardized performance against subjective mental effort (Paas & Van Merriënboer 1993).',
  'studios.clt.paasEffort': 'Paas Subjective Mental Effort (1-9):',
  'studios.clt.paasEffortLow': '1: Very Low Effort',
  'studios.clt.paasEffortHigh': '9: Extreme Overload',
  'studios.clt.q1Title': 'Quadrant 1: High Efficiency',
  'studios.clt.q1Desc': 'High performance with low mental effort. Automated schema processing.',
  'studios.clt.q2Title': 'Quadrant 2: Balanced Effort',
  'studios.clt.q2Desc': 'Mental effort proportionally corresponds to achieved recall accuracy.',
  'studios.clt.q3Title': 'Quadrant 3: Low Efficiency',
  'studios.clt.q3Desc': 'Elevated cognitive friction relative to achieved recall precision.',
  'studios.clt.q4Title': 'Quadrant 4: Critical Thrashing',
  'studios.clt.q4Desc':
    'Severe cognitive overload. Extreme mental expenditure with zero recall gain.',
  'studios.clt.clinical': 'Clinical Interpretation:',
  'studios.clt.yerkesTitle': 'Yerkes-Dodson (1908) Inverted-U Arousal Law',
  'studios.clt.yerkesDesc':
    'Performance increases with physiological/cognitive arousal up to an optimal peak, after which further arousal causes catastrophic performance degradation. Complex tasks require lower arousal targets than simple tasks.',
  'studios.clt.arousalCurrent': 'Current Cognitive Arousal:',
  'studios.clt.arousalCurrentLabel': 'Current Cognitive Arousal',
  'studios.clt.arousalTarget': 'Optimal Target for Task:',
  'studios.clt.arousalTargetLabel': 'Optimal Target for Task',
  'studios.clt.arousalRegions': 'Inverted-U Regions:',
  'studios.clt.arousalUnder': 'Under-aroused (Boredom)',
  'studios.clt.arousalPeak': 'Optimal Peak (Flow)',
  'studios.clt.arousalOver': 'Over-aroused (Panic)',
  'studios.clt.scaffoldTitle':
    'Pollock, Chandler & Sweller (2002) Isolated-Elements Scaffolding Continuum',
  'studios.clt.scaffoldDesc':
    'Reduces intrinsic cognitive load by staging element interactivity into 3 distinct pedagogical phases.',
  'studios.clt.interactivity': 'Element Interactivity:',
  'studios.clt.wmChunks': 'Target WM Chunks:',
  'studios.clt.instruction': 'Instruction & Subgoal Guidance:',
  'studios.clt.problemPrompt': 'Curricular Problem Prompt:',
  'studios.clt.answerLabel': 'Your Conceptual Answer / Derivation:',
  'studios.clt.answerPlaceholder': 'Formulate your derivation here to test active retrieval...',
  'studios.clt.verify': 'Verify Retrieval Schema',
  'studios.clt.nextPhase': 'Next Phase',
  'studios.clt.solutionKey': 'Verified Solution Key & Automated Schema:',
  'studios.clt.fsrsTitle': 'FSRS-6 Dynamic Spaced Repetition Modulation Bridge',
  'studios.clt.fsrsDesc':
    'Standard spaced repetition models (SM-2, Anki) assume static difficulty. Learning HUB dynamically shifts FSRS stability multipliers and difficulty offsets in real-time based on telemetry-detected cognitive load and instructional efficiency.',
  'studios.clt.stability': 'Stability Multiplier (S)',
  'studios.clt.stabilityBoosted':
    'Boosted: Optimal flow and high efficiency accelerate memory durability.',
  'studios.clt.difficultyDelta': 'Difficulty Delta (ΔD)',
  'studios.clt.difficultyDesc':
    'Dynamic difficulty adaptation on the 1-10 FSRS scale. Prevents premature interval expansion on concepts with high element interactivity.',
  'studios.clt.nextInterval': 'Recommended Next Interval',
  'studios.clt.nextIntervalBaseline': '(vs 4.0d baseline)',
  'studios.clt.intervalNote':
    'Adjusted for Cowan working memory headroom and keyboard hesitation variance.',
  'studios.clt.simTitle': 'Simulated FSRS Flashcard Review with Cognitive Modulation',
  'studios.clt.scheduleProjection':
    'The intervals this scenario would schedule, not a grading control.',
  // ---- Prototype & exemplar categorization studio ----
  'studios.proto.empty':
    'Nothing submitted yet — rate at least three items in Phase 2 and classify a few in Phase 3, then run the evaluation.',
  'studios.proto.evaluateFailed':
    'Evaluation failed — the local engine fallback also errored. Check the console and try again.',
  'studios.proto.insightLocked':
    'Run the evaluation (Phase 3 button or the header action) to unlock the model comparison, diagnostic items and telemetry.',
  'studios.proto.mapFailed': 'Map scaling failed — try again.',
  'studios.proto.planFailed':
    'Trial planning failed — try again, or classify the transfer items directly in Phase 3.',
  'studios.proto.scheduleFailed':
    'Schedule planning failed — try again, or keep practicing the frontier block above.',
  'studios.proto.cardsIntro':
    'Four cards — one per core phenomenon (typicality gradient, prototype abstraction, exemplar exceptions, attention strategy) — with stability scaled by your CRI.',
  'studios.proto.cardsFailed':
    'Card synthesis failed — run the evaluation first, then try generating again.',
  'studios.proto.diagnosticsIntro':
    'Three comparisons the engine can make from this round: the typicality the category probabilities predict, which representation fits your choices better, and whether a verbal rule or gradual procedural learning carried the session.',
  'studios.proto.diagnosticsEmpty': 'Run the evaluation to build the diagnostics for this round.',
  'studios.proto.prototypeVsExemplar': 'Prototype vs exemplar (AIC)',
  'studios.proto.classifyToCompare':
    'Classify at least one item to compare the two representations.',
  'studios.proto.verbalVsProcedural': 'Verbal vs procedural system',
  'studios.proto.classifyToEvaluate': 'Classify at least one item to evaluate the two systems.',
  'studios.proto.mapNoTestItems': 'This set has no test items to place.',
  'studios.proto.historyLoadFailed':
    'Could not load your session history — check the connection and try reopening the studio.',
  'studios.proto.historyEmpty':
    'Complete an evaluation above — each finished session is saved here with its metrics. A session is a completed event: start new rather than resuming.',
  'studios.proto.phasesLabel': 'Categorization studio phases',
  'studios.proto.rateTitle': 'Typicality Ratings (Rosch 1975 scale)',
  'studios.proto.classifyTitle': 'Classification Trials (old + transfer)',
  'studios.proto.mapTitle': 'Category map',
  'studios.proto.planTitle': 'Diagnostic Trial Planner',
  'studios.proto.deckTitle': 'FSRS Review Deck',
  'studios.proto.diagnosticsTitle': 'Model diagnostics',
  'studios.proto.historyEmptyTitle': 'No sessions recorded yet',
  'studios.proto.analyzing': 'Analyzing…',
  'studios.proto.submitAnalyze': 'Submit & Analyze',
  'studios.proto.scaling': 'Scaling…',
  'studios.proto.buildMap': 'Build map',
  'studios.proto.planning': 'Planning…',
  'studios.proto.planSix': 'Plan 6 Trials',
  'studios.proto.planSchedule': 'Plan Schedule',
  'studios.proto.saveSaving': 'Saving…',
  'studios.proto.saveSaved': 'saved',
  'studios.proto.saveNotSaved': 'not saved',

  // ---- Information-gap studio ----
  'studios.igap.clueNote':
    'Each revealed clue sharpens the information gap and stimulates anticipatory dopamine release.',
  'studios.igap.clueHidden':
    'Clue hidden. Click "Reveal Clue" to uncover empirical evidence narrowing the gap.',
  'studios.igap.selectHypothesis':
    'Select the theoretical hypothesis that resolves the paradox without violating structural physical laws.',
  'studios.igap.resetSession': 'Reset session',
  'studios.igap.flashcardsNote':
    'Curiosity-primed flashcards engineered with stability multiplier S₀ based on Kang et al. (2009).',
  'studios.igap.berlyne':
    'Berlyne (1960) established that exploratory epistemic curiosity is triggered by perceived structural properties of stimuli.',
  'studios.igap.schemaMismatch':
    'Mismatch between prior conceptual schemas and empirical observation (e.g., delayed-choice interference vs which-way path measurement).',
  'studios.igap.disconfirmation':
    'Direct disconfirmation of an explicit expectation, generating sudden cognitive arousal and involuntary attentional capture.',
  'studios.igap.nonlinearDensity':
    'High density of non-linear interconnections requiring systematic schema decomposition (e.g. antagonistic pleiotropy).',
  'studios.igap.competingHypotheses':
    'Equally plausible competing hypotheses with incomplete evidence (e.g. Fermi Paradox and Great Filter placement).',
  'studios.igap.unprecedentedStimuli':
    'Encounter with completely unprecedented stimuli that do not fit existing memory taxonomies.',
  'studios.igap.fmriIntro': 'fMRI discoveries published in',
  'studios.igap.fmriQuote':
    'revealing how epistemic curiosity acts as "the wick in the candle of learning."',
  'studios.igap.striatum':
    'When a learner recognizes an information gap, the bilateral dorsal striatum (caudate nucleus and putamen) lights up, firing anticipatory dopamine even before the answer is provided.',
  'studios.igap.fidelity': '85% higher fidelity',
  'studios.igap.recallSuffix': ', even on surprise delayed recall tests 2 weeks later.',
  'studios.igap.dopamineWash':
    'Remarkably, the dopamine wash boosts memory not only for the answer to the paradox, but for completely unrelated incidental material presented during the arousal window.',

  // ---- Collaborative scripts studio ----
  'studios.cscri.intro':
    'Unscripted collaboration frequently degrades into superficial consensus or parallel individualism. This studio implements an external CSCL script structured across 4 phases: individual cognitive formulation, transactive reciprocal dialogue using Alison King question stems, dialectical invariant synthesis, and independent consolidation.',
  'studios.cscri.formulateHint':
    'Formulate your initial hypothesis before entering peer discourse. Individual framing prevents premature conformity and provides the cognitive anchor for transactive critique.',
  'studios.cscri.synthesizeHint':
    'Synthesize an overarching conceptual model that explains how both competing mechanisms operate without contradiction. Inspect the target invariants below for theoretical inspiration.',
  'studios.cscri.internalizationHint':
    'Internalization Verification (Vygotsky 1978): Demonstrate that the collaborative interaction has transitioned into your internal cognitive schema by applying the synthesized invariant to a novel domain.',
  'studios.cscri.transferSubmitted': 'Transfer solution submitted. Ready for FSRS card synthesis.',
  'studios.cscri.deckNote':
    'Generates spaced repetition cards with stability parameters scaled by the Collaborative Epistemic Index (CEI).',
  'studios.cscri.initialLabel': 'Initial Position Hypothesis',
  'studios.cscri.partnerPlaceholder':
    "Address partner's reasoning directly (e.g. 'Because you argued X, consider Y...')",
  'studios.cscri.initialPlaceholder': 'State your initial mechanistic stance...',
  'studios.cscri.jointLabel': 'Joint Invariant Reconciliation',
  'studios.cscri.jointPlaceholder':
    'Formulate the integrated rule coordinating both opposing forces...',
  'studios.cscri.transferLabel': 'Transfer Application Solution',
  'studios.cscri.transferPlaceholder': 'Explain the transfer application in your own words...',

  // ---- Complex-problem-solving and self-regulated-learning studios ----
  'studios.cps.title': 'Dietrich Dörner Complex Problem Solving (CPS) Micro-World Studio',
  'studios.cps.groundingOpen': 'Grounded in Dörner ({year}',
  'studios.cps.groundingRest':
    ') and Jens Rasmussen (1983 SRK framework). Manage complex dynamic systems with delayed non-linear side effects, avoiding ballistic action, thematic vagabonding, and repair-service traps.',
  'studios.cps.remediation': 'Dörner Remediation Principle:',
  'studios.cps.params':
    'Observable parameters monitored across decision cycles. Breaching critical bounds triggers immediate systemic collapse.',
  'studios.cps.interventions':
    'Interventions have direct primary impacts and trigger delayed second-order side effects that cascade across subsequent cycles.',
  'studios.cps.noCascades':
    'No delayed cascades currently queued. Future policy side-effects will appear here.',
  'studios.cps.advanceHint':
    'Advance a decision cycle to inspect execution and delayed cascade resolution.',
  'studios.cps.deckTitle': 'Dörner Practice Deck (FSRS-6)',
  'studios.cps.deckNote':
    'Converts micro-world failures and systemic insights into calibrated FSRS spaced repetition cards.',
  'studios.srl.weiner':
    'Weiner (1985, 1986): Causal attribution determines subsequent self-efficacy, affective persistence, and adaptive strategy revision.',
  'studios.srl.copes': 'Self-Evaluation against COPES Standard:',
  'studios.srl.attribution': 'Select Your Causal Attribution for Session Impasses:',
  'studios.srl.adaptive': 'Adaptive Strategic Inference for Next Learning Cycle (Zimmerman 2002):',
  'studios.srl.prompts':
    'Metacognitive regulatory prompts to consolidate closed-loop self-regulation into automatic habits.',
  'studios.srl.resetSession': 'Reset session',
  'studios.srl.proximalPlaceholder':
    'Formulate a specific, measurable proximal target for this study session...',
  'studios.srl.adaptationPlaceholder':
    'Detail the exact tactical adaptation you will apply in the next Forethought phase...',

  // ---- Universal ingest and share wizard ----
  'studios.ingest.formatLabel': 'Source format',
  'studios.ingest.titleLabel': 'Source Title',
  'studios.ingest.titlePlaceholder': 'e.g. CS229 Lecture 1',
  'studios.ingest.youtubeLabel': 'YouTube Video URL (optional)',
  'studios.ingest.youtubePlaceholder': 'https://youtube.com/watch?v=...',
  'studios.ingest.youtubeHint': 'Deep-links flashcards directly to video timestamp.',
  'studios.ingest.fileNameLabel': 'File Name',
  'studios.ingest.fileNamePlaceholder': 'e.g. algorithms.ts',
  'studios.ingest.fileNameHint': 'Sets language syntax highlighting and cloze tags.',
  'studios.ingest.tagsLabel': 'Custom Subject Tags',
  'studios.ingest.tagsHint': 'Comma-separated tags for generated cards.',
  'studios.ingest.tagsPlaceholder': 'biology, cells, exam2',
  'studios.ingest.tagsFieldLabel': 'Tags',
  'studios.ingest.previewHeading': 'Generated Card Preview',
  'studios.ingest.ingestFailed': 'Ingestion Failed',
  'studios.ingest.deckLabel': 'Target Deck',
  'studios.ingest.deckPlaceholder': 'ingest, lecture1',
  'studios.ingest.saved': 'Flashcards Successfully Saved',
  'studios.ingest.saveFailed': 'Save Failed',
  'studios.ingest.editCard': 'Edit Card',
  'studios.ingest.removeCard': 'Remove Card',
  'studios.ingest.cardFront': 'Question / Front',
  'studios.ingest.cardBack': 'Answer / Back',
  'studios.ingest.selectAll': 'Select All',
  'studios.ingest.deselectAll': 'Deselect All',
  'studios.ingest.noDecks': 'No decks found',
  'studios.ingest.extract': 'Extract cards',
  'studios.ingest.minLength': 'Extraction needs at least ten characters.',
  'studios.ingest.sourceHeading': 'Source details and raw input',
  'studios.ingest.loadSample': 'Load sample material',
  'studios.ingest.format.youtube': 'Video transcript',
  'studios.ingest.format.pdf': 'Paper / LaTeX',
  'studios.ingest.format.code': 'Source code',
  'studios.ingest.format.notes': 'Markdown notes',
  'studios.ingest.input.youtube': 'Video transcript (VTT, SRT or timestamped cues)',
  'studios.ingest.input.pdf': 'Paper text (definitions, theorems, LaTeX equations)',
  'studios.ingest.input.code': 'Source code (functions, interfaces, classes)',
  'studios.ingest.input.notes': 'Markdown notes (headings, Q&A blocks, bold definitions, clozes)',
  'studios.ingest.save':
    '{count, plural, one {Save # card to the deck} other {Save # cards to the deck}}',
  'studios.ingest.savedTo':
    '{count, plural, one {Saved # card to {deck}.} other {Saved # cards to {deck}.}}',
  'studios.ingest.selectedDeck': 'the selected deck',
  'studios.share.intro':
    'Pick the deck to share. Subscribers get a copy they can study, and your later updates reach them without touching their notes, progress or schedule.',
  'studios.share.whoCanJoin': 'Who can join',
  'studios.share.anyone': 'Anyone with the link',
  'studios.share.anyoneNote':
    'Good for a class or a public deck. You can still stop hosting it later.',
  'studios.share.inviteOnly': 'Invite only',
  'studios.share.inviteNote':
    'This hub checks every invite and refuses anyone without a live one. You can revoke a link at any time.',
  'studios.share.inviteLinks': 'Invite links',
  'studios.share.versionNote':
    'When the deck changes, publish the next version from Hosting. Subscribers see it the next time they check.',
  'studios.share.another': 'Share another deck',
  'studios.share.title': 'Share study materials',
  'studios.share.publishSteps': 'Publish steps',
  'studios.share.handleLabel': 'Your public handle',
  'studios.share.handleHint':
    'A nickname subscribers see. Never your real name unless you type it.',
  'studios.share.descriptionLabel': 'Description (optional)',
  'studios.share.descriptionHint': 'Used in the share link. Changing it later means a new link.',
  'studios.share.changelogLabel': 'Changelog for version 1 (optional)',
  'studios.share.changelogPlaceholder': 'Initial publication',

  // ---- Quick HUD ----
  'studios.quickhud.checking': 'Checking due cards…',
  'studios.quickhud.pressSpace': 'Press Space to reveal answer',
  'studios.quickhud.allCaughtUp': 'All caught up!',
  'studios.quickhud.noneDue': 'No cards due for micro-review right now.',
  'studios.quickhud.savedToInbox': 'Saved to Learning HUB inbox!',
  'studios.quickhud.escToClose': 'Esc to close',
  'studios.quickhud.closeLabel': 'Close quick HUD',
  'studios.quickhud.capturePlaceholder': 'Capture quick thought, note, or fact…',
  'studios.quickhud.sourcePlaceholder': 'Source URL (optional)',
  'studios.quickhud.searchPlaceholder': 'Search cards by meaning or concept…',

  // ---- Onboarding wizard ----
  'studios.onboarding.skip': 'Skip setup',
  'studios.onboarding.intro':
    'Tell the app how you learn — the scheduler, daily quests, and focus blocks tune themselves around your answer. Everything stays editable in Settings.',
  'studios.onboarding.courses':
    'Pick optional starter courses so you can try lessons, exercises, and FSRS flashcards right away (100% offline, removable anytime).',
  'studios.onboarding.quotes': '70+ curated study quotes',
  'studios.onboarding.memoryTables': 'Major/PAO memory tables',
  'studios.onboarding.bringContent': 'Already have content? Bring it in.',
  'studios.onboarding.aiOptional': 'AI is optional (Manual Mode + Free Tiers built in)',
  'studios.onboarding.searchAll':
    'Search instantly across all notes, cards, lessons, highlights, and pages.',
  'studios.onboarding.firstReview': 'Your first review is waiting',
  'studios.onboarding.flashcardReview': 'flashcard review',
  'studios.onboarding.welcome': 'Welcome to Learning HUB',
  'studios.onboarding.profileLabel': 'How to set your profile',

  'studios.quickhud.hintNoModel':
    'Semantic model unavailable on this device — build the index from Settings.',
  'studios.quickhud.hintFailed': 'Embedding failed — try again.,',

  // ---- Hosting panel ----
  'studios.hosting.loading': 'Loading hosted channels…',
  'studios.hosting.none':
    'Nothing is hosted here yet. Publish a deck from Share and it appears here, with its link, invite links and update controls.',
  'studios.hosting.publishUpdate': 'Publish update',
  'studios.hosting.stop': 'Stop hosting',
  'studios.hosting.noProposals': 'No proposals yet.',
  'studios.hosting.noAnalytics': 'No analytics yet.',
  'studios.hosting.changedPlaceholder': 'What changed?',
  'studios.hosting.noteLabel': 'Note for subscribers (optional, one line)',
  'studios.hosting.noteHint':
    'Up to 140 characters, no links. It shows in their update log above the counts.',
  'studios.hosting.notePlaceholder': 'Fixed twelve typos in the Spanish deck',
  'studios.dualCoding.text.aria': 'Text to analyze for dual-coding viability',
  'studios.igap.header.title': 'Epistemic Curiosity & Information Gap Studio',
  'studios.igap.header.citations':
    'George Loewenstein (1994) • Daniel Berlyne (1960) • Min Jeong Kang et al. (2009 Neuron)',
  'studios.igap.header.suite': 'Paradox Suite:',
  'studios.igap.tab.clues': 'Paradox Hook & Clues ({revealed}/{total})',
  'studios.igap.tab.audit': 'Collative Variables & Dopamine',
  'studios.igap.tab.deck': 'FSRS Curiosity Deck ({count})',
  'studios.igap.hook.kicker': 'Loewenstein Epistemic Deprivation Hook',
  'studios.igap.hook.title': 'The Paradox Hook:',
  'studios.igap.hook.trap': 'Initial Folk Intuition Trap (The Cognitive Bias):',
  'studios.igap.hook.question': 'The Core Information Gap Question:',
  'studios.igap.clues.title': 'Progressive Clue Disclosures ({revealed}/{total} Disclosed)',
  'studios.igap.clues.revealNext': 'Reveal Next Clue',
  'studios.igap.clues.revealed': 'Revealed',
  'studios.igap.clues.locked': 'Locked',
  'studios.igap.clues.reveal': 'Reveal Clue',
  'studios.igap.clues.fact': 'Revealed Scientific Fact:',
  'studios.igap.clues.dissonance': 'Cognitive Dissonance Spike:',
  'studios.igap.crucible.title': 'Epistemic Incongruity Resolution Crucible',
  'studios.igap.crucible.question': 'Core Deprivation Question:',
  'studios.igap.crucible.choose': 'Choose Your Resolution Hypothesis:',
  'studios.igap.crucible.satiated': 'Epistemic Satiation Achieved',
  'studios.igap.crucible.suboptimal': 'Sub-Optimal Mental Model',
  'studios.igap.crucible.score': 'Closure Score: {score}%',
  'studios.igap.crucible.shift': 'Conceptual Shift: {shift}',
  'studios.igap.crucible.comprehensive': 'Comprehensive Scientific Closure:',
  'studios.igap.crucible.invariant': 'Target Invariant Insight: {insight}',
  'studios.igap.berlyne.title': 'Daniel Berlyne’s 5 Collative Variables',
  'studios.igap.berlyne.incongruity': '1. Incongruity (Current Focus):',
  'studios.igap.berlyne.surprise': '2. Surprise:',
  'studios.igap.berlyne.complexity': '3. Complexity:',
  'studios.igap.berlyne.ambiguity': '4. Ambiguity:',
  'studios.igap.berlyne.novelty': '5. Novelty:',
  'studios.igap.berlyne.active': 'Active',
  'studios.igap.kang.title': 'Kang et al. (2009) Dopaminergic Striatum Model',
  'studios.igap.kang.phase1': '1. Anticipatory Deprivation Phase:',
  'studios.igap.kang.phase2': '2. Hippocampal Memory Facilitation:',
  'studios.igap.kang.phase3': '3. Incidental Knowledge Priming:',
  'studios.igap.kang.factor': 'Current Facilitation Factor: {factor}x baseline stability.',
  'studios.igap.deck.copy': 'Copy Deck JSON',
  'studios.igap.deck.multiplier': 'S₀ Multiplier: {factor}x',
  'studios.igap.deck.front': 'Information Gap Front Prompt:',
  'studios.igap.deck.insight': 'Resolution Insight:',
  'studios.igap.deck.trap': 'Initial Folk Intuition Trap:',
  'studios.igap.deck.quoted': '"{insight}"',
}

