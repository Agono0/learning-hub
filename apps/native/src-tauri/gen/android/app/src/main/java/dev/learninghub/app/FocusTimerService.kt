package dev.learninghub.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.IBinder
import android.text.format.DateFormat
import java.util.Date

/**
 * FocusTimerService — the live countdown in the notification shade.
 *
 * The countdown is NOT drawn by this app. The notification carries an absolute end instant
 * (`setWhen(endsAt)` + `setUsesChronometer(true)` + `setChronometerCountDown(true)`) and SystemUI
 * renders the digits from it, once a second, on its own. That is the whole point: with the app
 * backgrounded, the WebView suspended or its process gone, the shade keeps counting at zero cost
 * to the battery. A per-second `NotificationManager.notify` would freeze the moment the app was
 * paused and would be rate-limited besides.
 *
 * The service exists for the three things a notification cannot do for itself: keep the
 * notification alive and non-dismissable while a block runs (a foreground service), apply Pause and
 * Stop from the shade to the same state the app uses, and take the countdown down when the block
 * ends. It does no periodic work of any kind.
 *
 * End handling uses `AlarmManager.setAndAllowWhileIdle` — inexact and permission-free (exact alarms
 * need `SCHEDULE_EXACT_ALARM`, which a study app has no business asking for). Doze can delay it, so
 * the *card* may linger a few minutes past the end; the digits it shows are never wrong, because
 * they come from the deadline, not from the alarm.
 */
class FocusTimerService : Service() {

