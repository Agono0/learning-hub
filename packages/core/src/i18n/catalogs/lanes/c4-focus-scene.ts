/**
 * Message keys owned by unit C4's focus scene (spec 08 file 30, AMB-3000 to AMB-3006,
 * and file 17, AMB-1702 and AMB-1704). Add this lane's keys here, in both locales,
 * and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'c4.scene.title': 'Focus scene',
  'c4.scene.subtitle':
    'The clock, the dimming and the time of day, as they appear while a session runs.',
  'c4.scene.clock.label': 'Clock on the scene',
  'c4.scene.clock.off': 'Off',
  'c4.scene.analogue': 'Analogue',
  'c4.scene.digital24': '24-hour',
  'c4.scene.digital12': '12-hour',
  'c4.scene.clock.none': 'No clock: this device gave no time to show.',
  'c4.scene.clock.contrastLow':
    'The clock is below the {ratio} to 1 contrast it must hold over the scene.',
  'c4.scene.clock.notTimer': 'This is the time of day. The session clock stays in the timer above.',
  'c4.scene.dim.label': 'Scene dimming',
  'c4.scene.dim.off': 'Off',
  'c4.scene.dim.gentle': 'Gentle',
  'c4.scene.dim.moderate': 'Moderate',
  'c4.scene.dim.brightness': 'Brightness {percent}',
  'c4.scene.dim.pin': 'Hold the brightness for this session',
  'c4.scene.dim.restored': 'Brightness restored for {seconds} seconds after the last touch.',
  'c4.scene.dim.floor':
    'It never goes below {floor} of where it started, so the text stays readable.',
  'c4.scene.name.label': 'Name of the scene',
  'c4.scene.name.refused':
    'This name is not shown: a scene name cannot claim a benefit, and the time rules do not allow advice about when to work or sleep.',
  'c4.scene.name.prohibited': 'This name is not shown: {phrases}.',
  'c4.scene.window.now': 'Now: {window}',
  'c4.scene.window.morning': 'Morning',
  'c4.scene.window.afternoon': 'Afternoon',
  'c4.scene.window.evening': 'Evening',
  'c4.scene.window.night': 'Night',
  'c4.scene.window.invalid':
    'Each of the four hours must be a whole hour from 0 to 23, and no two may match.',
  'c4.scene.window.variantNone': 'This scene has one face, so it looks the same at any hour.',
  'c4.scene.room.label': 'Room time',
  'c4.scene.room.host': 'A shared room shows this device time, labelled as the room time.',
  'c4.scene.room.off': 'This device time is not shown to anyone else.',
  'c4.scene.extend.title': 'Extend this session',
  'c4.scene.extend.minutes': 'Add {minutes} min',
  'c4.scene.extend.planned': 'Planned now: {minutes} min',
  'c4.scene.extend.list': 'Extensions so far: {list}',
  'c4.scene.extend.max':
    'A session takes {count} extensions at most, and {minutes} minutes in all.',
  'c4.scene.extend.refused': 'Not added: {reason}',
  'c4.scene.extend.idle': 'Start a session and the extensions apply to it while it runs.',
  'c4.scene.daySplit.title': 'This session crosses midnight',
  'c4.scene.daySplit.line': '{day}: {minutes} min',
  'c4.scene.note.clockChange': 'The device clock changed during this session.',
  'c4.scene.dayTotals.title': 'Focus time by day',
  'c4.scene.dayTotals.empty': 'No sessions yet, so there is nothing to split by day.',
  'c4.scene.dayTotals.row': '{minutes} min',
  'settings.focus.scene.clock.label': 'Clock on the focus scene',
  'settings.focus.scene.clock.description':
    'Off by default. The device time only, in the format you pick, and never the time left in the session.',
  'settings.focus.scene.dim.label': 'Focus scene dimming',
  'settings.focus.scene.dim.description':
    'Off by default. The scene dims as the session runs, stops at a readable floor, and a touch restores it for a moment.',
  'settings.focus.scene.name.label': 'Name of the focus scene',
  'settings.focus.scene.name.description':
    'What this scene is called on the session screen. A name that claims a benefit, or advises a time to work or sleep, is not shown.',
  'settings.focus.scene.window-morning.label': 'Morning starts at',
  'settings.focus.scene.window-morning.description':
    'The local hour the morning window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-afternoon.label': 'Afternoon starts at',
  'settings.focus.scene.window-afternoon.description':
    'The local hour the afternoon window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-evening.label': 'Evening starts at',
  'settings.focus.scene.window-evening.description':
    'The local hour the evening window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-night.label': 'Night starts at',
  'settings.focus.scene.window-night.description':
    'The local hour the night window begins, wrapping past midnight. A display setting only: it changes nothing about the session.',
}

export const ar: Record<string, string> = {
  'c4.scene.title': 'مشهد التركيز',
  'c4.scene.subtitle': 'الساعة والتعتيم ووقت اليوم كما تظهر أثناء الجلسة.',
  'c4.scene.clock.label': 'الساعة على المشهد',
  'c4.scene.clock.off': 'مغلقة',
  'c4.scene.analogue': 'بعقارب',
  'c4.scene.digital24': '٢٤ ساعة',
  'c4.scene.digital12': '١٢ ساعة',
  'c4.scene.clock.none': 'لا ساعة: لم يعطِ هذا الجهاز وقتًا لعرضه.',
  'c4.scene.clock.contrastLow': 'تباين الساعة أقل من {ratio} إلى ١ المطلوب فوق المشهد.',
  'c4.scene.clock.notTimer': 'هذا وقت اليوم. ساعة الجلسة تبقى في المؤقت أعلاه.',
  'c4.scene.dim.label': 'تعتيم المشهد',
  'c4.scene.dim.off': 'مغلق',
  'c4.scene.dim.gentle': 'لطيف',
  'c4.scene.dim.moderate': 'متوسط',
  'c4.scene.dim.brightness': 'السطوع {percent}',
  'c4.scene.dim.pin': 'ثبّت السطوع لهذه الجلسة',
  'c4.scene.dim.restored': 'يعود السطوع لمدة {seconds} ثانية بعد آخر لمسة.',
  'c4.scene.dim.floor': 'لا ينزل أبدًا تحت {floor} من قيمته الأولى، فيبقى النص مقروءًا.',
  'c4.scene.name.label': 'اسم المشهد',
  'c4.scene.name.refused':
    'هذا الاسم لا يُعرض: اسم المشهد لا يجوز أن يدّعي فائدة، وقواعد الوقت لا تسمح بنصيحة عن وقت العمل أو النوم.',
  'c4.scene.name.prohibited': 'هذا الاسم لا يُعرض: {phrases}.',
  'c4.scene.window.now': 'الآن: {window}',
  'c4.scene.window.morning': 'صباح',
  'c4.scene.window.afternoon': 'ظهر',
  'c4.scene.window.evening': 'مساء',
  'c4.scene.window.night': 'ليل',
  'c4.scene.window.invalid':
    'كل ساعة من الساعات الأربع يجب أن تكون ساعة كاملة من ٠ إلى ٢٣، ولا تتطابق اثنتان منها.',
  'c4.scene.window.variantNone': 'هذا المشهد بوجه واحد، فيبدو كما هو في أي ساعة.',
  'c4.scene.room.label': 'وقت الغرفة',
  'c4.scene.room.host': 'الغرفة المشتركة تعرض وقت هذا الجهاز، موسومًا كوقت الغرفة.',
  'c4.scene.room.off': 'وقت هذا الجهاز لا يُعرض لأي شخص آخر.',
  'c4.scene.extend.title': 'مدّ هذه الجلسة',
  'c4.scene.extend.minutes': 'أضف {minutes} دقيقة',
  'c4.scene.extend.planned': 'المخطط الآن: {minutes} دقيقة',
  'c4.scene.extend.list': 'التمديدات حتى الآن: {list}',
  'c4.scene.extend.max': 'تقبل الجلسة {count} تمديدات على الأكثر، و{minutes} دقيقة في المجموع.',
  'c4.scene.extend.refused': 'لم يُضف: {reason}',
  'c4.scene.extend.idle': 'ابدأ جلسة ليُطبَّق التمديد عليها أثناء عملها.',
  'c4.scene.daySplit.title': 'هذه الجلسة تعبر منتصف الليل',
  'c4.scene.daySplit.line': '{day}: {minutes} دقيقة',
  'c4.scene.note.clockChange': 'تغيّرت ساعة الجهاز أثناء هذه الجلسة.',
  'c4.scene.dayTotals.title': 'وقت التركيز حسب اليوم',
  'c4.scene.dayTotals.empty': 'لا جلسات بعد، فلا شيء لتقسيمه على الأيام.',
  'c4.scene.dayTotals.row': '{minutes} دقيقة',
  'settings.focus.scene.clock.label': 'الساعة على مشهد التركيز',
  'settings.focus.scene.clock.description':
    'مغلقة افتراضيًا. وقت الجهاز فقط، بالتنسيق الذي تختاره، وليس الوقت المتبقي في الجلسة أبدًا.',
  'settings.focus.scene.dim.label': 'تعتيم مشهد التركيز',
  'settings.focus.scene.dim.description':
    'مغلق افتراضيًا. يخفت المشهد مع تقدّم الجلسة، ويتوقف عند حد مقروء، وتعيده اللمسة لحظة.',
  'settings.focus.scene.name.label': 'اسم مشهد التركيز',
  'settings.focus.scene.name.description':
    'ما يُسمى به هذا المشهد على شاشة الجلسة. الاسم الذي يدّعي فائدة، أو ينصح بوقت للعمل أو النوم، لا يُعرض.',
  'settings.focus.scene.window-morning.label': 'يبدأ الصباح عند',
  'settings.focus.scene.window-morning.description':
    'الساعة المحلية التي تبدأ عندها نافذة الصباح. إعداد عرض فقط: لا يغيّر شيئًا في الجلسة.',
  'settings.focus.scene.window-afternoon.label': 'يبدأ الظهر عند',
  'settings.focus.scene.window-afternoon.description':
    'الساعة المحلية التي تبدأ عندها نافذة الظهر. إعداد عرض فقط: لا يغيّر شيئًا في الجلسة.',
  'settings.focus.scene.window-evening.label': 'يبدأ المساء عند',
  'settings.focus.scene.window-evening.description':
    'الساعة المحلية التي تبدأ عندها نافذة المساء. إعداد عرض فقط: لا يغيّر شيئًا في الجلسة.',
  'settings.focus.scene.window-night.label': 'يبدأ الليل عند',
  'settings.focus.scene.window-night.description':
    'الساعة المحلية التي تبدأ عندها نافذة الليل، وتمتد بعد منتصف الليل. إعداد عرض فقط: لا يغيّر شيئًا في الجلسة.',
}
