/**
 * The single navigation model. Every navigation surface (desktop sidebar,
 * tablet rail, phone tab bar + "More" sheet) renders from this list, so a new
 * page shows up everywhere — Windows, Android, browser — by adding one entry.
 */
import {
  Activity,
  Anchor,
  BarChart3,
  BellRing,
  BookOpen,
  Bot,
  Box,
  Boxes,
  Brain,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  Columns3,
  Command,
  Compass,
  Cpu,
  DatabaseBackup,
  Dumbbell,
  Eye,
  FileCheck,
  FileDown,
  FileWarning,
  Flame,
  FlaskConical,
  FolderKanban,
  Gauge,
  GitBranch,
  GitCompare,
  GitFork,
  GitGraph,
  GitMerge,
  Globe,
  Globe2,
  GraduationCap,
  Headphones,
  HeartPulse,
  Images,
  Import,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  LifeBuoy,
  Lightbulb,
  ListFilter,
  ListOrdered,
  ListTodo,
  LockKeyhole,
  Map,
  MapPin,
  MessageCircleQuestion,
  MessageSquare,
  Mic,
  MonitorSmartphone,
  Moon,
  Network,
  NotebookPen,
  Package,
  PenTool,
  Quote,
  Radar,
  Radio,
  RefreshCw,
  Repeat,
  Repeat2,
  Route,
  Scale,
  ScrollText,
  Search as SearchIcon,
  ServerCog,
  Settings,
  Shapes,
  Share2,
  ShieldCheck,
  ShieldOff,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Split,
  Swords,
  Tags as TagsIcon,
  Target,
  Telescope,
  Timer,
  Trash2,
  Trophy,
  UserCog,
  Upload,
  Users,
  Workflow,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { destinationVisible } from '@learning-hub/core/workspace/capabilities'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /**
   * Offered only when the screen behind it can resolve what it needs for this viewer. Every
   * destination whose routes refuse a member session is marked: `GET /api/workspaces` is owner-only
   * (`src/lib/auth.ts`), `/api/operator/actions` refuses a member outright (`actor_not_owner`), and
   * the rest were found by driving all 359 endpoints these destinations call with a real editor
   * session (#6794). For anyone else the entry opens a screen whose every read refuses. See
   * {@link navForViewer}.
   */
  ownerOnly?: boolean
  /**
   * The workspace capability the screen behind this entry reads, when it reads one. Set from
   * `NAV_DESTINATION_CAPABILITIES` in core, the same table the admin console gates on, so the nav
   * and the screen cannot disagree about who may open it.
   */
  capability?: string
  /**
   * Compact form of {@link label} for space-tight chrome (phone tab bar;
   * ≤8 chars, unambiguous). Only set when `label` splits into more than one
   * word — single-word labels are already short. A11y surfaces (aria-label,
   * aria-current announcements) and the desktop sidebar keep the full label.
   */
  shortLabel?: string
  /** Shown in the phone bottom tab bar (keep to 4 — the 5th slot is "More"). */
  primary?: boolean
}

