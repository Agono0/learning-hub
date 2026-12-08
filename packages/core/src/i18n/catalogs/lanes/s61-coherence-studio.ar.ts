/**
 * The Arabic half of the Coherence & Pacer Studio lane. Read on demand by ./ar only.
 *
 * The studio was entirely English inside an RTL page: its title, subtitle, protocol names, honesty
 * line, stat tiles and controls. These are the same keys as the English map, in the same order.
 * The guidance sentences are written as Arabic sentences so the full stop sits at the visual left
 * where an Arabic reader expects it, instead of a left-to-right "..." that bidi moved to the front.
 */
export const ar: Record<string, string> = {
  's61.coherence.title': 'استوديو الرنين الذاتي واتساق القلب',
  's61.coherence.badge': '0.1 هرتز عصبي-حشوي',
  's61.coherence.subtitle': 'زامن تذبذبات المنعكس الضغطي والتوتر المبهمي قبل الشغل الذهني.',
  's61.coherence.sound.mute': 'اكتم النغمات',
  's61.coherence.sound.enable': 'شغّل النغمات',
  's61.coherence.fullscreen.enter': 'ملء الشاشة',
  's61.coherence.fullscreen.exit': 'اخرج من ملء الشاشة',

  's61.coherence.protocol.resonance_0_1hz': 'رنين المنعكس الضغطي 0.1 هرتز',
  's61.coherence.protocol.calm_parasympathetic': 'تنشيط مبهمي مهدّئ',
  's61.coherence.protocol.box_focus': 'تركيز الصندوق التكتيكي',
  's61.coherence.protocol.energizing_gamma': 'إيقاع جاما المنبّه',
  's61.coherence.breaths-per-minute':
    '{n, plural, zero {لا أنفاس/دقيقة} one {نفس واحد/دقيقة} two {نفسان/دقيقة} few {# أنفاس/دقيقة} many {# نفسًا/دقيقة} other {# نفس/دقيقة}}',

  's61.coherence.phase.inhale': 'شهيق',
  's61.coherence.phase.hold': 'احبس',
  's61.coherence.phase.exhale': 'زفير',
  's61.coherence.phase.pause': 'سكون',
  's61.coherence.guidance.inhale': 'خد نفس ببطء من مناخيرك.',
  's61.coherence.guidance.hold': 'احبس براحة، وارخي كتافك.',
  's61.coherence.guidance.exhale': 'اطلق الزفير بهدوء من بين شفايفك.',
  's61.coherence.guidance.pause': 'استنى ساكن قبل النفس اللي جاي.',

  's61.coherence.honesty':
    'محسوب من منظم النفس في الجلسة دي ومن نقراتك. مفيش إشارة لنبض القلب مستخدمة.',
  's61.coherence.stat.cycles': 'دورات النفس',
  's61.coherence.stat.cycles.hint': 'على الإيقاع',
  's61.coherence.stat.cycles.rate': '{n, number, 1} في الدقيقة',
  's61.coherence.stat.time': 'وقت على الإيقاع',
  's61.coherence.stat.time.hint':
    'من {n, plural, zero {أقل من دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  's61.coherence.stat.elapsed': 'الوقت المنقضي',
  's61.coherence.stat.elapsed.finished': 'الجلسة خلصت',
  's61.coherence.stat.elapsed.running': 'المنظم شغال',
  's61.coherence.stat.elapsed.paused': 'متوقف مؤقتًا',
  's61.coherence.stat.taps': 'النقرات المسجلة',
  's61.coherence.tap': 'سجّل نبضة',

  's61.coherence.complete.title': 'خلصت التنفس المنظّم',
  's61.coherence.complete.body':
    'حافظت على المنظّم {min} دقيقة على {rate, plural, zero {صفر أنفاس} one {نفس واحد} two {نفسين} few {# أنفاس} many {# نفس} other {# نفس}} في الدقيقة. مفيش حاجة هنا قاست قلبك؛ الخانات تحت بتعدّ دورات المنظّم والوقت اللي اشتغل فيه والنقرات اللي سجلتها.',
  's61.coherence.complete.review': 'ابدأ المراجعة',
  's61.coherence.record.saving': 'بنسجّل الجلسة…',
  's61.coherence.record.saved': 'اتسجلت في سجل التحضير.',
  's61.coherence.record.failed': 'الجلسة دي مش اتسجلت.',

  's61.coherence.progress': 'تقدم الجلسة',
  's61.coherence.remaining': 'فاضل {m}:{s}',
  's61.coherence.reset': 'تصفير',
  's61.coherence.reset.title': 'تصفير الجلسة',
  's61.coherence.pause': 'إيقاف مؤقت',
  's61.coherence.repeat': 'كرر التحضير',
  's61.coherence.begin': 'ابدأ الرنين',
}
