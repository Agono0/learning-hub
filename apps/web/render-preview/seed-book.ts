/**
 * Render-fixture seed: one RTL reflow book with chapter notes and two marks the copy cannot place.
 * Writes only to LEARNING_HUB_DB (a throwaway file), never to data/learning-hub.db.
 */
import { initDb, createSource, storeBook } from '@learning-hub/db'
import Database from 'better-sqlite3'

async function main() {
  const db = await initDb({ path: process.env.LEARNING_HUB_DB })

  const chapter1 = `# الباب الأول: الوصول

وصل القطار إلى محطة مصر في السادسة صباحاً، وكان الضباب لا يزال معلقاً فوق النيل. حملت حقيبتي ونزلت إلى الرصيف، حيث كان الباعة يفتحون عرباتهم واحدة بعد الأخرى، ويضعون الفول في قدور نحاسية كبيرة.

كان في يدي دفتر صغير كتبت فيه ملاحظات الرحلة قبل أن أسافر: أسماء الشوارع التي قرأت عنها، ومقاهٍ قال لي عنها صديق قديم إنها لم تتغير منذ ثلاثين عاماً[^n1].

مشيت من المحطة إلى شارع الألفي، ثم إلى ميدان التحرير، وكلما تعمقت في المدينة شعرت أن الخرائط التي حفظتها في رأسي كانت أضعف من صوت الناس هنا.

## الطريق إلى المقهى

المقهى كان في الطابق الثاني من عمارة قديمة، في نهايتها سلم خشبي يئن تحت كل خطوة. جلست إلى الطاولة القريبة من الشرفة، وطلبت شاياً بالنعناع، وبدأت أكتب.

قبل أن أفتح الدفتر، جاءني رجل عجوز كان يقرأ صحيفته على الطاولة المجاورة، وسألني من أين أنا. قلت له: من هنا، لكنني غبت طويلاً. فضحك وقال: الغياب يعيد الأشياء أصغر مما كانت.`

  const chapter2 = `# الباب الثاني: أسماء الشوارع

في القاهرة ثلاثة أسماء لكل شارع: اسمه الرسمي على اللوحة، والاسم الذي يعرفه به أهل الحي، والاسم الذي يظهر في خرائط الهواتف. وأكثر ما يتعب المسافر أن يطلب شارعاً بغير الاسم الذي سمعه.

## الاسم الأول والاسم الثاني

سألت سائقاً عن شارع محمد محمود، فقال: أنت في محمد محمود. لكن اللوحة كانت مكتوبة بغيره، والسائق لم يكن يقصد أن يخدعني، بل كان يعرف المكان بالاسم الذي عرفه به عمره كله.

> المدن لا تحفظ أسماءها في اللوحات، بل في أفواه الناس الذين يمشون فيها كل يوم.

تعلمت في ذلك اليوم أن أسأل عن المكان لا عن اسمه، وأن أصف ما أراه لمن أسأله بدل أن أنتظر منه أن يعرف ما أعرف.`

  const chapter3 = `# الباب الثالث: الرجوع

في آخر يوم، صعدت إلى سطح العمارة وقت الغروب، ونظرت إلى النيل والمدينة التي ما زالت تعمل تحت الضوء الخافت. لم أعد أعرف إن كنت مسافراً أو عائداً، وهذا في حد ذاته جواب.

[^n1]: اسم المقهى كان "الندى"، وقد أغلق عام ألفين وتسعة ثم أعيد افتتاحه باسم آخر في المكان نفسه.`

  const source = createSource(
    {
      kind: 'epub',
      title: 'أيام في القاهرة',
      content: chapter1,
      priority: 60,
    },
    { db },
  )
  const sourceId = source.id

  storeBook(
    {
      sourceId,
      detectedDirection: 'rtl',
      chapters: [
        { id: 'ch-1', title: 'الباب الأول: الوصول', markdown: chapter1 },
        { id: 'ch-2', title: 'الباب الثاني: أسماء الشوارع', markdown: chapter2 },
        { id: 'ch-3', title: 'الباب الثالث: الرجوع', markdown: chapter3 },
      ],
    },
    { db },
  )

  // Two marks the stored anchor cannot land: one quoted from a sentence this copy no longer has,
  // one that appears twice in the book so the resolver cannot say which one was meant.
  const raw = new Database(process.env.LEARNING_HUB_DB as string)
  const now = new Date().toISOString()
  const insert = raw.prepare(
    `INSERT INTO reader_highlights
     (highlight_key, source_id, block_path, block_hash, quote, anchor_json, color, note, page,
      rects_json, status, author_id, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, 'yellow', ?, NULL, NULL, ?, 'render-fixture', ?, ?)
   ON CONFLICT(highlight_key) DO UPDATE SET status = excluded.status`,
  )
  insert.run(
    'render-detached-1',
    sourceId,
    'chapter-9/block-4',
    'hash-detached',
    'وكان المطر يهطل على الأسطح طوال الليل',
    '{}',
    'علامة من نسخة أخرى من الكتاب',
    'detached',
    now,
    now,
  )
  insert.run(
    'render-ambiguous-1',
    sourceId,
    'chapter-2/block-2',
    'hash-ambiguous',
    'شارع محمد محمود',
    '{}',
    null,
    'ambiguous',
    now,
    now,
  )
  raw.close()

  console.log(JSON.stringify({ sourceId }))
}

main().then(() => process.exit(0))