export interface NavGroup {
  group: string
  /** Icon standing for the whole group in the tablet rail's collapsed state. */
  icon?: LucideIcon
  /** Secondary groups start collapsed in the desktop sidebar for a calmer first view. */
  defaultCollapsed?: boolean
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    // The daily core loop — everything a learner touches every session.
    group: 'Learn',
    icon: GraduationCap,
    defaultCollapsed: false,
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard, primary: true },
      { href: '/review', label: 'Review', icon: Repeat2, primary: true },
      // Audit #3105: the review look-ahead had no entry point anywhere in the app; it sits
      // beside Review, which is where a learner reaches for it.
      { href: '/review-ahead', label: 'Review ahead', icon: CalendarClock, shortLabel: 'Ahead' },
      {
        href: '/courses',
        label: 'Courses',
        icon: GraduationCap,
        primary: true,
      },
      // Audit #3125: the public certificate check was reachable only by typing the URL.
      { href: '/verify', label: 'Check a certificate', icon: FileCheck, shortLabel: 'Verify' },
      {
        href: '/course-path',
        label: 'Course path',
        icon: Route,
        shortLabel: 'Path',
      },
      // A member reads the changelog and files wrong-answer reports: `POST /api/course-authoring`
      // admits a member for `feedback.send`, `feedback.withdraw`, `itemReport.send` and
      // `itemReport.seen`, and the read behind both screens passes `allowMember` (#7600). Authoring
      // the course stays the owner's, which is the route's owner-only default.
      {
        href: '/course-authoring/changelog',
        label: 'Course changelog',
        icon: ListOrdered,
        shortLabel: 'Changelog',
      },
      {
        href: '/course-authoring/report',
        label: 'Report a wrong answer',
        icon: Repeat,
        shortLabel: 'Report',
      },
      // Audit #3100: hand-marking had no entry point, so the screen was reachable only by path.
      // Gated by the capability the work needs rather than by `ownerOnly` (#7600): this screen reads
      // the course the author saved in this browser and calls no route, so there is nothing for a
      // request to refuse and `ownerOnly` would claim otherwise. The row says whose work hand-marking
      // is - a course's staff - which is the question the nav can actually answer.
      {
        href: '/course-authoring/hand-marks',
        label: 'Hand marks',
        icon: PenTool,
        shortLabel: 'Marks',
        capability: 'courses.staff',
      },
      { href: '/reading', label: 'Reading', icon: BookOpen },
      { href: '/bookmarks', label: 'Bookmarks', icon: BookOpen },
      { href: '/chunks', label: 'Chunks', icon: ListOrdered },
      { href: '/resurface', label: 'Resurface', icon: Repeat },
      {
        href: '/notes/transfer',
        label: 'Notes transfer',
        icon: Import,
        shortLabel: 'Transfer',
      },

      {
        href: '/decks',
        label: 'Decks & Cards',
        icon: Layers,
        shortLabel: 'Decks',
      },
      {
        href: '/card-schedule',
        label: 'Card schedule',
        icon: CalendarClock,
        shortLabel: 'Schedule',
      },
      { href: '/planner', label: 'Planner', icon: CalendarRange },
      { href: '/boards', label: 'Boards', icon: Columns3, shortLabel: 'Boards' },
      { href: '/worklog', label: 'Worklog', icon: ListTodo, shortLabel: 'Worklog' },
      { href: '/metrics', label: 'Metrics', icon: BarChart3, shortLabel: 'Metrics' },
      {
        href: '/curriculum',
        label: 'Skills & exams',
        icon: Target,
        shortLabel: 'Skills',
      },
      {
        href: '/weakness',
        label: 'Weakness Radar',
        icon: Radar,
        shortLabel: 'Weakness',
      },
      { href: '/tutor', label: 'Tutor', icon: MessageCircleQuestion },
      {
        href: '/voice-tutor',
        label: 'Voice Tutor',
        icon: Mic,
        shortLabel: 'Voice',
      },
      {
        href: '/exam-sim',
        label: 'Mock Exam',
        icon: FileCheck,
        shortLabel: 'Exam',
      },
      {
        href: '/exam-sim/statistics',
        label: 'Exam statistics',
        icon: BarChart3,
        shortLabel: 'Stats',
      },
      {
        href: '/exam-sim/board',
        label: 'Exam board',
        icon: BarChart3,
        shortLabel: 'Board',
      },
      {
        href: '/exam-sim/disputes',
        label: 'Exam disputes',
        icon: Scale,
        shortLabel: 'Disputes',
      },
      { href: '/feynman', label: 'Feynman', icon: NotebookPen },
      { href: '/audio-packs', label: 'Sound packs', icon: Package, shortLabel: 'Packs' },
      {
        href: '/audio-commute',
        label: 'Commute Audio',
        icon: Headphones,
        shortLabel: 'Commute',
      },
      {
        href: '/sleep-tmr',
        label: 'Sleep TMR',
        icon: Moon,
        shortLabel: 'Sleep',
      },
      { href: '/workload', label: 'Workload', icon: Gauge },
      {
        href: '/retention-planner',
        label: 'Retention Planner',
        icon: Gauge,
        shortLabel: 'Retention',
      },
      { href: '/readiness', label: 'Exam readiness', icon: Target, shortLabel: 'Readiness' },
      { href: '/exam-prep', label: 'Exam prep', icon: CalendarClock, shortLabel: 'Prep' },
      {
        href: '/exam-profiles',
        label: 'Exam profiles',
        icon: GraduationCap,
        shortLabel: 'Profiles',
      },
      { href: '/study-session', label: 'Study session', icon: ListFilter, shortLabel: 'Session' },
      { href: '/study-session/timer', label: 'Study timer', icon: ListFilter, shortLabel: 'Timer' },
      { href: '/elaborative-interrogation', label: 'Elaborative Interrogation', icon: Sparkles },
      { href: '/free-recall', label: 'Free Recall', icon: Sparkles },
    ],
  },
  {
    // The learning-science technique studios, one collapsed group so the core
    // loop above stays scannable (docs/ux-audit.md P1-2).
    group: 'Practice studios',
    icon: Brain,
    defaultCollapsed: true,
    items: [
      // Audit #3104: the practice sitting screen had no entry point; it is the first studio here
      // because it is the one that runs a sitting rather than a single technique.
      {
        href: '/practice-studio',
        label: 'Practice studio',
        icon: FlaskConical,
        shortLabel: 'Studio',
      },
      { href: '/metacognition', label: 'Metacognition', icon: Brain },
      { href: '/generation', label: 'Generation', icon: Zap },
      {
        href: '/dual-coding',
        label: 'Dual Coding',
        icon: Eye,
        shortLabel: 'Coding',
      },
      { href: '/self-explanation', label: 'Self-Explanation', icon: BookOpen },
      { href: '/interleaving', label: 'Interleaving', icon: Shuffle },
      {
        href: '/analogy',
        label: 'Analogical Transfer',
        icon: GitCompare,
        shortLabel: 'Analogy',
      },
      {
        href: '/flexibility',
        label: 'Cognitive Flexibility',
        icon: Compass,
        shortLabel: 'Flexible',
      },
      {
        href: '/equilibrium',
        label: 'Reflective Equilibrium',
        icon: Scale,
        shortLabel: 'Reflect',
      },
      {
        href: '/cognitive-load',
        label: 'Cognitive Load',
        icon: Workflow,
        shortLabel: 'Load',
      },
      {
        href: '/interactivity',
        label: 'Element Interactivity',
        icon: Cpu,
        shortLabel: 'Element',
      },
      {
        href: '/deliberate',
        label: 'Deliberate Practice',
        icon: Target,
        shortLabel: 'Practice',
      },
      {
        href: '/skills',
        label: 'Agent Skills',
        icon: Bot,
        shortLabel: 'Agents',
      },
      {
        href: '/successive-relearning',
        label: 'Successive Relearning',
        icon: Repeat,
        shortLabel: 'Relearn',
      },
      {
        href: '/apprenticeship',
        label: 'Cognitive Apprenticeship',
        icon: GraduationCap,
        shortLabel: 'Guided',
      },
      {
        href: '/curiosity',
        label: 'Epistemic Curiosity',
        icon: Sparkles,
        shortLabel: 'Curio',
      },
      {
        href: '/srl',
        label: 'Self-Regulated Learning',
        icon: ShieldCheck,
        shortLabel: 'SRL',
      },
      {
        href: '/dual-process',
        label: 'Dual-Process Diagnostic',
        icon: Split,
        shortLabel: 'Diagnose',
      },
      {
        href: '/representations',
        label: 'Multi-Representational',
        icon: Boxes,
      },
      {
        href: '/epistemic',
        label: 'Epistemic Network',
        icon: GitGraph,
        shortLabel: 'Network',
      },
      {
        href: '/causal',
        label: 'Causal & Counterfactual',
        icon: GitFork,
        shortLabel: 'Causal',
      },
      {
        href: '/threshold',
        label: 'Threshold Concepts',
        icon: KeyRound,
        shortLabel: 'Concept',
      },
      {
        href: '/conceptual-change',
        label: 'Conceptual Change',
        icon: GitBranch,
        shortLabel: 'Change',
      },
      {
        href: '/spatial',
        label: 'Spatial Cognition',
        icon: Compass,
        shortLabel: 'Spatial',
      },
      {
        href: '/zpd',
        label: 'Dynamic Assessment',
        icon: Radar,
        shortLabel: 'ZPD',
      },
      {
        href: '/productive-failure',
        label: 'Productive Failure',
        icon: Lightbulb,
        shortLabel: 'Failure',
      },
      {
        href: '/peer-instruction',
        label: 'Peer Instruction',
        icon: Users,
        shortLabel: 'Peer',
      },
      {
        href: '/inquiry',
        label: 'Scientific Inquiry',
        icon: FlaskConical,
        shortLabel: 'Inquiry',
      },
      {
        href: '/reciprocal-teaching',
        label: 'Reciprocal Teaching',
        icon: MessageSquare,
        shortLabel: 'Teaching',
      },
      { href: '/argumentation', label: 'Argumentation', icon: Scale },
      {
        href: '/anchored',
        label: 'Anchored Instruction',
        icon: Anchor,
        shortLabel: 'Anchored',
      },
      {
        href: '/contrasting',
        label: 'Contrasting Cases',
        icon: GitFork,
        shortLabel: 'Contrast',
      },
      {
        href: '/collaborative',
        label: 'Collaborative Scripts',
        icon: GitMerge,
        shortLabel: 'Collab',
      },
      {
        href: '/knowledge-space',
        label: 'Knowledge Space Theory',
        icon: Network,
        shortLabel: 'KST',
      },
      {
        href: '/system-dynamics',
        label: 'System Dynamics',
        icon: Activity,
        shortLabel: 'Dynamics',
      },
      {
        href: '/model-inquiry',
        label: 'Model Inquiry',
        icon: Telescope,
        shortLabel: 'Model',
      },
      {
        href: '/complex-problem-solving',
        label: 'Complex Problem Solving',
        icon: SlidersHorizontal,
        shortLabel: 'CPS',
      },
      { href: '/embodied-learning', label: 'Embodied Learning & Gesture Studio', icon: Sparkles },
      { href: '/retrieval-forgetting', label: 'Retrieval Forgetting Guard', icon: Sparkles },
      { href: '/interference', label: 'Interference & Lookalikes', icon: Sparkles },
      { href: '/context-variability', label: 'Context Variability', icon: Sparkles },
    ],
  },
  {
    group: 'Explore',
    icon: Compass,
    defaultCollapsed: true,
    items: [
      { href: '/search', label: 'Search', icon: SearchIcon },
      { href: '/collections', label: 'Collections', icon: ListOrdered },
      { href: '/notes', label: 'Notes', icon: PenTool },
      { href: '/notes/paths', label: 'Note paths', icon: ListOrdered, ownerOnly: true },
      { href: '/inbox', label: 'Inbox', icon: Inbox },
      // Audit #3099: the comment inbox was a page with no entry anywhere in the app.
      { href: '/comments', label: 'Comments', icon: MessageSquare },
      { href: '/inbox/rules', label: 'Inbox rules', icon: ListFilter },
      {
        href: '/inbox/organize',
        label: 'Organize captures',
        icon: FolderKanban,
        shortLabel: 'Organize',
      },
      { href: '/inbox/digest', label: 'Capture digest', icon: BarChart3, shortLabel: 'Digest' },
      { href: '/sources', label: 'Source library', icon: BookOpen, shortLabel: 'Sources' },
      { href: '/capture/share', label: 'Share and scan', icon: Share2 },
      { href: '/inbox/automation', label: 'Inbox automation', icon: ListFilter },
      // Audit #3124: triage is an inbox screen and belongs in the inbox run.
      { href: '/triage', label: 'Highlight triage', icon: ListFilter, shortLabel: 'Triage' },
      { href: '/ink', label: 'Ink', icon: PenTool },
      { href: '/shared', label: 'Shared Materials', icon: Share2, shortLabel: 'Shared' },
      {
        href: '/share/plan',
        label: 'Share a plan',
        icon: Share2,
        shortLabel: 'Share',
        ownerOnly: true,
      },
      { href: '/share/bulk', label: 'Share several pages', icon: Share2, shortLabel: 'Bulk share' },
      { href: '/graph', label: 'Graph', icon: Network },
      // Audit #2547: the skill graph editor had a route title and no way in.
      { href: '/skill-graph', label: 'Skill graph', icon: GitGraph },
      { href: '/canvas', label: 'Canvas', icon: Images },
      { href: '/palace', label: 'Palace', icon: Map },
      {
        href: '/palace-3d',
        label: '3D Palace',
        icon: Box,
        shortLabel: 'Palace 3D',
      },
      { href: '/constellation', label: 'Constellation', icon: Sparkles },
      {
        href: '/debate',
        label: 'Debate Arena',
        icon: Swords,
        shortLabel: 'Debate',
      },
      {
        href: '/arena-3d',
        label: 'Review Arena',
        icon: Trophy,
        shortLabel: 'Arena',
      },
      {
        href: '/scaffolding',
        label: 'Faded Scaffolding',
        icon: Layers,
        shortLabel: 'Scaffold',
      },
      {
        href: '/pretest',
        label: 'Pretest Lab',
        icon: FlaskConical,
        shortLabel: 'Pretest',
      },
      {
        href: '/ingest',
        label: 'Universal Ingest',
        icon: Import,
        shortLabel: 'Ingest',
      },
      { href: '/games', label: 'Games', icon: Brain },
      {
        href: '/online',
        label: 'Online Hub',
        icon: Globe,
        shortLabel: 'Online',
      },
      { href: '/leagues', label: 'Leagues', icon: Trophy },
      {
        href: '/world',
        label: '3D World',
        icon: Compass,
        shortLabel: 'World 3D',
      },
      {
        href: '/prototype-exemplar',
        label: 'Prototype & Exemplar',
        icon: Shapes,
        shortLabel: 'Exemplar',
      },
      // Filed with the discovery screens rather than the create/analyze tools. Both groups collapse,
      // so this is about where a maintainer looks for it, not about reaching it in one click.
      { href: '/diagnostics', label: 'Diagnostics', icon: FileWarning, shortLabel: 'Diag' },
      {
        href: '/diagnostics/quality',
        label: 'Quality checks',
        icon: FileCheck,
        shortLabel: 'Quality',
      },
      { href: '/diagnostics/reliability', label: 'Reliability', icon: Activity },
    ],
  },
  {
    group: 'Discipline',
    icon: Timer,
    defaultCollapsed: true,
    items: [
      { href: '/focus', label: 'Focus', icon: Timer, primary: true },
      { href: '/focus/goals', label: 'Focus goal', icon: Target },
      { href: '/focus/review', label: 'Weekly review', shortLabel: 'Review', icon: FileCheck },
      { href: '/tasks', label: 'Tasks', icon: ListTodo, shortLabel: 'Tasks' },
      { href: '/tasks/import', label: 'Import tasks', icon: Upload, shortLabel: 'Import' },
      { href: '/schedule', label: 'Schedule', icon: CalendarRange, shortLabel: 'Schedule' },
      { href: '/tasks/projects', label: 'Projects', icon: FolderKanban, shortLabel: 'Projects' },
      { href: '/tasks/tags', label: 'Tags', icon: TagsIcon, shortLabel: 'Tags' },
      // The tag registry (spec 04.02 PGS-050) is a different surface from the task tag list
      // above: a tree with usage counts, rename and merge. It had no entry point at all, so its
      // page was only reachable by URL; this is the nav link that page's header has been waiting
      // for.
      { href: '/tags', label: 'Tag registry', icon: TagsIcon, shortLabel: 'Registry' },
      // Audit #3098: the categorization studio was a page with no entry anywhere in the app.
      {
        href: '/categorization',
        label: 'Categorization',
        icon: ListFilter,
        shortLabel: 'Categories',
      },
      { href: '/habits', label: 'Habits', icon: CalendarCheck },
      { href: '/motivation', label: 'Motivation', icon: Flame },
      { href: '/journal', label: 'Journal', icon: Sparkles },
      {
        href: '/weekly',
        label: 'Weekly Review',
        icon: CalendarRange,
        shortLabel: 'Weekly',
      },
      { href: '/physiology', label: 'Physiology', icon: Dumbbell },
      { href: '/implementation-intentions', label: 'Implementation Intentions', icon: Sparkles },
    ],
  },
  {
    group: 'Create & Analyze',
    icon: SlidersHorizontal,
    defaultCollapsed: true,
    items: [
      // Audit #3848: the Trash view had a route and a route title and no way in from the shell.
      { href: '/pages/trash', label: 'Trash', icon: Trash2 },
      {
        href: '/mindmap',
        label: 'Mind Map',
        icon: Network,
        shortLabel: 'MindMap',
      },
      {
        href: '/difficulty',
        label: 'Difficulty Audit',
        icon: Gauge,
        shortLabel: 'Audit',
      },
      { href: '/ideas', label: 'Ideas', icon: Lightbulb },
      { href: '/quotes', label: 'Quotes', icon: Quote },
      { href: '/analytics', label: 'Analytics', icon: Route },
      {
        href: '/automations',
        label: 'Automations',
        icon: Zap,
        shortLabel: 'Automate',
        ownerOnly: true,
      },
      { href: '/sites', label: 'Sites', icon: Globe, shortLabel: 'Sites' },
      { href: '/exports', label: 'Exports', icon: FileDown },
      {
        href: '/courses/authoring/import',
        label: 'Syllabus check',
        icon: FileCheck,
        shortLabel: 'Syllabus',
      },
      { href: '/backup', label: 'Backup', icon: DatabaseBackup },
      {
        href: '/backup/safety',
        label: 'Backup safety',
        icon: DatabaseBackup,
        shortLabel: 'Safety',
      },
      // Audit #3093: the legacy scan was a page with no entry anywhere in the app.
      {
        href: '/backup/legacy-scan',
        label: 'Legacy backup scan',
        icon: Import,
        shortLabel: 'Scan',
      },
      { href: '/notifications', label: 'Notifications', icon: BellRing },
      { href: '/permissions', label: 'Permissions', icon: LockKeyhole },
      { href: '/session-regions', label: 'Session regions', icon: MapPin },
      { href: '/vault-health', label: 'Secrets health', icon: HeartPulse },
      { href: '/secrets', label: 'Secrets', icon: KeyRound },
      { href: '/workspace-audit', label: 'Audit log', icon: ScrollText, capability: 'audit.read' },
      // MXP-001 and 15.09: the members screen and the settings admin console were reachable only
      // by typing the path. Both are entries now, and AppShell expands the group that holds the
      // active route, so neither is behind a collapsed group when a person is on it.
      { href: '/workspace-members', label: 'Members', icon: Users, capability: 'members.read' },
      { href: '/workspace-roles', label: 'Roles', icon: UserCog, capability: 'settings.roles' },
      // The console's own first read is `GET /api/admin/workspaces` (`audit.read`); without it the
      // page could only show a load error, so the entry is gated on the same row in core.
      {
        href: '/workspace-admin',
        label: 'Workspace admin',
        icon: Building2,
        capability: 'audit.read',
      },
      { href: '/access', label: 'What I can reach', icon: ShieldCheck },
      // The access review screen had a route and a page and no entry, so it was reachable only by
      // typing the path (#7628). Both of its reads ask `members.read` - the review snapshot and the
      // workspace picker's `GET /api/workspaces` - so the table row in core gates the entry on the
      // same capability the route asks.
      {
        href: '/access/review',
        label: 'Access review',
        icon: ClipboardCheck,
        capability: 'members.read',
      },
      {
        href: '/access/grants',
        label: 'Access grants',
        icon: ShieldCheck,
        shortLabel: 'Grants',
        ownerOnly: true,
      },
      { href: '/settings/admin', label: 'Admin settings', icon: ShieldCheck, ownerOnly: true },
      { href: '/settings/security', label: 'Security', icon: ShieldCheck, ownerOnly: true },
      { href: '/sessions', label: 'Sessions', icon: MonitorSmartphone, ownerOnly: true },
      { href: '/step-up', label: 'Proof of identity', icon: KeyRound },
      { href: '/file-quarantine', label: 'Held files', icon: FileWarning, ownerOnly: true },
      { href: '/settings', label: 'Settings', icon: Settings },
      // Owner-only, like the operator console above it: the panels behind these six screens ask
      // routes that admit no member session at all (`handlers/workspaces`, `sync`,
      // `telemetry/policy`, `vault/log-policy`, `vault/metadata-policy`), so an editor, a commenter
      // and an admin seat all reach a refusal. A capability row in `NAV_DESTINATION_CAPABILITIES`
      // is right once one of those routes grows `allowMember` and a workspace predicate; today the
      // gate is ownership, and saying so is the only honest entry.
      { href: '/settings/developer', label: 'Developer', icon: KeyRound, ownerOnly: true },
      { href: '/settings/platform-runtime', label: 'Platform runtime', icon: ServerCog },
      { href: '/settings/operator', label: 'Operator console', icon: ServerCog, ownerOnly: true },
      { href: '/settings/device', label: 'This device', icon: MonitorSmartphone },
      // Audit #3103: the nearby-devices panel had a home but the screen had no door.
      { href: '/nearby', label: 'Nearby devices', icon: Radar, shortLabel: 'Nearby' },
      // Audits #3108, #3109, #3110, #3111, #3113, #3114, #3115, #3116, #3117, #3118, #3119:
      // eleven settings screens were reachable only by typing the path. They sit with the other
      // /settings/* entries above, which is where the shell already files that family.
      { href: '/settings/account', label: 'Account', icon: UserCog },
      // Audit #4218: the account-deletion screen was reachable only by typing the path. It sits
      // beside Account, the screen that would send someone here.
      { href: '/settings/account-deletion', label: 'Delete account', icon: ShieldOff },
      { href: '/settings/browser', label: 'Browser support', icon: Globe },
      {
        href: '/settings/compliance',
        label: 'Compliance checklist',
        icon: ShieldCheck,
        ownerOnly: true,
      },
      // Audit #2751: the paired-devices screen had no nav entry.
      { href: '/settings/devices', label: 'Paired devices', icon: Smartphone },
      { href: '/settings/direction', label: 'Text direction', icon: Compass },
      { href: '/settings/platform-failures', label: 'Platform failures', icon: FileWarning },
      { href: '/settings/policy', label: 'Platform refusals', icon: ShieldOff },
      { href: '/settings/shortcuts', label: 'Shortcuts', icon: Command },
      { href: '/settings/updates', label: 'Platform updates', icon: RefreshCw },
      { href: '/settings/windows', label: 'Platform windows', icon: Columns3 },
      { href: '/settings/residency', label: 'Data residency', icon: Globe2 },
      // The sub-processor list is public to every member, and until this entry existed nothing
      // in the app linked to it, so the page was unreachable however finished it was.
      { href: '/settings/sub-processors', label: 'Sub-processors', icon: ServerCog },
      { href: '/settings/log-redaction', label: 'Log contents', icon: ScrollText, ownerOnly: true },
      { href: '/settings/vault-metadata', label: 'Vault metadata', icon: Eye, ownerOnly: true },
      { href: '/settings/capture', label: 'Capture settings', icon: Inbox },
      // The widget creator: where a home-screen widget's rows, accent, theme and cadence are chosen.
      {
        href: '/settings/widgets',
        label: 'Home screen widgets',
        icon: LayoutGrid,
        shortLabel: 'Widgets',
      },
      { href: '/settings/vault-erasure', label: 'Erase vault', icon: ShieldOff, ownerOnly: true },
      { href: '/settings/deletions', label: 'Deletions', icon: ScrollText },
      { href: '/settings/telemetry', label: 'Telemetry', icon: Radio, ownerOnly: true },
      { href: '/settings/support', label: 'Help and support', icon: LifeBuoy },
      // Audit #3121: the glossary was reachable only by URL; it is the reference that answers
      // the vocabulary the rest of these screens use.
      { href: '/terms', label: 'Terms glossary', icon: BookOpen, shortLabel: 'Glossary' },
      { href: '/feedback-studio', label: 'Feedback Studio', icon: Sparkles },
      {
        href: '/templates',
        label: 'Template Builder',
        icon: LayoutTemplate,
        shortLabel: 'Templates',
      },
      // Audit #2484: the blueprint studio had a route title and no way in.
      { href: '/blueprints', label: 'Blueprints', icon: Shapes },
      // Audits #3122 and #3123: theme collections and the pre-publish theme check both live
      // under /themes and neither had an entry point.
      {
        href: '/themes/collections',
        label: 'Theme collections',
        icon: Images,
        shortLabel: 'Themes',
      },
      {
        href: '/themes/harness',
        label: 'Theme check before publishing',
        icon: Eye,
        shortLabel: 'Theme check',
      },
    ],
  },
]

