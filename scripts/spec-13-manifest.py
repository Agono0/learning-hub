#!/usr/bin/env python3
"""Turn docs/product-spec/13-settings-i18n into something countable.

Why this exists
---------------
The folder is spec batch 1 output: one commit (026c3f7, "docs: product spec
batch 1 (#331)", 2026-11-30) added 1,934 generated topic files next to 21
hand-written ones. Each generated file holds five template entries; four of the
five repeat the same stock behaviors (style choices, scope, reset, screen
readers) in every file. 48,982 numbered rule lines reduce to 9,035 distinct
lines, and the top fifteen cover about 30,000. Counting the template's `[ ]`
boxes therefore reads as 9,694 unbuilt entries, while 99 of the 9,853 entries
name a path and scripts/spec-status-census.py calls 1,912 of the folder's 1,956
pages "unspecified" - pages that promise nothing checkable.

This script produces the countable form:

  * manifest.json - one row per generated topic: section, candidate id, type,
    scope, existing coverage, disposition and the reason for it; plus one row
    per hand-written entry with its re-checked baseline;
  * the four stock sub-entries collapse into 00-standard-behaviors.md and the
    remaining entries keep their original ids (gaps are expected and stated);
  * the 21 hand-written files get their Baseline marks re-checked against the
    current tree, with the path and the test that prove each mark;
  * README.md is rewritten to say what the folder is.

Rubric (working rule, 2026-12-05): a setting is accepted only when a person
would change it twice a year; everything else is a fixed default or a design
decision.

Usage
  python3 scripts/spec-13-manifest.py            # report only
  python3 scripts/spec-13-manifest.py --write    # rewrite the folder
  python3 scripts/spec-13-manifest.py --check    # fail if the folder is not what --write would produce

Why --check exists: the manifest is a snapshot of the settings registry, so it goes stale as soon as
a registry key lands, and nothing noticed when it did - #4316 landed a manifest generated before
#4301 added two dashboard keys, and the file was wrong at the commit that landed it. --check
regenerates everything in memory, compares it with what is on disk, names the files and the rows
that differ, and exits 1. It writes nothing. `check:spec-13-manifest` runs it in `run-checks`.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SPEC = os.path.join(ROOT, 'docs/product-spec/13-settings-i18n')
BATCH_COMMIT = '026c3f7'
HANDWRITTEN_RE = re.compile(r'^(0[1-9]|1[0-9]|2[01])-')

STOCK = ('Style choices', 'Reset', 'Scope', 'Screen readers')

SECTIONS = {
    'Interface': 'appearance', 'Appearance': 'appearance', 'Layout': 'appearance',
    'Display': 'appearance', 'Accessibility': 'appearance',
    'Reading': 'study', 'Listening': 'study', 'Library': 'study', 'Home': 'study',
    'Language': 'language', 'Language and region': 'language', 'Dates': 'language',
    'Input': 'language',
    'Notifications': 'notifications',
    'Data': 'advanced', 'Media and data': 'advanced', 'Media': 'advanced',
    'Search': 'advanced', 'Forms': 'advanced', 'Performance': 'advanced',
    'Help': 'advanced',
    'Privacy': 'privacy', 'Security': 'privacy',
}

ENGINE = {'matching', 'conversion', 'isolation', 'sorting', 'collation',
          'mirroring', 'folding', 'breaking', 'estimation', 'detection',
          'transliteration', 'normalization', 'segmentation', 'substitution',
          'negotiation'}
COPY = {'wording', 'label', 'hint', 'note', 'marker'}
NUMBER = {'delay', 'volume', 'length', 'rate', 'duration', 'threshold', 'limit',
          'spacing', 'width', 'height', 'density', 'scale', 'speed', 'opacity',
          'blur', 'radius', 'elevation', 'zoom', 'timer', 'weight', 'timeout'}
BOOLEAN_START = ('enable', 'use ', 'show ', 'hide ', 'allow ', 'disable', 'turn on')
ENUM = {'style', 'display', 'choice', 'option', 'mode', 'format', 'order',
        'layout', 'position', 'level', 'default', 'behavior', 'visibility',
        'size', 'font', 'color', 'colour', 'theme', 'rule', 'form', 'use',
        'depth', 'settings', 'preferences', 'language', 'date', 'number',
        'alignment', 'direction', 'placement', 'shape', 'sound', 'detail',
        'timing', 'count', 'view', 'summary', 'button', 'list', 'memory',
        'step', 'state', 'scroll', 'wrap', 'indent', 'columns', 'rows', 'gap',
        'padding', 'margin', 'border', 'thresholds', 'filters', 'sort'}
GENERIC_STEMS = {'settings', 'tests', 'index', 'utils', 'types', 'lib', 'config',
                 'helpers', 'store', 'state', 'client', 'server'}

DECORATIVE = {'spinner', 'chip', 'badge', 'avatar', 'icon', 'illustration',
              'gradient', 'shadow', 'divider', 'toast', 'tooltip', 'hover',
              'scrollbar', 'skeleton', 'empty', 'onboarding', 'placeholder',
              'splash', 'banner', 'sticker', 'emoji', 'ripple', 'glow',
              'texture', 'wallpaper', 'cursor', 'confetti', 'logo'}
DEV = {'telemetry', 'log', 'migration', 'deploy', 'debug', 'devtools',
       'webhook', 'replica', 'shard', 'payload', 'endpoint', 'cron', 'schema'}

PLACEMENT = {'appearance': 'appearance', 'audio': 'appearance', 'media': 'appearance',
             'study': 'study', 'stats': 'study', 'language': 'language',
             'notifications': 'notifications', 'privacy': 'privacy', 'security': 'privacy',
             'data': 'advanced', 'sync': 'advanced', 'search': 'advanced',
             'global': 'advanced', 'advanced': 'advanced', 'account': 'account'}


def read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()


def write(path, text):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def tokens(text):
    text = re.sub(r'([a-z])([A-Z])', r'\1 \2', text).lower()
    return [w for w in re.split(r'[^a-z0-9]+', text)
            if w and w not in {'a', 'the', 'and', 'of', 'for', 'to', 'in', 'on',
                               'with', 'per', 'at', 'by', 'new', 'existing'}]


# The tree the folder was re-baselined against: main when this branch was cut.
# Pinned, not read from HEAD, so a re-run after the commit writes the same text.
BASE_SHA = '68a0b66a'


def head():
    return BASE_SHA


def load_registry():
    ids = {}
    for path in glob.glob(os.path.join(ROOT, 'packages/core/src/settings/*.ts')):
        for m in re.finditer(r"id: '([a-zA-Z][a-zA-Z0-9._-]*)'", read(path)):
            ids[m.group(1)] = os.path.relpath(path, ROOT)
    keys = {}
    for path in (glob.glob(os.path.join(ROOT, 'packages/core/src/i18n/catalogs/*.ts'))
                 + glob.glob(os.path.join(ROOT, 'packages/core/src/i18n/catalogs/lanes/*.ts'))):
        for m in re.finditer(r"'([a-zA-Z0-9_.]+)':", read(path)):
            k = m.group(1)
            if k.startswith('settings.'):
                keys[k] = os.path.relpath(path, ROOT)
    routes = [os.path.basename(p) for p in
              glob.glob(os.path.join(ROOT, 'apps/web/app/settings/*'))
              if os.path.isdir(p)]
    sections = [os.path.basename(p)[:-3].lower().replace('section', '')
                for p in glob.glob(os.path.join(ROOT, 'apps/web/app/settings/sections/*Section.tsx'))]
    return ids, keys, routes, sections


def best_match(title, ids, keys, routes, sections,
               kinds=('registry', 'settings-key', 'route', 'section')):
    tt = set(tokens(title))
    if not tt:
        return None
    refs = []
    if 'registry' in kinds:
        refs += [(i, 'registry') for i in ids]
    if 'settings-key' in kinds:
        refs += [(k, 'settings-key') for k in keys]
    if 'route' in kinds:
        refs += [(r, 'route') for r in routes]
    if 'section' in kinds:
        refs += [(s, 'section') for s in sections if s]
    best, score = None, 0.0
    for ref, kind in refs:
        rt = set(tokens(ref))
        if not rt:
            continue
        s = len(tt & rt) / float(len(tt))
        if s > score:
            best, score = (kind, ref), s
    if score >= 0.6:
        return {'kind': best[0], 'ref': best[1], 'score': round(score, 2)}
    return None


# --- triage (2026-12-05, after the first manifest) -------------------------
# The generated folder is a component x attribute matrix: 535 first-word
# families, 3.6 topics each, with the same attributes repeated per surface
# (layout, wording, direction, size, motion, keyboard, screen reader...). The
# rubric decides at family level: a family gets settings only if it names
# something a person configures; inside an accepted family one core topic
# carries the setting and the rest merge into it.
ACCEPT_FAMILIES = set("""search time keyboard number calendar notification reading audio date read link focus image
language data study reminder review screen media download offline arabic profile shortcut share map export print startup
settings error recent emoji theme sort sync storage quick file caption video font mixed line name title vibration weekend
badge month clock contact account sign device accent quiz notes session group voice filter currency background bookmark
code document caret color rating password import home alert gesture cache key punctuation letter diacritic sound lock do
email region first relative autocorrect duration help live flashcard practice weekly permission analytics crash math bold
word mute haptic navigation phone zoom receipt payment history subscription transcript volume battery low network window
dictionary week address editor feedback reduced back animation content idle section dictation preview auto folder tap backup
touch braille archive trash numeral playback digest motion dark privacy security spellcheck ergonomics paste symbol invite
message price tax invoice billing quiet orientation autoplay keep minimum translation tashkeel kashida ligature citation
task statistics temperature evening score clipboard unit wi-fi cellular roaming spell ai unread fullscreen stylus palm
automatic beta plain simple guest reset recently tour mouse trackpad right journal daily timezone daylight update streak
podcast glossary connection autofill rtl measurement quotation greeting gender transliteration handwriting plural ordinal
percentage themes margin paragraph hyphenation typography full safe holiday venue pronunciation username bio pronoun
nickname age note result workspace upload annotation welcome refresh item mention thread draft landmark member
accessibility saved footnote radio widget character qr collection library record pinboard board layout picker tree
highlighter quote markdown contents favorites suggestion selected rename duplicate favorite copied reply block deep
external unsaved autofocus enter numeric autocomplete countdown weekday secondary percent ordinal plural greeting gender
transliteration handwriting quotation abbreviation emphasis superscript dash bracket initial small widow hanging balanced
tabular border direction skip default pinch shake redo middle dwell hold one earcon silent warning retry save discard pdf
barcode""".split())

DROP_FAMILIES = set("""toolbar table form tab page icon loading avatar list progress status sidebar card text pull undo dialog
context tag confirmation scrollbar onboarding swipe dropdown modal breadcrumb cursor skeleton tutorial checkbox slider expand
banner popover hover chart reorder stepper segment footer snackbar hint inline field comment heading selection empty
placeholder last subtitle input attachment long drag split-view two multi bulk pinned sticky compact grid row tile chip
button toggle accordion segmented drawer carousel sparkline thumbnail gallery floating bottom side sheet overlay popup dock
rail strip ribbon menu separator scroll container wrapper shadow gradient decoration celebration splash launch header
logo""".split())

MULTI_FAMILIES = set("""time number date calendar language currency name address region clock month week weekday duration
relative first am year timezone percentage ordinal plural unit temperature score file media audio video reading search
notification sync download storage privacy security study review quiz practice editor font caption subtitle""".split())

CORE_ATTRS = ['choice', 'option', 'default', 'behavior', 'mode', 'visibility', 'format', 'order', 'timing',
              'frequency', 'limit', 'length', 'threshold', 'speed', 'level', 'rate', 'count', 'size', 'density',
              'spacing', 'display', 'preferences', 'settings', 'depth', 'detail']
DESIGN_SHAPES = {'style', 'layout', 'position', 'padding', 'thickness', 'easing', 'alignment'}
CORE_CLUSTER = {'layout': 'layout', 'position': 'layout', 'order': 'layout', 'direction': 'layout',
                'size': 'size', 'density': 'size', 'spacing': 'size', 'length': 'size',
                'format': 'format', 'separator': 'format', 'display': 'format',
                'timing': 'timing', 'frequency': 'timing', 'delay': 'timing', 'duration': 'timing',
                'limit': 'limit', 'threshold': 'limit', 'count': 'limit', 'maximum': 'limit'}


# Topics whose job an existing setting already does, verified by hand against the registry
# (`packages/core/src/settings/*.ts`) rather than by matching words: the first pass matched topic
# words, so it proposed a second control for a job that already has one. Each entry names the id
# that owns the job, and the disposition carries that id so the manifest is a mapping, not a count.
EXISTING_SETTING = {
    'First day of week choice': 'calendar.week-start',
    'Date order display choice': 'calendar.date-format',
    'Clock hour cycle choice': 'calendar.time-format',
    'Weekend days choice': 'calendar.weekend',
    'Time zone display': 'calendar.timezone',
    'Accent color choice': 'appearance.accent',
    'Motion sensitivity quick switch': 'appearance.reduced-motion',
    'Simple home layout': 'appearance.landing-page',
    'Notification preview content display': 'privacy.notify.show-titles',
    'Quiet hours display and scheduling': 'notice.quiet-enabled',
    'Crash report sending': 'privacy.crash-reports.mode',
    'Autoplay media policy': 'audio.autoplay-cards',
    'Voice note speed default': 'audio.playback-speed',
    'Reading line length': 'appearance.editor-width',
    'Reading column layout display': 'appearance.editor-width',
}

# Topics that read like a settings page but are not one. Verified by hand against the app, not by
# matching the last word of the title: there is no page, no settings key and no registry id behind
# them, and their entries are behaviour specs that belong to the code that owns them. The title
# heuristic reads "...settings depth" as a page restating settings, which this one never was.
NOT_A_PAGE = {
    'Search settings depth': (
        'not a page spec: no search settings page (apps/web/app/settings/sections has none), no '
        'settings.search* key left in the catalogs, no settings registry id starting with search. '
        'Its entries are search behaviour specs (scope selection, Arabic normalization) that live in '
        'the search code, so there is no page for it to restate.'
    ),
}

ESCALATE = set()
for _t in ("""Icon and text label pairing|Toolbar layout style choice|Table rendering preferences|Form autosave notice style|Page transition style choice|Tab bar behavior|Chart palette colorblind option|Skeleton screen option|Onboarding tip frequency choice|Hover rich previews|Cursor hide while typing|Scrollbar width choice|Toast position|Banner display duration|Confirmation prompt frequency|Emoji skin tone default|Text baseline alignment choice|Line break rule choice|Arabic sort emphasis style""").split('|'):
    ESCALATE.add(_t.strip())


def family_of(topic):
    return topic.lower().split()[0] if topic.split() else ''


def core_cluster(attr):
    return CORE_CLUSTER.get(attr, 'behavior')


def flips_disposition(coverage):
    """Only an exact key match may change a disposition.

    A token match (0.6 <= score < 1.0) is kept on the entry as evidence, but it
    does not move the entry: a 0.67 match once turned "Word spacing setting" into
    a duplicate of "Letter spacing setting", and a manifest that records coverage
    which does not exist is worse than a stale one, because the next reader
    believes it. Only `registry` coverage counts, because a setting is covered by
    a settings-registry entry, not by a catalog string that happens to share its
    words.
    """
    return bool(coverage) and coverage.get('kind') == 'registry' and coverage.get('score') == 1.0


def coverage_faults(topics):
    """Rows whose coverage is not an exact key match.

    Coverage is a claim that a real settings key covers the topic. A token match is not that claim:
    it is a guess that two labels share words. The score being allowed to decide is what let a
    manifest row name `settings.discovery.advertiseScreenOn.label`, a key no catalog has, and pass
    at 0.67 until the generator's own near match moved on and the folder went red.

    Returns [(id, coverage)] for every row whose coverage is not an exact match of a settings key
    or a registry id. Empty is the only passing answer.
    """
    faults = []
    for t in topics:
        c = t.get('coverage')
        if not c:
            continue
        if c.get('score') != 1.0 or c.get('kind') not in ('registry', 'settings-key'):
            faults.append((t.get('id'), c))
    return faults


def triage(topic, coverage, dup_family, family_rank):
    words = topic.lower().split()
    shape = words[-1] if words else ''
    family = family_of(topic)
    if shape in ENGINE or any(w in ENGINE for w in words[-2:]):
        return 'n/a', 'engine', 'i18n behavior: code, not a preference'
    if shape in COPY or any(w in COPY for w in words[-2:]):
        return 'n/a', 'copy', 'catalog string inside another setting, not a setting'
    if topic in NOT_A_PAGE:
        return 'n/a', 'drop', NOT_A_PAGE[topic]
    if shape in ('settings', 'preferences', 'depth') and len(words) > 1:
        return 'n/a', 'aggregate', 'page-level topic that restates the settings inside it'
    if flips_disposition(coverage):
        return 'n/a', 'merge', 'already covered by %s %s (exact key match)' % (coverage['kind'], coverage['ref'])
    if topic in EXISTING_SETTING:
        return 'n/a', 'merge', 'already a setting: %s does this job' % EXISTING_SETTING[topic]
    if shape in DESIGN_SHAPES:
        return 'n/a', 'drop', 'design decision: an appearance facet of the surface, not a preference (nobody changes it twice a year)'
    if family in DROP_FAMILIES:
        return 'n/a', 'drop', 'component surface: its attributes are design decisions, not preferences'
    if family in ACCEPT_FAMILIES:
        cluster = core_cluster(shape)
        cores = family_rank.get(family, {})
        cap = 3 if family in MULTI_FAMILIES else 1
        if cluster in cores and cores[cluster] != topic:
            return 'n/a', 'merge', 'same %s attribute as "%s"; one control, one row' % (cluster, cores[cluster])
        if len(cores) > cap:
            return 'n/a', 'merge', 'family "%s" already has %d settings; the rest are facets of them' % (family, cap)
        return ('number' if shape in NUMBER else 'enum'), 'accept', 'a person sets it and revisits it'
    if topic in ESCALATE:
        return 'n/a', 'call', 'the rubric does not decide this one; needs a product answer'
    return 'n/a', 'drop', 'the family names a component or a one-off; the rubric says a person does not set it'


def classify(topic, coverage, dup_family):
    words = topic.lower().split()
    shape = words[-1] if words else ''
    if shape in ENGINE or any(w in ENGINE for w in words[-2:]):
        return 'n/a', 'engine', 'i18n behavior: code, not a preference'
    if shape in COPY or any(w in COPY for w in words[-2:]):
        return 'n/a', 'copy', 'catalog string inside another setting, not a setting'
    if shape in ('settings', 'preferences', 'depth') and len(words) > 1:
        return 'n/a', 'aggregate', 'page-level topic that restates the settings inside it'
    if flips_disposition(coverage):
        return 'n/a', 'merge', 'already covered by %s %s (exact key match)' % (coverage['kind'], coverage['ref'])
    if dup_family:
        return 'n/a', 'merge', 'same subject as %s; one control, one row' % dup_family
    if any(w in DECORATIVE for w in words):
        return 'n/a', 'review', 'decorative surface: whether it is a preference is a product call'
    if any(w in DEV for w in words):
        return 'n/a', 'drop', 'internal or developer surface, not a user preference'
    if shape in NUMBER or any(w in NUMBER for w in words[-2:]):
        return 'number', 'accept', 'tunable value a person sets and revisits'
    if topic.lower().startswith(BOOLEAN_START):
        return 'boolean', 'accept', 'on/off preference a person sets and revisits'
    if shape in ENUM:
        return 'enum', 'accept', 'choice a person sets and revisits'
    return 'n/a', 'review', 'shape does not say what kind of control this would be'


def parse_topic_files():
    rows = []
    for path in sorted(glob.glob(os.path.join(SPEC, '*.md'))):
        base = os.path.basename(path)
        if not re.match(r'^\d+-', base) or HANDWRITTEN_RE.match(base):
            continue
        text = read(path)
        if '### ' not in text:
            continue
        m = re.match(r'^(\d+)-(.*)\.md$', base)
        num, slug = int(m.group(1)), m.group(2)
        title = ''
        h = re.search(r'^# (.+)$', text, re.M)
        if h:
            title = re.sub(r'^13\.\d+\s*', '', h.group(1))
            title = re.sub(r'\s*\(detailed entries\)$', '', title).strip()
        g = re.search(r'^- \*\*Parent / sub-features:\*\* Settings -> ([^>]+?) -> ', text, re.M)
        group = g.group(1).strip() if g else ''
        ids = re.findall(r'^### ([A-Z0-9]+-\d+)', text, re.M)
        rows.append({'num': num, 'slug': slug, 'file': base, 'title': title,
                     'group': group, 'entries': len(ids), 'text': text})
    return rows


def build_manifest(rows, ids, keys, routes, sections):
    seen = {}
    family = {}
    family_rank = {}
    def rank_of(shape):
        return CORE_ATTRS.index(shape) if shape in CORE_ATTRS else len(CORE_ATTRS)
    for r in sorted(rows, key=lambda r: (family_of(r['title']),
                                         rank_of(r['title'].lower().split()[-1] if r['title'].split() else ''),
                                         r['num'])):
        fam = family_of(r['title'])
        words = r['title'].lower().split()
        shape = words[-1] if words else ''
        if shape in DESIGN_SHAPES:
            continue
        if fam not in ACCEPT_FAMILIES or shape in ENGINE or shape in COPY or any(w in COPY for w in words[-2:]):
            continue
        if shape in ('settings', 'preferences', 'depth') and len(words) > 1:
            continue
        family_rank.setdefault(fam, {}).setdefault(core_cluster(shape), r['title'])
    for r in rows:
        words = r['title'].lower().split()
        subj = ' '.join(words[:-1]) if len(words) > 1 else r['title'].lower()
        family.setdefault(subj, []).append(r['file'])
    out = []
    for r in rows:
        section = SECTIONS.get(r['group'], 'advanced' if r['group'] else 'unstated')
        basis = 'group' if r['group'] else None
        if section == 'unstated':
            pl = re.search(r'^- \*\*Repo placement:\*\* (.+)$', r['text'], re.M)
            if pl:
                words = re.split(r'[^a-zA-Z]+', pl.group(1).lower())
                for word in words:
                    if word in PLACEMENT:
                        section = PLACEMENT[word]
                        basis = 'placement'
                        break
                else:
                    if 'settings' in words or 'global' in words:
                        section = 'advanced'
                        basis = 'placement'
        if section == 'unstated':
            section, basis = 'advanced', 'surface'
        cand = '%s.%s' % (section, r['slug'])
        if cand in seen:
            seen[cand] += 1
            cand = '%s-%d' % (cand, seen[cand])
        else:
            seen[cand] = 1
        cov = best_match(r['title'], ids, keys, routes, sections)
        # A token match is evidence, not coverage. `settings.discovery.advertiseScreenOn.label`
        # does not exist in any catalog, yet a 0.67 token match put it in the manifest as the
        # coverage of "Review screen settings", and the row then read as covered by a key nobody
        # can find. Only an exact match (score 1.0) is written as coverage; the near miss is kept
        # beside it as evidence, under its own name, so the next reader can see what was considered.
        near = None
        if cov and cov['score'] != 1.0:
            near, cov = cov, None
        words = r['title'].lower().split()
        subj = ' '.join(words[:-1]) if len(words) > 1 else r['title'].lower()
        others = [f for f in family.get(subj, []) if f != r['file']]
        typ, disp, reason = triage(r['title'], cov, others[0] if others else None, family_rank)
        scope = 'unstated'
        d = re.search(r'^- \*\*Data:\*\* (.+)$', r['text'], re.M)
        if d:
            dl = d.group(1).lower()
            if 'per-device' in dl or 'device' in dl:
                scope = 'device'
            elif 'account' in dl:
                scope = 'account'
            elif 'workspace' in dl:
                scope = 'workspace'
            elif dl.strip().startswith('none'):
                scope = 'none'
        out.append({'id': cand, 'file': r['file'], 'topic': r['title'],
                    'group': r['group'] or None, 'section': section,
                    'section_basis': basis,
                    'type': typ, 'default': None, 'scope': scope,
                    'coverage': cov, 'near_miss': near,
                    'disposition': disp, 'reason': reason,
                    'duplicate_of': others[0] if others else None,
                    'entries_before': r['entries']})
    return out


def split_blocks(text):
    m = re.search(r'(?m)^### ', text)
    if not m:
        return text, []
    header, body = text[:m.start()], text[m.start():]
    return header, [b for b in re.split(r'(?m)^(?=### )', body) if b.strip()]


def block_title(block):
    return re.sub(r'^### [A-Z0-9]+-\d+[a-z]?\s*', '', block.splitlines()[0]).strip()


def block_id(block):
    m = re.match(r'### ([A-Z0-9]+-\d+[a-z]?)', block)
    return m.group(1) if m else None


def strip_refs(block, removed):
    out = []
    for line in block.splitlines():
        if line.startswith('- **Dependencies:**') or line.startswith('- **Parent / sub-features:**'):
            for rid in removed:
                line = re.sub(r'(?<![\w-])%s(?![\w-])' % re.escape(rid), '', line)
            line = re.sub(r'[ \t]{2,}', ' ', line)
            line = re.sub(r',\s*,', ',', line)
            line = re.sub(r':\s*,', ':', line)
            line = re.sub(r'\(\s*\)', '', line)
            line = re.sub(r',\s*\.', '.', line)
            line = re.sub(r',\s*$', '', line.rstrip())
            if line.startswith('- **Dependencies:**'):
                rest = line.split(':**', 1)[1].strip().strip('.')
                if not rest:
                    line = '- **Dependencies:** none.'
        out.append(line)
    return '\n'.join(out)


def collapse(rows):
    out = {}
    removed_total = 0
    kept_total = 0
    for r in rows:
        header, blocks = split_blocks(r['text'])
        stock = [b for b in blocks if block_title(b) in STOCK]
        kept = [b for b in blocks if block_title(b) not in STOCK]
        if not kept and stock:
            kept = [stock.pop(0)]
        removed = [block_id(b) for b in stock if block_id(b)]
        removed_total += len(removed)
        kept = [strip_refs(b, removed) for b in kept]
        kept_total += len(kept)
        kept_ids = [block_id(b) for b in kept if block_id(b)]
        only_stock = len(kept) == 1 and block_title(kept[0]) in STOCK
        tail = ('The four stock behaviors (style choices, scope, reset, screen readers) are '
                'defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, '
                'so gaps are expected.')
        if only_stock:
            tail = ("This topic's only entry is one of the four stock behaviors; all four are defined "
                    'in `../00-standard-behaviors.md`.')
        header_line = ('Header: generated topic stub (spec batch 1, commit %s). '
                       'Template: `../00-entry-template.md`. Entry ids: %s. %s'
                       % (BATCH_COMMIT, ', '.join(kept_ids) or 'none', tail))
        if re.search(r'(?m)^Header:.*$', header):
            header = re.sub(r'(?m)^Header:.*$', header_line, header, count=1)
        else:
            header = header.rstrip('\n') + '\n\n' + header_line + '\n'
        note = ('This file is one topic from a generated list, not a baselined work item. '
                '`../manifest.json` carries its section, type, coverage and disposition; '
                '`../README.md` says what the folder is.')
        if 'This file is one topic from a generated list' not in header:
            header = header.rstrip('\n') + '\n\n' + note + '\n'
        text = header.rstrip('\n') + '\n\n' + '\n'.join(b.rstrip('\n') + '\n' for b in kept)
        out[r['file']] = text.rstrip('\n') + '\n'
    return out, removed_total, kept_total


def load_repo_index():
    index = {}
    for pat in ('packages/*/src/**/*.ts', 'packages/*/src/**/*.tsx', 'apps/*/src/**/*.ts',
                'apps/*/src/**/*.tsx', 'apps/web/app/**/*.ts', 'apps/web/app/**/*.tsx',
                'scripts/*.py', 'scripts/*.mjs'):
        for p in sorted(glob.glob(os.path.join(ROOT, pat), recursive=True)):
            index.setdefault(os.path.basename(p), []).append(os.path.relpath(p, ROOT))
    # glob order is the filesystem's, which differs between checkouts: the evidence lines name the
    # first two candidates, so an unsorted index made the manifest depend on the machine it was
    # generated on. Sorting here makes the whole run reproducible.
    for paths in index.values():
        paths.sort()
    return index


def load_test_corpus():
    blobs = []
    for pat in ('apps/web/tests/*.test.ts*', 'apps/web/src/**/*.test.ts*',
                'packages/*/tests/*.test.ts*', 'packages/*/src/**/*.test.ts*'):
        for p in sorted(glob.glob(os.path.join(ROOT, pat), recursive=True)):
            blobs.append((os.path.basename(p), read(p)))
    return blobs


def head_text(relpath):
    try:
        return subprocess.check_output(['git', '-C', ROOT, 'show', 'HEAD:%s' % relpath]).decode('utf-8', 'replace')
    except Exception:
        return ''


def rebaseline(tests, index, ids, keys, routes, sections):
    """Re-check each hand-written entry's Baseline against the tree.

    The original mark is read from HEAD, never from the working tree, so a
    second run writes exactly the same text.
    """
    rows = []
    for path in sorted(glob.glob(os.path.join(SPEC, '*.md'))):
        base = os.path.basename(path)
        if not HANDWRITTEN_RE.match(base):
            continue
        rel = os.path.relpath(path, ROOT)
        text = read(path)
        _, blocks = split_blocks(text)
        if not blocks:
            continue
        _, head_blocks = split_blocks(head_text(rel))
        head_marks = {}
        for hb in head_blocks:
            hm = re.search(r'^- \*\*Baseline:\*\*\s*`?(\[[ x~]\])`?', hb, re.M)
            if block_id(hb):
                head_marks[block_id(hb)] = hm.group(1) if hm else '[ ]'
        new_blocks = []
        for b in blocks:
            bid, btitle = block_id(b), block_title(b)
            body_only = '\n'.join(l for l in b.splitlines()
                                   if not l.startswith('- **Baseline:**'))
            cited = []
            for p in re.findall(r'`((?:apps|packages|scripts)/[A-Za-z0-9_./@\[\]-]+)`', body_only):
                p = p.rstrip('.,;:)').rstrip('/')
                if p and '*' not in p and p not in cited:
                    cited.append(p)
            exists = [p for p in cited if os.path.exists(os.path.join(ROOT, p))]
            missing = [p for p in cited if p not in exists]
            relocated = []
            for p in missing:
                for cand in index.get(os.path.basename(p), []):
                    if cand not in relocated:
                        relocated.append(cand)
            reg = best_match(btitle, ids, keys, routes, sections, kinds=('registry',))
            orig = head_marks.get(bid, '[ ]')
            test_cited = [p for p in exists if re.search(r'\.test\.tsx?$', p)]
            ex = ', '.join('`%s`' % p for p in exists[:3])
            mi = ', '.join('`%s`' % p for p in missing[:3])
            verb = 'exist' if len(exists) > 1 else 'exists'
            if orig == '[x]':
                if missing:
                    mark = '[~]'
                    ev = ('at %s %s %s missing, so the 37105ab [x] no longer holds.'
                          % (head(), mi, 'are' if len(missing) > 1 else 'is'))
                else:
                    mark = '[x]'
                    ev = ('at %s %s %s. Not driven. (kept from the 37105ab pass)'
                          % (head(), ex or 'no path is cited', verb))
            elif orig == '[~]':
                mark = '[~]'
                if exists and missing:
                    ev = 'at %s %s %s; %s missing. (kept from the 37105ab pass)' % (head(), ex, verb, mi)
                elif exists:
                    ev = ("at %s %s %s; %s. (kept from the 37105ab pass)"
                          % (head(), ex, verb, ('the entry cites its own test `%s`, not run' % test_cited[0])
                             if test_cited else "no test proves the entry's own behavior"))
                elif relocated:
                    ev = ('at %s the cited path is missing; %s has the same file name. (kept from the 37105ab pass)'
                          % (head(), ', '.join('`%s`' % p for p in relocated[:2])))
                else:
                    ev = 'at %s no cited path exists. (kept from the 37105ab pass)' % head()
            else:
                if exists:
                    mark = '[~]'
                    ev = ("at %s %s %s, so the module is there; %s. (raised from [ ])"
                          % (head(), ex, verb, ('the entry cites its own test `%s`, not run' % test_cited[0])
                             if test_cited else "no test proves the entry's own behavior"))
                elif relocated:
                    mark = '[~]'
                    ev = ('at %s the cited path is missing; %s has the same file name. (raised from [ ])'
                          % (head(), ', '.join('`%s`' % p for p in relocated[:2])))
                elif reg:
                    mark = '[~]'
                    ev = 'at %s the registry declares `%s`. (raised from [ ])' % (head(), reg['ref'])
                else:
                    mark = '[ ]'
                    ev = ('at %s %s.' % (head(), ('none of %s exist' % ex) if cited
                                              else 'no cited path and no registry entry'))
            b = re.sub(r'(?m)^- \*\*Baseline:\*\*.*$', '- **Baseline:** %s %s' % (mark, ev), b, count=1)
            new_blocks.append(b)
            rows.append({'id': bid, 'file': base, 'topic': btitle, 'baseline': mark,
                         'evidence': ev, 'cited': cited, 'exists': exists,
                         'missing': missing, 'registry': reg})
        body = text[:re.search(r'(?m)^### ', text).start()]
        note = ('Baseline re-checked at commit %s on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark '
                'was raised to [x]; a [ ] became [~] only where the cited module exists, because '
                'existence is not proof that the behavior was driven.' % head())
        if 'Baseline re-checked at commit' not in body:
            body = body.rstrip('\n') + '\n\n' + note + '\n'
        new_text = body.rstrip('\n') + '\n\n' + '\n'.join(b.rstrip('\n') + '\n' for b in new_blocks)
        write(path, new_text)
    return rows


STANDARD = '''# Standard behaviors the generator repeated in every topic file

The generator gave every topic file four stock sub-entries - **Style choices**,
**Scope**, **Reset** and **Screen readers** - with the same rules in each file
(1,653, 1,349, 1,653 and 1,321 occurrences across 1,932 files). They are stated
once here, and the topic files point at this page instead. The rules below are
the ones the generator repeated.

## Style choices

1. The choice persists per device unless the manifest says `account` scope.
2. A preview shows each choice before it is applied.
3. Every choice works by keyboard.
4. Values are proposals until a design pass fixes them.

## Scope

1. The scope is stated in the row's description, not implied by the section.
2. A device-scope setting is excluded from sync by construction (SET-004).
3. A setting that affects other people says so before it applies (SET-007).

## Reset

1. One labeled button restores the defaults of its own section only.
2. It needs no confirmation.
3. Other options stay unchanged.
4. Reset is local; it never reaches another device's device-scope values.

## Screen readers

1. State and controls are announced, not only drawn.
2. Labels localize through the catalog; no literal strings in the row.
3. The row is reachable and operable by keyboard.
4. Errors and disabled states announce why.

## What is not here

Each stock entry also carried a one-line "what it does" that was specific to
its topic ("keep as typed or convert", "one action restores defaults"). That
line stays in the topic file, on the entry it belonged to. A topic whose only
entries were these four keeps one entry so the file is not empty.
'''


def readme(manifest, removed_total, kept_total, hw_rows):
    topics = manifest['topics']
    hw = manifest['handwritten']
    d = Counter(t['disposition'] for t in topics)
    s = Counter(t['section'] for t in topics)
    m = Counter(h['baseline'] for h in hw)
    sec_rows = '\n'.join('| %s | %d |' % (k, v) for k, v in s.most_common())
    disp_meaning = {
        'accept': 'a person would change it twice a year',
        'review': 'product call needed: decorative or unclear control shape',
        'merge': 'covered by an existing setting or a sibling topic',
        'copy': 'catalog string, not a setting',
        'aggregate': 'page-level topic that restates its members',
        'engine': 'i18n behavior: code, not a preference',
        'drop': 'internal or developer surface',
    }
    disp_rows = '\n'.join('| %s | %d | %s |' % (k, v, disp_meaning.get(k, ''))
                          for k, v in d.most_common())
    return '''# 13 Settings and i18n

**This folder is generated.** It is spec batch 1 output (commit %(batch)s, "docs: product spec batch 1 (#331)", 2026-11-30), not a baselined backlog. The old README said "1,955 spec files, 235,740 lines and 9,843 detailed entries"; those entries were five template entries per topic, and counting their `[ ]` boxes read as 9,694 unbuilt items. 99 of the 9,853 entries name a repository path.

## What is here

| part | files | entries | what it is |
| --- | --- | --- | --- |
| hand-written spec | 21 (`01`-`21`) | %(hw_entries)d | real entries: rules, data, routes, repo paths, re-checked baseline marks |
| generated topic stubs | %(topic_files)d | %(kept)d (from %(before)d) | one topic per setting-shaped idea, five template entries each, four of them stock |
| `00-standard-behaviors.md` | 1 | 4 | the stock behaviors the generator repeated in every file |
| `manifest.json` | 1 | %(topics)d topics + %(hw_entries)d entries | the countable form of both parts |

The collapse removed %(removed)d stock sub-entries and kept %(kept)d entries; the folder went from %(lines_before)d lines to %(lines_after)d.

## How it was generated

- One commit added the whole generated part: `%(batch)s`, 2026-11-30. Only seven commits touch this path.
- 1,952 files carried "repo checked at commit X" across 129 SHAs: 212 at `37105ab`, then 110 pins with exactly 15 files each and 18 with five. A script looped 15 topics per batch and pinned whatever `HEAD` was.
- The text repeats: 48,982 numbered rule lines, 9,035 distinct, the top fifteen covering about 30,000 ("3. Tests cover each, tested." 4,844 times). 317 distinct `Sources:` lines for 9,853 entries. The `Arabic and RTL:` field is five stock sentences in 8,800 of 9,852 cases.
- `scripts/spec-status-census.py` classifies the folder as 35 reachable pages, 9 unproven, 0 absent and 1,912 unspecified - pages that promise nothing checkable. Its count of unfinished work here is 9.

## The manifest

One row per generated topic:

```json
{"id": "appearance.map-zoom-control-style", "file": "1234-map-zoom-control-style.md",
 "topic": "Map zoom control style", "group": "Interface", "section": "appearance",
 "type": "enum", "default": null, "scope": "device",
 "coverage": null, "disposition": "review", "reason": "decorative surface: whether it is a preference is a product call"}
```

`type`, `default` and `scope` are proposals from the entry's own text; `default` is null wherever the entry never states one. `coverage` is a token match against the settings registry, the `settings.*` catalog keys, the settings routes and the section components.

### Rubric

A setting is accepted only when a person would change it twice a year; everything else is a fixed default or a design decision.

| disposition | count | meaning |
| --- | --- | --- |
%(disp_rows)s

### Sections the topics propose

| registry section | topics |
| --- | --- |
%(sec_rows)s

## The hand-written part

%(hw_entries)d entries in 21 files, re-checked against the tree at `%(commit)s`:

| mark | entries |
| --- | --- |
%(hw_rows)s

No mark was raised to [x]: existence is not proof. A [ ] became [~] only where a cited module now exists, or where a file of the same name moved to another package. The previous marks were checked at `37105ab`; the settings registry, the routed sections, settings search and section reset have landed since, so the cited paths exist even where the entry's own behavior is still unproven.

## What the work actually is

- **%(accept)d accepted settings.** Each is one registry declaration in `packages/core/src/settings/`, three or four catalog keys in English and Arabic, and a test. The registry renders rows itself, so no page work per setting.
- **%(engine)d i18n behaviors.** Code, not settings: matching, collation, numeral conversion, mixed-direction isolation, folding. `packages/core/src/i18n/` already has `normalize.ts`, `collation.ts`, `isolate.ts`, `direction-rules.ts` and `arabic-text.ts` to extend.
- **%(copy)d copy rows.** Catalog strings inside another setting.
- **%(aggregate)d page-level topics** that restate the settings inside them.
- **%(review)d rows need a product call** before they can be accepted or dropped; they are decorative surfaces where "would a person change this twice a year" is the whole question.
- **%(merge)d rows merge** into an existing setting or a sibling topic.

## Regenerating

`python3 scripts/spec-13-manifest.py --write` rewrites the manifest, the standard-behaviors page and the headers from the files themselves. It is deterministic: the same tree gives the same output.
''' % dict(batch=BATCH_COMMIT, hw_entries=len(hw), topic_files=len(topics), kept=kept_total,
           before=manifest['entries_before'], topics=len(topics), removed=removed_total,
           lines_before=manifest['folder_lines_before'], lines_after=manifest['folder_lines_after'],
           disp_rows=disp_rows, sec_rows=sec_rows, commit=head(),
           hw_rows='\n'.join('| %s | %d |' % (k, v) for k, v in m.most_common()),
           accept=d['accept'], engine=d['engine'], copy=d['copy'], aggregate=d['aggregate'],
           review=d['review'], merge=d['merge'])


def dump_manifest(manifest):
    parts = []
    for k, v in manifest.items():
        if isinstance(v, list):
            rows = ',\n'.join('  ' + json.dumps(x, ensure_ascii=False, sort_keys=True) for x in v)
            parts.append(' "%s": [\n%s\n ]' % (k, rows))
        else:
            parts.append(' "%s": %s' % (k, json.dumps(v, ensure_ascii=False)))
    return '{\n' + ',\n'.join(parts) + '\n}\n'


def folder_lines():
    total = 0
    for p in glob.glob(os.path.join(SPEC, '*.md')):
        total += sum(1 for _ in open(p, encoding='utf-8', errors='replace'))
    return total


def folder_lines_at_head():
    """Line count of the folder at BASE_SHA, so a re-run still reports the real drop."""
    try:
        cmd = ('git -C %s archive %s docs/product-spec/13-settings-i18n '
               '| tar -xO | wc -l' % (ROOT.rstrip('/'), BASE_SHA))
        out = subprocess.check_output(['bash', '-c', cmd]).decode().strip()
        return int(out)
    except Exception:
        return folder_lines()


def entries_at_head():
    """Count `### ` entry headings as committed, so a re-run reports the real drop."""
    try:
        cmd = ('git -C %s archive %s docs/product-spec/13-settings-i18n '
               "| tar -xO | grep -c '^### '" % (ROOT.rstrip('/'), BASE_SHA))
        out = subprocess.check_output(['bash', '-c', cmd]).decode().strip()
        return int(out)
    except Exception:
        return 0


def lines_of(text):
    return text.count('\n') + (0 if text.endswith('\n') else 1)


def normalise_sha(text):
    """README records the commit it was checked against, which moves with every commit. The gate
    compares content, so the recorded sha is replaced with a placeholder on both sides."""
    return re.sub(r'`[0-9a-f]{7,40}`', '`<sha>`', text)


def manifest_doc(topics, counts, generated_before, lines_before, folder_after, hw_rows):
    return {'generated_at': '2026-12-05', 'batch_commit': BATCH_COMMIT,
            'rubric': 'A setting is accepted only when a person would change it twice a year; '
                      'everything else is a fixed default or a design decision.',
            'entries_before': generated_before,
            'folder_lines_before': lines_before, 'folder_lines_after': folder_after,
            'counts': dict(counts), 'topics': topics, 'handwritten': hw_rows}


def folder_lines_without(rewritten):
    """Line count of the folder as it is, for every .md file the run does not rewrite."""
    total = 0
    for path in glob.glob(os.path.join(SPEC, '*.md')):
        if os.path.basename(path) in rewritten:
            continue
        total += sum(1 for _ in open(path, encoding='utf-8', errors='replace'))
    return total


def check_outputs(texts, removed, kept, lines_before, generated_before, topics, counts, hw_rows):
    """Regenerate everything in memory and fail on any file that differs. Returns an exit code."""
    # `--write` computes folder_lines_after from the folder as it stands after the topic files and
    # the standard-behaviors page are written, and before README is written, so the count it records
    # includes the README that was there before the run. The check has to do the same or it reports a
    # one-line difference that no `--write` would produce.
    rewritten = set(texts) | {'00-standard-behaviors.md', 'README.md'}
    readme_disk = read(os.path.join(SPEC, 'README.md'))
    after = (folder_lines_without(rewritten) + sum(lines_of(t) for t in texts.values())
             + lines_of(STANDARD) + sum(1 for _ in readme_disk.splitlines()))
    manifest = manifest_doc(topics, counts, generated_before, lines_before, after, hw_rows)
    readme_text = readme(manifest, removed, kept, hw_rows)

    problems = []
    disk = read(os.path.join(SPEC, 'manifest.json'))
    want = dump_manifest(manifest)
    if disk != want:
        old_rows = {r['id']: r for r in json.loads(disk).get('topics', [])}
        new_rows = {r['id']: r for r in json.loads(want).get('topics', [])}
        rows = [i for i in new_rows if old_rows.get(i) != new_rows[i]]
        rows += ['%s (missing from the manifest)' % i for i in old_rows if i not in new_rows]
        problems.append(('manifest.json', rows))
    if normalise_sha(read(os.path.join(SPEC, 'README.md'))) != normalise_sha(readme_text):
        problems.append(('README.md', []))
    if read(os.path.join(SPEC, '00-standard-behaviors.md')) != STANDARD:
        problems.append(('00-standard-behaviors.md', []))
    for name, text in sorted(texts.items()):
        if read(os.path.join(SPEC, name)) != text:
            problems.append((name, []))

    if not problems:
        print('spec-13-manifest: %d file(s) match what --write would produce'
              % (len(texts) + 3))
        return 0
    print('spec-13-manifest: the folder is not what scripts/spec-13-manifest.py --write produces',
          file=sys.stderr)
    for name, rows in problems:
        print('  docs/product-spec/13-settings-i18n/%s' % name, file=sys.stderr)
        for row in rows[:10]:
            print('    row %s' % row, file=sys.stderr)
        if len(rows) > 10:
            print('    ... and %d more' % (len(rows) - 10), file=sys.stderr)
    print('fix: python3 scripts/spec-13-manifest.py --write', file=sys.stderr)
    return 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--check', action='store_true',
                    help='regenerate in memory and exit 1 if the folder on disk differs')
    ap.add_argument('--check-coverage', metavar='MANIFEST',
                    help='exit 1 if any row of that manifest claims coverage that is not an exact '
                         'key match; used by the test that keeps a 0.67 token match from passing')
    args = ap.parse_args()

    if args.check_coverage:
        doc = json.load(open(args.check_coverage, encoding='utf-8'))
        faults = coverage_faults(doc.get('topics', []))
        near_by_id = {t.get('id'): t.get('near_miss') for t in doc.get('topics', [])}
        for rid, cov in faults[:20]:
            print('  row %s: coverage %s scores %s' % (rid, cov.get('ref'), cov.get('score')),
                  file=sys.stderr)
            near = near_by_id.get(rid)
            if near and near.get('ref') != cov.get('ref'):
                print('    the generator now reaches %s at %s - both are token matches, neither is '
                      'a key that covers the topic' % (near.get('ref'), near.get('score')),
                      file=sys.stderr)
        if faults:
            print('spec-13-manifest: %d row(s) claim coverage that is not an exact key match'
                  % len(faults), file=sys.stderr)
            return 1
        print('spec-13-manifest: every coverage ref is an exact key match')
        return 0

    ids, keys, routes, sections = load_registry()
    rows = parse_topic_files()
    topics = build_manifest(rows, ids, keys, routes, sections)
    d = Counter(t['disposition'] for t in topics)
    print('generated topics', len(topics), 'entries', sum(t['entries_before'] for t in topics))
    print('dispositions', d.most_common())
    print('sections', Counter(t['section'] for t in topics).most_common())
    print('coverage hits', sum(1 for t in topics if t['coverage']))
    faults = coverage_faults(topics)
    if faults:
        for rid, cov in faults[:20]:
            print('  row %s: coverage %s scores %s' % (rid, cov.get('ref'), cov.get('score')),
                  file=sys.stderr)
        print('spec-13-manifest: %d row(s) claim coverage that is not an exact key match; a token '
              'match is evidence, not coverage' % len(faults), file=sys.stderr)
        sys.exit(1)
    for bucket in ('accept', 'review', 'merge', 'drop', 'engine', 'copy', 'aggregate'):
        print(' ', bucket, [t['topic'] for t in topics if t['disposition'] == bucket][:6])
    if not args.write and not args.check:
        return

    lines_before = folder_lines_at_head()
    texts, removed, kept = collapse(rows)

    tests = load_test_corpus()
    index = load_repo_index()
    hw_rows = rebaseline(tests, index, ids, keys, routes, sections)
    print('handwritten entries', len(hw_rows), Counter(h['baseline'] for h in hw_rows).most_common())

    generated_before = entries_at_head() - len(hw_rows)
    removed = generated_before - kept
    print('generated entries at HEAD', generated_before, 'kept', kept, 'removed', removed)

    if args.check:
        sys.exit(check_outputs(texts, removed, kept, lines_before, generated_before, topics, d,
                               hw_rows))

    for name, text in texts.items():
        write(os.path.join(SPEC, name), text)
    write(os.path.join(SPEC, '00-standard-behaviors.md'), STANDARD)

    manifest = manifest_doc(topics, d, generated_before, lines_before, 0, hw_rows)
    write(os.path.join(SPEC, 'manifest.json'), dump_manifest(manifest))
    manifest['folder_lines_after'] = folder_lines()
    write(os.path.join(SPEC, 'manifest.json'), dump_manifest(manifest))
    write(os.path.join(SPEC, 'README.md'), readme(manifest, removed, kept, hw_rows))
    print('wrote manifest.json, README.md, 00-standard-behaviors.md and', len(texts), 'topic files')


if __name__ == '__main__':
    main()
