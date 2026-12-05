/**
 * S4-S64 fixtures. A complete Toulmin graph in the component's own data shape
 * (`ToulminArgumentGraph` from @learning-hub/core/dialectic): one claim, two grounds, a warrant, a
 * backing, a qualifier and a rebuttal, with the edges `evaluateToulminGraph` reads (grounds
 * `supports` the claim, the warrant `warrants` it, the backing `backs` the warrant, the qualifier
 * `qualifies` it, the rebuttal `rebuts` it). It is parsed through the engine's own zod schema, so a
 * fixture that drifts from the shape throws at load instead of rendering something the app never would.
 */
import { type ToulminArgumentGraph } from '@learning-hub/core/dialectic'
import { toulminArgumentGraphSchema } from '@learning-hub/core/dialectic/toulmin-engine.schema'




type Texts = {
  topic: string
  claim: string
  g1: string
  g2: string
  warrant: string
  backing: string
  qualifier: string
  rebuttal: string
}

const EN: Texts = {
  topic: 'Remote work raises productivity',
  claim: 'Teams that work remotely ship more per person than teams in an office.',
  g1: 'A 2023 study of 16,000 call-centre staff found output rose 13 percent after a move to home working.',
  g2: 'Our own sprint data shows 9 percent more tasks closed per person in the two quarters after we went remote.',
  warrant:
    'Fewer interruptions and no commute leave more focused hours, and focused hours are what output depends on.',
  backing:
    'Deep-work research ties uninterrupted blocks of 90 minutes or more to higher quality output.',
  qualifier: 'Probably, for tasks that one person can finish alone.',
  rebuttal: 'Unless the work needs constant live collaboration, where output usually drops.',
}

const AR: Texts = {
  topic: 'العمل عن بعد يرفع الإنتاجية',
  claim: 'الفرق التي تعمل عن بعد تنجز للفرد الواحد أكثر من الفرق التي تعمل في مكتب.',
  g1: 'وجدت دراسة عام 2023 على 16 ألف موظف في مركز اتصال أن الإنتاج ارتفع 13 بالمئة بعد الانتقال إلى العمل من المنزل.',
  g2: 'تُظهر بيانات السبرنت لدينا إغلاق مهام أكثر بنسبة 9 بالمئة للفرد في الربعين بعد العمل عن بعد.',
  warrant: 'قلة المقاطعات وغياب التنقل تتركان ساعات تركيز أكثر، والإنتاج يعتمد على ساعات التركيز.',
  backing: 'تربط أبحاث العمل العميق بين فترات متواصلة من 90 دقيقة أو أكثر وجودة إنتاج أعلى.',
  qualifier: 'على الأرجح، في المهام التي يستطيع شخص واحد إنجازها وحده.',
  rebuttal: 'إلا إذا احتاج العمل إلى تعاون مباشر مستمر، فالإنتاج عندها ينخفض عادة.',
}

export function completeToulminGraph(lang: 'en' | 'ar'): ToulminArgumentGraph {
  const T = lang === 'ar' ? AR : EN
  const node = (
    id: string,
    type: ToulminArgumentGraph['nodes'][number]['type'],
    text: string,
    confidence: number,
    verified: boolean,
  ) => ({ id, type, text, authorRole: 'learner' as const, confidence, verified })
  return toulminArgumentGraphSchema.parse({
    id: 'toulmin-remote-work',
    topic: T.topic,
    primaryClaimId: 'claim',
    nodes: [
      node('claim', 'claim', T.claim, 0.8, false),
      node('ground-1', 'ground', T.g1, 0.9, true),
      node('ground-2', 'ground', T.g2, 0.75, true),
      node('warrant', 'warrant', T.warrant, 0.7, false),
      node('backing', 'backing', T.backing, 0.85, true),
      node('qualifier', 'qualifier', T.qualifier, 0.8, false),
      node('rebuttal', 'rebuttal', T.rebuttal, 0.6, false),
    ],
    edges: [
      { id: 'e1', source: 'ground-1', target: 'claim', relation: 'supports', strength: 0.9 },
      { id: 'e2', source: 'ground-2', target: 'claim', relation: 'supports', strength: 0.75 },
      { id: 'e3', source: 'warrant', target: 'claim', relation: 'warrants', strength: 0.7 },
      { id: 'e4', source: 'backing', target: 'warrant', relation: 'backs', strength: 0.85 },
      { id: 'e5', source: 'qualifier', target: 'claim', relation: 'qualifies', strength: 0.8 },
      { id: 'e6', source: 'rebuttal', target: 'claim', relation: 'rebuts', strength: 0.6 },
    ],
  })
}