/**
 * The navigation a viewer may see, from the one fact that decides it.
 *
 * `adminConsoleReachable` is not a role guess: it is whether the console's own workspace lookup -
 * the same `useConsoleWorkspace` query the panels use - produced a workspace. When it did not, the
 * `/settings/admin` entry leads to a screen that can only refuse, so it is left out; groups that
 * empty out are dropped rather than rendered as bare headings.
 */
export function navForViewer(
  adminConsoleReachable: boolean,
  held: readonly string[] | null = null,
): NavGroup[] {
  return NAV.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        (adminConsoleReachable || item.ownerOnly !== true) &&
        // A gated destination is offered only to a viewer whose powers include its capability; the
        // table lives in core and is the same one the screen's route asks. Asked for every entry,
        // not only the ones that spell a capability out: the table carries area prefixes too
        // (#6794), and `item.capability` is set on four entries while the areas it names are whole
        // sections of the nav.
        destinationVisible(held, item.href),
    ),
  })).filter((group) => group.items.length > 0)
}

export const DEFAULT_COLLAPSED_GROUPS: string[] = NAV.filter((g) => g.defaultCollapsed).map(
  (g) => g.group,
)

/** The group whose item is the route a person is on, if any. */
export function activeNavGroup(pathname: string | null): NavGroup | undefined {
  return NAV.find((group) => group.items.some((item) => isActive(pathname, item.href)))
}

