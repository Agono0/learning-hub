/**
 * Hub starter templates (spec 05.34, KNW-483).
 *
 * Three maps of content, each with the sections a person would otherwise build
 * by hand, in English and in Arabic. Static data only: no artwork, no links out.
 */
import type { HubPage, HubSection } from '../hub'

export type HubStarterId = 'topic' | 'project' | 'course'

export interface HubStarterSection {
  heading: string
  hint: string
}

export interface HubStarter {
  id: HubStarterId
  label: string
  sections: HubStarterSection[]
}

const EN: HubStarter[] = [
  {
    id: 'topic',
    label: 'Topic map',
    sections: [
      { heading: 'Overview', hint: 'What this topic is and why it matters.' },
      { heading: 'Key notes', hint: 'The notes worth reading first.' },
      { heading: 'Open questions', hint: 'What is still unresolved.' },
      { heading: 'Sources', hint: 'Where the material comes from.' },
    ],
  },
  {
    id: 'project',
    label: 'Project map',
    sections: [
      { heading: 'Goal', hint: 'What done looks like.' },
      { heading: 'Plan', hint: 'The steps between here and done.' },
      { heading: 'Notes', hint: 'Working notes and findings.' },
      { heading: 'Decisions', hint: 'What was chosen, and what was turned down.' },
    ],
  },
  {
    id: 'course',
    label: 'Course map',
    sections: [
      { heading: 'Syllabus', hint: 'What the course covers, in order.' },
      { heading: 'Lessons', hint: 'One note per lesson.' },
      { heading: 'Cards', hint: 'The cards this course should leave behind.' },
      { heading: 'Resources', hint: 'Reading and practice material.' },
    ],
  },
]

const AR: HubStarter[] = [
  {
    id: 'topic',
    label: 'خريطة موضوع',
    sections: [
      { heading: 'نظرة عامة', hint: 'ما هذا الموضوع ولماذا يهم.' },
      { heading: 'ملاحظات أساسية', hint: 'الملاحظات التي تستحق القراءة أولاً.' },
      { heading: 'أسئلة مفتوحة', hint: 'ما لم يُحسم بعد.' },
      { heading: 'المصادر', hint: 'من أين جاءت المادة.' },
    ],
  },
  {
    id: 'project',
    label: 'خريطة مشروع',
    sections: [
      { heading: 'الهدف', hint: 'كيف يبدو الإنجاز.' },
      { heading: 'الخطة', hint: 'الخطوات بين هنا والإنجاز.' },
      { heading: 'ملاحظات', hint: 'ملاحظات العمل والنتائج.' },
      { heading: 'قرارات', hint: 'ما اختير، وما رُفض.' },
    ],
  },
  {
    id: 'course',
    label: 'خريطة مقرر',
    sections: [
      { heading: 'المنهج', hint: 'ما يغطيه المقرر بالترتيب.' },
      { heading: 'الدروس', hint: 'ملاحظة لكل درس.' },
      { heading: 'البطاقات', hint: 'البطاقات التي يفترض أن يتركها المقرر.' },
      { heading: 'المصادر', hint: 'مادة القراءة والتدريب.' },
    ],
  },
]

/** The starters, by language. */
export const HUB_STARTERS: { en: HubStarter[]; ar: HubStarter[] } = { en: EN, ar: AR }

/**
 * Apply a starter to a hub: its sections are added at the end, after whatever
 * the page already holds (KNW-483 rule 7), with ids that do not clash.
 */
export function applyStarter(hub: HubPage, starter: HubStarter, idPrefix = 'starter'): HubPage {
  const taken = new Set(hub.sections.map((s) => s.id))
  const added: HubSection[] = []
  starter.sections.forEach((section, i) => {
    let id = `${idPrefix}-${starter.id}-${i + 1}`
    let n = 2
    while (taken.has(id)) {
      id = `${idPrefix}-${starter.id}-${i + 1}-${n}`
      n++
    }
    taken.add(id)
    added.push({ id, title: section.heading, links: [] })
  })
  return { ...hub, sections: [...hub.sections, ...added] }
}
