/**
 * Message keys with the prefix notifications, notif, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const en: Record<string, string> = {
  'notif.page.title': 'Notification Center',
  'notif.page.subtitle':
    'You decide what may reach you, when, and how much. Everything that was delivered, or held back, is listed honestly.',
  'notif.loadError.title': "Couldn't load notification settings",
  'notif.loadError.body':
    "The settings service didn't respond. Retry in a moment. Nothing was changed.",
  'notif.gate.reason': 'OS delivery of the channels below',
  'notif.master.label': 'Allow notifications',
  'notif.master.description':
    "Master switch. Off means Learning HUB never contacts your device's notification system. In-app banners still work.",
  'notif.usedToday': '{used} of {cap} OS notifications used today.',
  'notif.dnd.title': 'Do not disturb',
  'notif.dnd.active': 'active · {left}',
  'notif.dnd.off': 'Turn off Do not disturb',
  'notif.dnd.1h': '1 hour',
  'notif.dnd.3h': '3 hours',
  'notif.dnd.until_tomorrow_morning': 'Until tomorrow morning',
  'notif.left.m': '{m}m',
  'notif.left.hm': '{h}h {m}m',
  'notif.quiet.label': 'Quiet hours',
  'notif.quiet.description':
    'OS notifications are held during this window. They never queue up overnight, so nothing waits for you in the morning.',
  'notif.quiet.from': 'From',
  'notif.quiet.until': 'Until',
  'notif.cap.label': 'Daily OS notification cap',
  'notif.cap.hint':
    'After this many OS notifications in one day, the rest are held until tomorrow.',
  'notif.cat.reviews': 'Reviews & streaks',
  'notif.cat.focus': 'Focus',
  'notif.cat.curriculum': 'Curriculum',
  'notif.cat.forms': 'Forms',
  'notif.cat.system': 'System',
  'notif.delivery.label': 'Delivery',
  'notif.delivery.aria': 'Delivery surface for {name}',
  'notif.delivery.os': 'OS notification',
  'notif.delivery.inApp': 'In-app only',
  'notif.test': 'Test',
  'notif.test.body': '{description} (test)',
  'notif.save.failed.title': 'Saving failed',
  'notif.save.failed.body':
    "Your changes are kept on screen. Press Save again when you're back online.",
  'notif.save': 'Save preferences',
  'notif.unsaved': 'Unsaved changes',
  'notif.saved': 'Saved.',
  'notif.announce.saved': 'Notification preferences saved.',
  'notif.announce.saveFailed': 'Could not save preferences. Check your connection and try again.',
  'notif.announce.testSent': 'Test notification sent for {name}.',
  'notif.announce.testFailed': 'Could not display the test for {name}. Check the permission below.',
  'notif.history.title': 'Recent activity',
  'notif.history.sub': 'delivered and held, newest first',
  'notif.history.empty':
    'Nothing yet. Deliveries and suppressed notifications appear here as they happen.',
  'notif.history.note': 'Suppressed notifications are listed too. Nothing is hidden from you.',
  'notif.decision.deliver': 'Delivered',
  'notif.decision.suppress_master': 'Suppressed: notifications off',
  'notif.decision.suppress_dnd': 'Suppressed: do not disturb',
  'notif.decision.suppress_quiet_hours': 'Suppressed: quiet hours',
  'notif.decision.suppress_channel': 'Suppressed: channel off',
  'notif.decision.suppress_channel_hours': 'Suppressed: channel hours',
  'notif.decision.suppress_cap': 'Suppressed: daily cap',
  'notif.channel.review_due.title': 'Reviews due',
  'notif.channel.review_due.description': 'Your daily spaced-repetition queue is ready.',
  'notif.channel.streak_saver.title': 'Streak saver',
  'notif.channel.streak_saver.description':
    'A gentle evening warning before your streak is at risk.',
  'notif.channel.break_reminder.title': 'Break time',
  'notif.channel.break_reminder.description':
    'Suggests a break after a long continuous focus stretch.',
  'notif.channel.focus_complete.title': 'Focus timer finished',
  'notif.channel.focus_complete.description':
    'Fires the moment a focus session completes, even when the app is in the background.',
  'notif.channel.break_complete.title': 'Break over',
  'notif.channel.break_complete.description': 'Nudges you back when a scheduled break ends.',
  'notif.channel.max_focus.title': 'Max Focus lock',
  'notif.channel.max_focus.description':
    'Fires when a Max Focus lock engages and when it unlocks: timer, PIN exit, battery or tamper.',
  'notif.channel.curriculum_nudge.title': 'Curriculum nudge',
  'notif.channel.curriculum_nudge.description': 'A course you have not touched in a while.',
  'notif.channel.idea_resurface.title': 'Idea resurfacing',
  'notif.channel.idea_resurface.description':
    'Resurfaces a decayed idea or note for deliberate reconsideration.',
  'notif.channel.exam_countdown.title': 'Exam countdown',
  'notif.channel.exam_countdown.description': 'Milestone warnings as an exam approaches.',
  'notif.channel.friction_checkin.title': 'Friction check-in',
  'notif.channel.friction_checkin.description': 'A check-in after catching repeated distractions.',
  'notif.channel.achievement.title': 'Achievements',
  'notif.channel.achievement.description': 'Celebrate streaks, badges and milestones.',
  'notif.channel.form_responses.title': 'Form responses',
  'notif.channel.form_responses.description':
    'A digest (or one note each, if you choose) when a form of yours gets responses.',
  'notif.channel.league.title': 'League results',
  'notif.channel.league.description':
    'Round wins, promotions and relegations in your study leagues.',
  'notifications.channel.review_due.description': 'Reminds you when cards are due',
  'notifications.channel.review_due.maxFrequency': 'At most once per due batch',
  'notifications.channel.review_due.offConsequence': 'You will not be told when reviews are due',
  'notifications.channel.streak_saver.description': 'Warns you before a streak would break',
  'notifications.channel.streak_saver.maxFrequency': 'At most once a day',
  'notifications.channel.streak_saver.offConsequence':
    'You will not get a warning before a streak breaks',
  'notifications.channel.break_reminder.description': 'Suggests a break during long sessions',
  'notifications.channel.break_reminder.maxFrequency': 'At most once per session hour',
  'notifications.channel.break_reminder.offConsequence':
    'No break suggestions during long sessions',
  'notifications.channel.curriculum_nudge.description': 'Nudges you to continue a curriculum',
  'notifications.channel.curriculum_nudge.maxFrequency': 'At most once a day',
  'notifications.channel.curriculum_nudge.offConsequence': 'No nudges to continue your curriculum',
  'notifications.channel.idea_resurface.description': 'Brings back an old idea to revisit',
  'notifications.channel.idea_resurface.maxFrequency': 'At most once a day',
  'notifications.channel.idea_resurface.offConsequence':
    'Old ideas stay buried until you open them',
  'notifications.channel.friction_checkin.description': 'Asks how a hard session went',
  'notifications.channel.friction_checkin.maxFrequency': 'At most once a day',
  'notifications.channel.friction_checkin.offConsequence': 'No check-ins after hard sessions',
  'notifications.channel.exam_countdown.description': 'Counts down to an exam date',
  'notifications.channel.exam_countdown.maxFrequency': 'At most once a day',
  'notifications.channel.exam_countdown.offConsequence': 'No countdown before your exams',
  'notifications.channel.focus_complete.description': 'Tells you a focus timer ended',
  'notifications.channel.focus_complete.maxFrequency': 'Once per timer',
  'notifications.channel.focus_complete.offConsequence':
    'You will not be told when a focus timer ends',
  'notifications.channel.break_complete.description': 'Tells you a break ended',
  'notifications.channel.break_complete.maxFrequency': 'Once per break',
  'notifications.channel.break_complete.offConsequence': 'You will not be told when a break ends',
  'notifications.channel.max_focus.description': 'Tells you a maximum focus limit was reached',
  'notifications.channel.max_focus.maxFrequency': 'Once per session',
  'notifications.channel.max_focus.offConsequence': 'No alert when you reach your focus limit',
  'notifications.channel.collab_mention.description':
    'Tells you when someone mentions you in a comment on a page you can read',
  'notifications.channel.collab_mention.maxFrequency': 'Once per mention',
  'notifications.channel.collab_mention.offConsequence':
    'You will not be told when someone mentions you',
  'notifications.channel.collab_reply.description':
    'Tells you when someone replies in a comment thread you are part of',
  'notifications.channel.collab_reply.maxFrequency': 'Once per reply',
  'notifications.channel.collab_reply.offConsequence':
    'You will not be told about replies in your comment threads',
  'notifications.channel.collab_resolution.description':
    'Tells you when a comment thread you are part of is resolved or reopened',
  'notifications.channel.collab_resolution.maxFrequency': 'Once per resolution or reopening',
  'notifications.channel.collab_resolution.offConsequence':
    'You will not be told when your comment threads are resolved or reopened',
  'notifications.channel.collab_access_granted.description':
    'Tells you when you are given access to a page or workspace',
  'notifications.channel.collab_access_granted.maxFrequency': 'Once per grant of access',
  'notifications.channel.collab_access_granted.offConsequence':
    'You will not be told when you are given access',
  'notifications.channel.collab_access_removed.description':
    'Tells you when your access to a page or workspace is removed',
  'notifications.channel.collab_access_removed.maxFrequency': 'Once per removal of access',
  'notifications.channel.collab_access_removed.offConsequence':
    'You will not be told when your access is removed',
  'notifications.channel.collab_assignment.description':
    'Tells you when a comment assigns you something to do',
  'notifications.channel.collab_assignment.maxFrequency': 'Once per assignment',
  'notifications.channel.collab_assignment.offConsequence':
    'You will not be told when a comment assigns you a task',
  'notifications.channel.collab_review_request.description':
    'Tells you when someone asks you to review a page',
  'notifications.channel.collab_review_request.maxFrequency': 'Once per request',
  'notifications.channel.collab_review_request.offConsequence':
    'You will not be told when someone asks you to review a page',
  'notifications.channel.achievement.description': 'Announces an achievement you earned',
  'notifications.channel.achievement.maxFrequency': 'Once per achievement',
  'notifications.channel.achievement.offConsequence': 'Achievements show only inside the app',
  'notifications.channel.capture_waiting.description':
    'Tells you how many shared captures are waiting to send, or that one could not be sent',
  'notifications.channel.capture_waiting.maxFrequency': 'One notice that updates its count',
  'notifications.channel.capture_waiting.offConsequence':
    'You will not be told when a shared capture is waiting or fails to send',
  'notifications.channel.league.description': 'Reports league results and rank changes',
  'notifications.channel.league.maxFrequency': 'At most once a week',
  'notifications.channel.league.offConsequence': 'League results show only inside the app',
  'notifications.channel.form_responses.description': 'Tells you a form got new responses',
  'notifications.channel.form_responses.maxFrequency': 'At most once an hour per form',
  'notifications.channel.form_responses.offConsequence':
    'You will not hear about new form responses',
  'notifications.extras.channels.title': 'What each channel does',
  'notifications.extras.channels.frequency': 'Most often',
  'notifications.extras.channels.ifOff': 'If you turn it off',
  'notifications.extras.channels.hours': 'Only between',
  'notifications.extras.channels.hoursTo': 'and',
  'notifications.extras.channels.hoursClear': 'No limit',
  'notifications.extras.channels.hoursNote': 'Narrows the day. Quiet hours still apply.',
  'notifications.extras.history.title': 'Why did I not get it?',
  'notifications.extras.history.retention': 'Held notifications are kept for {days} days.',
  'notifications.extras.history.empty': 'Nothing was held back.',
  'notifications.extras.history.more': 'Show more',
  'notifications.snooze.action': 'Remind me later',
  'notifications.snooze.1h': 'In 1 hour',
  'notifications.snooze.3h': 'In 3 hours',
  'notifications.snooze.until_tomorrow_morning': 'Tomorrow morning',
  'notifications.snooze.title': 'Snoozed',
  'notifications.snooze.empty': 'Nothing is snoozed.',
  'notifications.snooze.cancel': 'Cancel snooze',
  'notifications.snooze.returns': 'Returns {time}',
  'notifications.snooze.failed': 'Could not snooze this. Try again.',
  'notifications.snooze.not-snoozable': 'This kind of notification cannot be snoozed.',
  'notifications.snooze.done': 'Snoozed. It will come back once.',
  'notifications.snooze.back': 'Back now',
  'notifications.channel.billing_renewal.description':
    'The renewal date before a charge, the two trial reminders, the resume after a pause and the end of a cancelled period.',
  'notifications.channel.billing_renewal.maxFrequency':
    'One reminder per renewal, two mails per trial, one notice per pause.',
  'notifications.channel.billing_renewal.offConsequence':
    'You would only learn about a charge from your own records.',
}