export const ALL_NAV_ITEMS: NavItem[] = NAV.flatMap((g) => g.items)
export const PRIMARY_NAV_ITEMS: NavItem[] = ALL_NAV_ITEMS.filter((i) => i.primary)

/** Normalize trailing slashes (the Tauri static export uses `trailingSlash`). */
export function normalizePath(pathname: string | null): string {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '')
}

/** Active when on the item's page or one of its sub-pages. */
export function isActive(pathname: string | null, href: string): boolean {
  const path = normalizePath(pathname)
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`)
}

/**
 * The nav item that owns a path: the most specific one that matches.
 *
 * Longest prefix, not first match. `/settings/platform-runtime` is inside
 * `/settings`, and the flat list has `/settings` earlier, so a first-match scan
 * answered `/settings` for every settings subpage - the nav told a reader they
 * were on the Settings index while they were three levels down. Ties cannot
 * happen (two items with the same href would be the same item), and the root item
 * only ever matches the root.
 */
export function currentItem(pathname: string | null): NavItem | undefined {
  const path = normalizePath(pathname)
  let match: NavItem | undefined
  for (const item of ALL_NAV_ITEMS) {
    if (item.href === '/') {
      if (path === '/' && match === undefined) match = item
      continue
    }
    if (path !== item.href && !path.startsWith(`${item.href}/`)) continue
    if (match === undefined || item.href.length > match.href.length) match = item
  }
  return match
}

/** A translate function in the shape `createTranslator(locale).t` returns. */
export type NavTranslate = (key: string, params?: Record<string, string | number>) => string

/** Message-key slug for a nav href: "/" is "home", other slashes become dashes. */
export function navSlug(href: string): string {
  return href === '/' ? 'home' : href.replace(/^\/+|\/+$/g, '').replace(/\//g, '-')
}

function translated(t: NavTranslate, key: string, fallback: string): string {
  const value = t(key)
  return value === key || value === '' ? fallback : value
}

/** Localized page name; the English `label` stays the fallback and the palette default. */
export function navItemLabel(item: NavItem, t: NavTranslate): string {
  return translated(t, `shell.nav.${navSlug(item.href)}`, item.label)
}

/** Localized compact name for the phone tab bar, falling back to the full label. */
export function navItemShortLabel(item: NavItem, t: NavTranslate): string {
  if (item.shortLabel === undefined) return navItemLabel(item, t)
  return translated(t, `shell.navShort.${navSlug(item.href)}`, item.shortLabel)
}

const GROUP_KEYS: Record<string, string> = {
  Learn: 'learn',
  'Practice studios': 'practiceStudios',
  Explore: 'explore',
  Discipline: 'discipline',
  'Create & Analyze': 'createAnalyze',
}

/** Localized group heading. `group` itself stays the stable id for saved collapse state. */
export function navGroupLabel(group: string, t: NavTranslate): string {
  const key = GROUP_KEYS[group]
  return key === undefined ? group : translated(t, `shell.group.${key}`, group)
}