    override fun onCreate() {
        super.onCreate()
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        // LOW: a running timer is information, not an event. No sound, no heads-up, no badge —
        // the app already has a channel for the completion alert, which goes through the web
        // layer's notification gate.
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.focus_timer_channel_name),
            NotificationManager.IMPORTANCE_LOW,
        )
        channel.description = getString(R.string.focus_timer_channel_description)
        channel.setShowBadge(false)
        channel.setSound(null, null)
        manager.createNotificationChannel(channel)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START, ACTION_UPDATE -> {
                val payload = intent.getStringExtra(EXTRA_PAYLOAD)
                if (payload != null) store(payload)
                // startForeground() FIRST, unconditionally: a service started with
                // startForegroundService() must reach it within five seconds even when the payload
                // turns out to be unusable, or the exit is a RemoteServiceException rather than a
                // clean stop.
                startForeground(NOTIFICATION_ID, buildNotification())
                if (readPhase() == null) {
                    stopForeground(STOP_FOREGROUND_REMOVE)
                    stopSelf()
                    return START_NOT_STICKY
                }
                armEndAlarm()
            }

            ACTION_PAUSE -> {
                pauseFromShade()
                return START_STICKY
            }

            ACTION_RESUME -> {
                resumeFromShade()
                return START_STICKY
            }

            ACTION_STOP -> {
                stopFromShade()
                return START_NOT_STICKY
            }

            ACTION_END -> {
                settleAtEnd()
                return START_NOT_STICKY
            }

            else -> {
                // Restarted by the system with a null intent (START_STICKY): rebuild from what was
                // stored. A block that ended while the process was gone is settled, not revived.
                // The service was foreground before the restart, so it has to be again immediately.
                startForeground(NOTIFICATION_ID, buildNotification())
                if (readPhase() == null) {
                    stopForeground(STOP_FOREGROUND_REMOVE)
                    stopSelf()
                    return START_NOT_STICKY
                }
                if (hasEnded()) {
                    settleAtEnd()
                    return START_NOT_STICKY
                }
                armEndAlarm()
            }
        }
        return START_STICKY
    }

    /* ---------------------------------------------------------------- */
    /* The notification                                                  */
    /* ---------------------------------------------------------------- */

    private fun buildNotification(): Notification {
        val phase = readPhase() ?: PHASE_FOCUSING
        val running = phase != PHASE_PAUSED
        val task = readTask()
        val title = when (phase) {
            PHASE_PAUSED -> getString(R.string.focus_timer_title_paused)
            PHASE_BREAKING -> getString(R.string.focus_timer_title_break)
            else -> getString(R.string.focus_timer_title_focus, readCycle() + 1)
        }

        val builder = Notification.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_focus_timer)
            .setContentTitle(title)
            .setSubText(getString(R.string.focus_timer_subtext))
            .setContentIntent(openAppIntent())
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(Notification.CATEGORY_STOPWATCH)
            .setVisibility(Notification.VISIBILITY_PUBLIC)

        if (running) {
            builder
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setWhen(readEndsAt() ?: System.currentTimeMillis())
                .setShowWhen(true)
            builder.setContentText(
                task ?: getString(R.string.focus_timer_text_ends, clockOfDay(readEndsAt())),
            )
        } else {
            val remaining = formatRemaining(readPausedRemaining())
            builder.setUsesChronometer(false).setShowWhen(false)
            builder.setContentText(
                if (task != null) {
                    getString(R.string.focus_timer_text_paused_task, remaining, task)
                } else {
                    getString(R.string.focus_timer_text_paused, remaining)
                },
            )
        }

        if (running) {
            builder.addAction(
                action(
                    R.drawable.ic_focus_pause,
                    R.string.focus_timer_action_pause,
                    ACTION_PAUSE,
                    REQUEST_PAUSE,
                ),
            )
        } else {
            builder.addAction(
                action(
                    R.drawable.ic_focus_play,
                    R.string.focus_timer_action_resume,
                    ACTION_RESUME,
                    REQUEST_RESUME,
                ),
            )
        }
        builder.addAction(
            action(R.drawable.ic_focus_stop, R.string.focus_timer_action_stop, ACTION_STOP, REQUEST_STOP),
        )
        return builder.build()
    }

    private fun action(iconRes: Int, labelRes: Int, actionName: String, requestCode: Int): Notification.Action {
        val intent = Intent(this, FocusTimerService::class.java).setAction(actionName)
        val pending = PendingIntent.getService(
            this,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return Notification.Action.Builder(
            Icon.createWithResource(this, iconRes),
            getString(labelRes),
            pending,
        ).build()
    }

    private fun openAppIntent(): PendingIntent {
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        return PendingIntent.getActivity(
            this,
            REQUEST_OPEN,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    /* ---------------------------------------------------------------- */
    /* Shade actions — the same transitions the app itself applies       */
    /* ---------------------------------------------------------------- */

    private fun pauseFromShade() {
        val endsAt = readEndsAt() ?: return
        val remaining = ((endsAt - System.currentTimeMillis()) / 1000).coerceAtLeast(0)
        storePaused(remaining)
        repaint()
        armEndAlarm()
        emitAction("pause")
    }

    private fun resumeFromShade() {
        val remaining = readPausedRemaining() ?: return
        storeRunning(System.currentTimeMillis() + remaining * 1000)
        repaint()
        armEndAlarm()
        emitAction("resume")
    }

    private fun stopFromShade() {
        // Park the action BEFORE the webview can hear it: whichever of the two gets there first,
        // the timer ends up stopped and neither path can leave it running.
        emitAction("stop")
        clearStored()
        cancelEndAlarm()
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(NOTIFICATION_ID)
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    /**
     * The block reached its deadline with no webview running it. The countdown card becomes a
     * quiet, dismissable "done" line and the foreground service lets go — the completion *alert*
     * belongs to the web layer's notification gate, which fires when the app next runs, and this
     * card is only the leftover the user can swipe away.
     */
    private fun settleAtEnd() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val done = Notification.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_focus_timer)
            .setContentTitle(getString(R.string.focus_timer_title_done))
            .setContentText(readTask() ?: getString(R.string.focus_timer_text_done))
            .setSubText(getString(R.string.focus_timer_subtext))
            .setContentIntent(openAppIntent())
            .setOngoing(false)
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(Notification.CATEGORY_STOPWATCH)
            .build()
        manager.notify(NOTIFICATION_ID, done)
        clearStored()
        stopForeground(STOP_FOREGROUND_DETACH)
        stopSelf()
    }

    private fun repaint() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification())
    }

    /** Tell the webview, and park the action for a webview that is not there to hear it. */
    private fun emitAction(action: String) {
        getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_PENDING_ACTION, action)
            .apply()
        FocusTimerNotificationPlugin.emitAction(action)
    }

    /* ---------------------------------------------------------------- */
    /* The end alarm                                                     */
    /* ---------------------------------------------------------------- */

    private fun armEndAlarm() {
        val alarm = getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        if (readPhase() == PHASE_PAUSED) {
            alarm.cancel(endAlarmIntent())
            return
        }
        val endsAt = readEndsAt() ?: return
        try {
            // Inexact and allowed while idle: no permission, and the digits above are already
            // exact because SystemUI reads them from the deadline.
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, endAlarmIntent())
        } catch (e: SecurityException) {
            // A platform that refuses it leaves a finished card up; the countdown is still right.
        }
    }

    private fun cancelEndAlarm() {
        val alarm = getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        alarm.cancel(endAlarmIntent())
    }

    private fun endAlarmIntent(): PendingIntent {
        val intent = Intent(this, FocusTimerService::class.java).setAction(ACTION_END)
        return PendingIntent.getService(
            this,
            REQUEST_END,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    /* ---------------------------------------------------------------- */
    /* Stored state — the deadline is the only truth                     */
    /* ---------------------------------------------------------------- */

    private fun prefs() = getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun store(payloadJson: String) {
        val json = try {
            org.json.JSONObject(payloadJson)
        } catch (e: org.json.JSONException) {
            return
        }
        val phase = json.optString("phase", PHASE_FOCUSING)
        val endsAt = if (json.isNull("endsAtMs")) null else json.optLong("endsAtMs")
        val paused = if (json.isNull("pausedRemainingSeconds")) {
            null
        } else {
            json.optLong("pausedRemainingSeconds")
        }
        prefs().edit()
            .putString(KEY_PHASE, phase)
            .putLong(KEY_ENDS_AT, endsAt ?: 0L)
            .putLong(KEY_PAUSED_REMAINING, paused ?: 0L)
            .putLong(KEY_CYCLE, json.optLong("cycle", 0))
            .putString(KEY_TASK, json.optString("task", ""))
            .apply()
    }

    private fun storePaused(remainingSeconds: Long) {
        // Remember which phase was paused: a paused break resumes as a break, and calling it
        // "Focus 3" until the webview corrects it would be a lie for the length of a shade look.
        prefs().edit()
            .putString(KEY_PAUSED_PHASE, readPhase() ?: PHASE_FOCUSING)
            .putString(KEY_PHASE, PHASE_PAUSED)
            .putLong(KEY_PAUSED_REMAINING, remainingSeconds)
            .apply()
    }

    private fun storeRunning(endsAt: Long) {
        val resumed = prefs().getString(KEY_PAUSED_PHASE, PHASE_FOCUSING) ?: PHASE_FOCUSING
        prefs().edit()
            .putString(KEY_PHASE, resumed)
            .putLong(KEY_ENDS_AT, endsAt)
            .putLong(KEY_PAUSED_REMAINING, 0L)
            .remove(KEY_PAUSED_PHASE)
            .apply()
    }

    private fun clearStored() {
        prefs().edit()
            .remove(KEY_PHASE)
            .remove(KEY_ENDS_AT)
            .remove(KEY_PAUSED_REMAINING)
            .remove(KEY_PAUSED_PHASE)
            .remove(KEY_CYCLE)
            .remove(KEY_TASK)
            .apply()
    }

    private fun readPhase(): String? = prefs().getString(KEY_PHASE, null)

    private fun readCycle(): Long = prefs().getLong(KEY_CYCLE, 0L)

    private fun readTask(): String? = prefs().getString(KEY_TASK, "")?.takeIf { it.isNotBlank() }

    private fun readEndsAt(): Long? = prefs().getLong(KEY_ENDS_AT, 0L).takeIf { it > 0L }

    private fun readPausedRemaining(): Long? =
        prefs().getLong(KEY_PAUSED_REMAINING, 0L).takeIf { it > 0L }

    private fun hasEnded(): Boolean {
        if (readPhase() == PHASE_PAUSED) return false
        val endsAt = readEndsAt() ?: return true
        return System.currentTimeMillis() >= endsAt
    }

    companion object {
        const val CHANNEL_ID = "focus_timer_countdown"
        const val NOTIFICATION_ID = 4712

        const val ACTION_START = "dev.learninghub.app.focus_timer.START"
        const val ACTION_UPDATE = "dev.learninghub.app.focus_timer.UPDATE"
        const val ACTION_PAUSE = "dev.learninghub.app.focus_timer.PAUSE"
        const val ACTION_RESUME = "dev.learninghub.app.focus_timer.RESUME"
        const val ACTION_STOP = "dev.learninghub.app.focus_timer.STOP"
        const val ACTION_END = "dev.learninghub.app.focus_timer.END"

        const val EXTRA_PAYLOAD = "payloadJson"

        private const val PREFS = "focus_timer_notification"
        private const val KEY_PHASE = "phase"
        private const val KEY_ENDS_AT = "endsAtMs"
        private const val KEY_PAUSED_REMAINING = "pausedRemainingSeconds"
        private const val KEY_PAUSED_PHASE = "pausedPhase"
        private const val KEY_CYCLE = "cycle"
        private const val KEY_TASK = "task"
        const val KEY_PENDING_ACTION = "pendingAction"

        private const val PHASE_FOCUSING = "focusing"
        private const val PHASE_BREAKING = "breaking"
        private const val PHASE_PAUSED = "paused"

        private const val REQUEST_OPEN = 1
        private const val REQUEST_PAUSE = 2
        private const val REQUEST_RESUME = 3
        private const val REQUEST_STOP = 4
        private const val REQUEST_END = 5

        /** Start (or move) the countdown. Called from the plugin while the app is in the foreground. */
        fun show(context: Context, payloadJson: String) {
            val intent = Intent(context, FocusTimerService::class.java)
                .setAction(ACTION_START)
                .putExtra(EXTRA_PAYLOAD, payloadJson)
            context.startForegroundService(intent)
        }

        /** Withdraw the countdown entirely (idle, cancelled, handed to another device). */
        fun hide(context: Context) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.cancel(NOTIFICATION_ID)
            context.stopService(Intent(context, FocusTimerService::class.java))
        }

        /** The action the shade took while no webview was listening, or null. */
        fun readPendingAction(context: Context): String? {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val action = prefs.getString(KEY_PENDING_ACTION, null) ?: return null
            prefs.edit().remove(KEY_PENDING_ACTION).apply()
            return action
        }

        /** mm:ss, or h:mm:ss past an hour — the frozen remainder a pause shows. */
        fun formatRemaining(seconds: Long?): String {
            val total = (seconds ?: 0L).coerceAtLeast(0L)
            val hours = total / 3600
            val minutes = (total % 3600) / 60
            val secs = total % 60
            return if (hours > 0) {
                String.format(java.util.Locale.US, "%d:%02d:%02d", hours, minutes, secs)
            } else {
                String.format(java.util.Locale.US, "%02d:%02d", minutes, secs)
            }
        }
    }

    private fun clockOfDay(endsAt: Long?): String {
        if (endsAt == null || endsAt <= 0L) return "--:--"
        return DateFormat.getTimeFormat(this).format(Date(endsAt))
    }
}
