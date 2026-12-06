package dev.learninghub.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * StudyWidgetStore — the widget's own copy of what the app last published.
 *
 * SharedPreferences, not a file or a database: the widget process reads this while the app is not
 * running, from a BroadcastReceiver's short budget, and a `SharedPreferences` read of three small
 * strings is the cheapest thing available. The webview's OPFS database is not reachable from here
 * at all, which is the whole reason the app publishes a snapshot instead.
 *
 * Both blobs are written whole and read defensively: a config from a newer build, or a half-written
 * value after a crash, must degrade to the defaults rather than crash the launcher's widget host.
 */
object StudyWidgetStore {
  private const val PREFS = "learning_hub_widgets"
  private const val KEY_CONFIG = "config"
  private const val KEY_SNAPSHOT = "snapshot"
  private const val KEY_PUBLISHED_AT = "publishedAtMillis"

  /** The config the settings page saved, or the defaults before anyone opened that page. */
  data class Config(
    val content: List<String>,
    val accent: String,
    val theme: String,
    val density: String,
    val refreshMinutes: Int,
  )

  private val DEFAULT_CONTENT = listOf("due", "next")

  fun defaultConfig(): Config =
    Config(
      content = DEFAULT_CONTENT,
      accent = "indigo",
      theme = "system",
      density = "comfortable",
      refreshMinutes = 30,
    )

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun readConfig(context: Context): Config {
    val raw = prefs(context).getString(KEY_CONFIG, null) ?: return defaultConfig()
    return try {
      parseConfig(JSONObject(raw))
    } catch (e: Exception) {
      defaultConfig()
    }
  }

  fun writeConfig(context: Context, config: Config) {
    val json =
      JSONObject()
        .put("content", JSONArray(config.content))
        .put("accent", config.accent)
        .put("theme", config.theme)
        .put("density", config.density)
        .put("refreshMinutes", config.refreshMinutes)
    prefs(context).edit().putString(KEY_CONFIG, json.toString()).apply()
  }

  /** Parse a config object that came over the bridge. Unknown values fall back, never throw. */
  fun parseConfig(json: JSONObject): Config {
    val defaults = defaultConfig()
    val content = mutableListOf<String>()
    val array = json.optJSONArray("content")
    if (array != null) {
      for (i in 0 until array.length()) {
        val id = array.optString(i, "")
        if (id.isNotEmpty() && !content.contains(id)) content.add(id)
      }
    }
    val accent = json.optString("accent", defaults.accent)
    val theme = json.optString("theme", defaults.theme)
    val density = json.optString("density", defaults.density)
    return Config(
      content = content,
      accent = if (accent in ACCENTS) accent else defaults.accent,
      theme = if (theme in THEMES) theme else defaults.theme,
      density = if (density in DENSITIES) density else defaults.density,
      refreshMinutes = clampRefresh(json.optInt("refreshMinutes", defaults.refreshMinutes)),
    )
  }

  /** The config as JSON, for the settings page to read back. */
  fun configJson(config: Config): JSONObject =
    JSONObject()
      .put("content", JSONArray(config.content))
      .put("accent", config.accent)
      .put("theme", config.theme)
      .put("density", config.density)
      .put("refreshMinutes", config.refreshMinutes)

  /** Read the published snapshot, or null when the app has never published one. */
  fun readSnapshot(context: Context): WidgetSnapshotData? {
    val p = prefs(context)
    val raw = p.getString(KEY_SNAPSHOT, null) ?: return null
    return try {
      parseSnapshot(JSONObject(raw), p.getLong(KEY_PUBLISHED_AT, 0L))
    } catch (e: Exception) {
      null
    }
  }

  fun writeSnapshot(context: Context, json: JSONObject) {
    val snapshot = parseSnapshot(json, 0L) ?: return
    prefs(context)
      .edit()
      .putString(KEY_SNAPSHOT, json.toString())
      .putLong(KEY_PUBLISHED_AT, snapshot.publishedAtMillis)
      .apply()
  }

  fun lastPublishedAt(context: Context): Long = prefs(context).getLong(KEY_PUBLISHED_AT, 0L)

  /**
   * Parse a published snapshot. `fallbackPublishedAt` is used when the payload carries no usable
   * `publishedAt` (an older shell), so a snapshot without a timestamp is still dated rather than
   * being treated as brand new.
   */
  fun parseSnapshot(json: JSONObject, fallbackPublishedAt: Long): WidgetSnapshotData? {
    val published = parseIsoMillis(json.optString("publishedAt", "")) ?: fallbackPublishedAt
    if (published <= 0L) return null
    val unavailable = mutableSetOf<String>()
    val list = json.optJSONArray("unavailable")
    if (list != null) {
      for (i in 0 until list.length()) {
        val id = list.optString(i, "")
        if (id.isNotEmpty()) unavailable.add(id)
      }
    }
    val next = json.optJSONObject("next")
    val nextKind = if (next != null) next.optString("kind", "").takeIf { it.isNotEmpty() } else null
    // `title` is JSON null for the kinds whose row text is app copy; only a non-null string is
    // the learner's own words.
    val nextTitle =
      if (next != null && next.has("title") && !next.isNull("title")) {
        next.optString("title", "").takeIf { it.isNotEmpty() }
      } else {
        null
      }
    return WidgetSnapshotData(
      publishedAtMillis = published,
      dueCount = json.optInt("dueCount", 0),
      reviewsToday = json.optInt("reviewsToday", 0),
      reviewTarget = json.optInt("reviewTarget", 0),
      streakCurrent = json.optInt("streakCurrent", 0),
      streakBest = json.optInt("streakBest", 0),
      xpToday = json.optInt("xpToday", 0),
      xpTotal = json.optInt("xpTotal", 0),
      focusMinutesToday = json.optInt("focusMinutesToday", 0),
      nextKind = nextKind,
      nextTitle = nextTitle,
      unavailable = unavailable,
    )
  }

  /**
   * Epoch millis from the ISO-8601 instant the app publishes (`Date.prototype.toISOString`).
   * `java.time` is available on API 26+ (minSdk is 26), so no desugaring is needed here.
   */
  fun parseIsoMillis(value: String): Long? =
    try {
      if (value.isEmpty()) {
        null
      } else {
        java.time.Instant.parse(value).toEpochMilli()
      }
    } catch (e: Exception) {
      null
    }

  /** The offered cadences, in minutes. Must match `WIDGET_REFRESH_MINUTES` on the web side. */
  private val REFRESH_OPTIONS = listOf(15, 30, 60, 180)

  private fun clampRefresh(minutes: Int): Int {
    if (minutes <= 0) return 30
    return REFRESH_OPTIONS.minByOrNull { kotlin.math.abs(it - minutes) } ?: 30
  }

  private val ACCENTS = setOf("indigo", "violet", "emerald", "amber", "rose")
  private val THEMES = setOf("system", "dark", "light")
  private val DENSITIES = setOf("compact", "comfortable")
}
