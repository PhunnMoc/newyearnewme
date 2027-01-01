package com.phunnmoc.newyearnewme.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.phunnmoc.newyearnewme.domain.SavingRank
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalTime
import java.time.format.DateTimeFormatter

private val Context.chronicleDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "chronicle_snapshot_store"
)

object ChronicleDeepLinks {
    const val SCHEME = "newyearnewme"
    const val TODAY = "newyearnewme://today"
    const val HOME = "newyearnewme://home"
    const val STUDY = "newyearnewme://study"
    const val HEALTH = "newyearnewme://health"
    const val SAVING = "newyearnewme://saving"
    const val SETTINGS = "newyearnewme://settings"

    fun routeFromUri(uri: String?): String = when {
        uri == null -> "today"
        uri.contains("today", ignoreCase = true) -> "today"
        uri.contains("home", ignoreCase = true) -> "home"
        uri.contains("study", ignoreCase = true) -> "study"
        uri.contains("health", ignoreCase = true) -> "health"
        uri.contains("saving", ignoreCase = true) -> "saving"
        uri.contains("settings", ignoreCase = true) -> "settings"
        else -> "today"
    }
}

@Serializable
data class WidgetStudyItem(
    val title: String,
    val isCompleted: Boolean,
    val dateLabel: String = "",
)

@Serializable
data class WidgetDeadlineItem(
    val title: String,
    val isDone: Boolean,
)

@Serializable
data class WidgetSnapshot(
    val isSignedIn: Boolean = true,
    val isPreviewMode: Boolean = true,
    val year: Int = 2026,
    val currentMonth: Int = 12,
    val yearTimePercent: Int = 0,
    val goalCompletionPercent: Int = 0,
    val completedGoals: Int = 0,
    val totalGoals: Int = 0,
    val monthlyCompletionDots: List<Boolean> = List(12) { false },
    val upcomingDeadlines: List<WidgetDeadlineItem> = emptyList(),
    // Study (F2)
    val todayResearchItems: List<WidgetStudyItem> = emptyList(),
    val learningCount: Int = 0,
    val masteredCount: Int = 0,
    val totalStudyCards: Int = 0,
    val dueReviewCount: Int = 0,
    // Health (F3)
    val gymCount: Int = 0,
    val gymTarget: Int = 3,
    val gymStreak: Int = 0,
    val eatingOutCount: Int = 0,
    val eatingOutLimit: Int = 1,
    val cleanEatingStreak: Int = 0,
    val isHealthFrozen: Boolean = false,
    val currentWeightKg: Double? = null,
    val targetWeightKg: Double = 65.0,
    // Saving (F4)
    val latestSavingMonth: Int = 12,
    val latestSavingAmount: Long = 0L,
    val latestSavingRank: SavingRank = SavingRank.NONE,
    val latestStandardProgressPercent: Int = 0,
    val yearTotalSaved: Long = 0L,
    val standardMonthsCount: Int = 0,
    // Sync metadata
    val lastSyncedLabel: String = "--:--",
)

class WidgetSnapshotStore(private val context: Context) {
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private val snapshotKey = stringPreferencesKey("widget_snapshot_json")
    private val localStateKey = stringPreferencesKey("local_preview_state_json")

    val snapshotFlow: Flow<WidgetSnapshot> = context.chronicleDataStore.data.map { prefs ->
        decodeSnapshot(prefs[snapshotKey])
    }

    suspend fun readSnapshot(): WidgetSnapshot {
        val prefs = context.chronicleDataStore.data.first()
        return decodeSnapshot(prefs[snapshotKey])
    }

    suspend fun saveSnapshot(snapshot: WidgetSnapshot) {
        val stamped = snapshot.copy(
            lastSyncedLabel = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))
        )
        context.chronicleDataStore.edit { prefs ->
            prefs[snapshotKey] = json.encodeToString(stamped)
        }
    }

    suspend fun readRawLocalState(): String? {
        return context.chronicleDataStore.data.first()[localStateKey]
    }

    suspend fun saveRawLocalState(rawJson: String) {
        context.chronicleDataStore.edit { prefs ->
            prefs[localStateKey] = rawJson
        }
    }

    private fun decodeSnapshot(raw: String?): WidgetSnapshot {
        if (raw.isNullOrBlank()) return WidgetSnapshot()
        return runCatching { json.decodeFromString<WidgetSnapshot>(raw) }
            .getOrDefault(WidgetSnapshot())
    }
}
