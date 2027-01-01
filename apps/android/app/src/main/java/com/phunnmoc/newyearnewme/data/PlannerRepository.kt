package com.phunnmoc.newyearnewme.data

import android.content.Context
import com.google.firebase.Timestamp
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.ListenerRegistration
import com.phunnmoc.newyearnewme.domain.FixedExpenseItem
import com.phunnmoc.newyearnewme.domain.GoalCategory
import com.phunnmoc.newyearnewme.domain.GoalProgressCalculator
import com.phunnmoc.newyearnewme.domain.GoalStatus
import com.phunnmoc.newyearnewme.domain.HealthStreakCalculator
import com.phunnmoc.newyearnewme.domain.InboxStatus
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.KanbanColumn
import com.phunnmoc.newyearnewme.domain.MonthlySavingLog
import com.phunnmoc.newyearnewme.domain.ReviewQueueCalculator
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.domain.SavingRankCalculator
import com.phunnmoc.newyearnewme.domain.StudyCard
import com.phunnmoc.newyearnewme.domain.StudyInboxItem
import com.phunnmoc.newyearnewme.domain.StudyOutputType
import com.phunnmoc.newyearnewme.domain.StudySession
import com.phunnmoc.newyearnewme.domain.UserSettings
import com.phunnmoc.newyearnewme.domain.VariableSavingEntry
import com.phunnmoc.newyearnewme.domain.WeeklyHealthLog
import com.phunnmoc.newyearnewme.domain.YearlyGoal
import com.phunnmoc.newyearnewme.widget.refreshAllChronicleWidgets
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Date
import java.util.UUID
import kotlin.math.roundToLong

@Serializable
data class PlannerState(
    val settings: UserSettings = UserSettings(),
    val goals: List<YearlyGoal> = emptyList(),
    val studyCards: List<StudyCard> = emptyList(),
    val studyInbox: List<StudyInboxItem> = emptyList(),
    val studySessions: List<StudySession> = emptyList(),
    val weeklyHealth: List<WeeklyHealthLog> = emptyList(),
    val monthlySavings: List<MonthlySavingLog> = emptyList(),
    val isDarkTheme: Boolean = true,
    val planYear: Int = LocalDate.now().year,
    val monthlyIncomeMillions: Double = 32.0,
    val livingCostMillions: Double = 10.0,
    val variableEntries: List<VariableSavingEntry> = emptyList(),
    val studiedToday60m: Boolean = true,
    val remindDailyCheckIn: Boolean = true,
    val remindLightReview: Boolean = true,
    val enableQuickVariableWidget: Boolean = true,
)

data class AuthUiState(
    val isConfigured: Boolean = false,
    val isSignedIn: Boolean = true,
    val uid: String? = null,
    val userName: String = "Minh Nguyễn",
    val userEmail: String = "minh.nguyen@gmail.com",
    val isSigningIn: Boolean = false,
    val error: String? = null,
)

/**
 * Dual-mode repository:
 * - Syncs with Cloud Firestore under `users/{uid}/...` when Firebase is configured & signed in.
 * - Persists locally in DataStore with realistic seed data in Local Preview mode.
 * - Always rebuilds WidgetSnapshot in DataStore & refreshes all 4 Glance Widgets after mutations
 *   or when `refreshFromRemote()` is triggered by the widget ↻ Reload button.
 */
class PlannerRepository(
    private val context: Context,
    private val firebase: FirebaseClient,
    val snapshotStore: WidgetSnapshotStore,
) {
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private val _state = MutableStateFlow(seedPreviewState())
    val state: StateFlow<PlannerState> = _state.asStateFlow()

    private val _authState = MutableStateFlow(buildAuthUiState())
    val authState: StateFlow<AuthUiState> = _authState.asStateFlow()

    private val repoScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val activeListeners = mutableListOf<ListenerRegistration>()
    private var listeningUid: String? = null
    private var listeningYear: Int? = null

    init {
        firebase.auth?.addAuthStateListener {
            _authState.value = buildAuthUiState(
                isSigningIn = false,
                error = _authState.value.error,
            )
            if (firebase.currentUid == null) {
                stopRealtimeSync()
            }
        }
    }

    private fun buildAuthUiState(
        isSigningIn: Boolean = false,
        error: String? = null,
    ): AuthUiState {
        val currentUser = firebase.auth?.currentUser
        val configured = firebase.isConfigured
        val signedIn = !configured || currentUser != null
        return AuthUiState(
            isConfigured = configured,
            isSignedIn = signedIn,
            uid = currentUser?.uid,
            userName = currentUser?.displayName?.takeIf { it.isNotBlank() }
                ?: currentUser?.email?.substringBefore("@")
                ?: "Minh Nguyễn",
            userEmail = currentUser?.email?.takeIf { it.isNotBlank() }
                ?: "minh.nguyen@gmail.com",
            isSigningIn = isSigningIn,
            error = error,
        )
    }

    val isFirebaseConfigured: Boolean
        get() = firebase.isConfigured

    val isSignedIn: Boolean
        get() = !firebase.isConfigured || firebase.currentUid != null

    val currentUserName: String
        get() = _authState.value.userName

    val currentUserEmail: String
        get() = _authState.value.userEmail

    suspend fun signInWithGoogle(activityContext: Context) {
        val auth = firebase.auth
        if (auth == null) {
            _authState.value = _authState.value.copy(
                error = "Chưa cấu hình google-services.json cho Firebase.",
            )
            return
        }
        _authState.value = _authState.value.copy(isSigningIn = true, error = null)
        val result = GoogleAuthHelper.signIn(activityContext, auth)
        if (result.isSuccess) {
            _authState.value = buildAuthUiState(isSigningIn = false, error = null)
            startRealtimeSync()
            runCatching { refreshFromRemote() }
        } else {
            _authState.value = buildAuthUiState(
                isSigningIn = false,
                error = result.exceptionOrNull()?.message ?: "Đăng nhập Google thất bại.",
            )
        }
    }

    suspend fun switchGoogleAccount(activityContext: Context) {
        GoogleAuthHelper.clearCredentialState(context)
        signInWithGoogle(activityContext)
    }

    suspend fun initialize() {
        if (firebase.isConfigured && firebase.currentUid != null) {
            startRealtimeSync()
            runCatching { refreshFromRemote() }
        } else if (!firebase.isConfigured) {
            val savedRaw = snapshotStore.readRawLocalState()
            val loaded = if (savedRaw != null) {
                runCatching { json.decodeFromString<PlannerState>(savedRaw) }
                    .getOrDefault(seedPreviewState())
            } else {
                seedPreviewState()
            }
            _state.value = loaded
            syncWidgetSnapshot(loaded, pushGlanceUpdate = true)
        }
    }

    fun startRealtimeSync() {
        val db = firebase.firestore ?: return
        val uid = firebase.currentUid ?: return
        val year = _state.value.planYear
        if (listeningUid == uid && listeningYear == year && activeListeners.isNotEmpty()) {
            return
        }
        stopRealtimeSync()
        listeningUid = uid
        listeningYear = year

        val today = LocalDate.now()
        val weekInfo = IsoWeek.fromDate(today)
        val userRef = db.collection("users").document(uid)

        fun applyRemotePatch(patch: (PlannerState) -> PlannerState) {
            val updated = patch(_state.value)
            _state.value = updated
            repoScope.launch {
                runCatching { syncWidgetSnapshot(updated, pushGlanceUpdate = true) }
            }
        }

        activeListeners += userRef.collection("goals")
            .whereEqualTo("year", year)
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val goals = snap.documents.mapNotNull { doc ->
                    val title = doc.getString("title") ?: return@mapNotNull null
                    YearlyGoal(
                        id = doc.id,
                        year = (doc.getLong("year") ?: year.toLong()).toInt(),
                        month = (doc.getLong("month") ?: 1L).toInt(),
                        title = title,
                        category = parseGoalCategory(doc.getString("category")),
                        status = parseGoalStatus(doc.getString("status")),
                        rolledFromMonth = doc.getLong("rolledFromMonth")?.toInt(),
                        linkedStudyCardId = doc.getString("linkedStudyCardId"),
                        order = (doc.getLong("order") ?: 0L).toInt(),
                    )
                }.sortedWith(compareBy<YearlyGoal> { it.month }.thenBy { it.order })
                applyRemotePatch { it.copy(goals = goals) }
            }

        activeListeners += userRef.collection("studyCards")
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val cards = snap.documents.mapNotNull { doc ->
                    val title = doc.getString("title") ?: return@mapNotNull null
                    StudyCard(
                        id = doc.id,
                        folderId = doc.getString("folderId") ?: "",
                        title = title,
                        column = parseKanbanColumn(doc.getString("column")),
                        estimatedMinutes = (doc.getLong("estimatedMinutes") ?: 60L).toInt(),
                        outputType = parseOutputType(doc.getString("outputType")),
                        outputNote = doc.getString("outputNote") ?: "",
                        masteredAtEpochMs = doc.getTimestamp("masteredAt")?.toDate()?.time,
                        nextReviewAtEpochMs = doc.getTimestamp("nextReviewAt")?.toDate()?.time,
                        reviewIntervalDays = doc.getLong("reviewIntervalDays")?.toInt(),
                        pinnedGoalId = doc.getString("pinnedGoalId"),
                        order = (doc.getLong("order") ?: 0L).toInt(),
                    )
                }
                applyRemotePatch { it.copy(studyCards = cards) }
            }

        activeListeners += userRef.collection("studyInbox")
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val inbox = snap.documents.mapNotNull { doc ->
                    val content = doc.getString("content") ?: return@mapNotNull null
                    StudyInboxItem(
                        id = doc.id,
                        content = content,
                        source = doc.getString("source") ?: "web",
                        status = when (doc.getString("status")) {
                            "converted" -> InboxStatus.CONVERTED
                            "dismissed" -> InboxStatus.DISMISSED
                            else -> InboxStatus.PENDING
                        },
                        createdAtEpochMs = doc.getTimestamp("createdAt")?.toDate()?.time ?: System.currentTimeMillis(),
                    )
                }.sortedByDescending { it.createdAtEpochMs }
                applyRemotePatch { it.copy(studyInbox = inbox) }
            }

        activeListeners += userRef.collection("studySessions")
            .whereEqualTo("weekKey", weekInfo.weekKey)
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val sessions = snap.documents.mapNotNull { doc ->
                    val title = doc.getString("cardTitleSnapshot") ?: return@mapNotNull null
                    StudySession(
                        id = doc.id,
                        cardId = doc.getString("cardId") ?: "",
                        cardTitleSnapshot = title,
                        folderColorSnapshot = doc.getString("folderColorSnapshot") ?: "blue",
                        weekKey = doc.getString("weekKey") ?: weekInfo.weekKey,
                        date = doc.getString("date") ?: today.format(DateTimeFormatter.ISO_LOCAL_DATE),
                        isCompleted = doc.getBoolean("isCompleted") ?: false,
                    )
                }
                applyRemotePatch { it.copy(studySessions = sessions) }
            }

        activeListeners += userRef.collection("weeklyHealth")
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val weeklyHealth = snap.documents.map { doc ->
                    WeeklyHealthLog(
                        weekKey = doc.getString("weekKey") ?: doc.id,
                        year = (doc.getLong("year") ?: year.toLong()).toInt(),
                        isoWeek = (doc.getLong("isoWeek") ?: weekInfo.isoWeek.toLong()).toInt(),
                        gymCount = (doc.getLong("gymCount") ?: 0L).toInt(),
                        eatingOutCount = (doc.getLong("eatingOutCount") ?: 0L).toInt(),
                        weightKg = doc.getDouble("weightKg"),
                        isFrozen = doc.getBoolean("isFrozen") ?: false,
                        hasCheckedIn = doc.getBoolean("hasCheckedIn") ?: false,
                    )
                }
                applyRemotePatch { it.copy(weeklyHealth = weeklyHealth) }
            }

        activeListeners += userRef.collection("monthlySavings")
            .whereEqualTo("year", year)
            .addSnapshotListener { snap, _ ->
                if (snap == null) return@addSnapshotListener
                val savings = snap.documents.map { doc ->
                    MonthlySavingLog(
                        monthKey = doc.getString("monthKey") ?: doc.id,
                        year = (doc.getLong("year") ?: year.toLong()).toInt(),
                        month = (doc.getLong("month") ?: 1L).toInt(),
                        income = doc.getLong("income") ?: 0L,
                        fixedExpensesSnapshot = emptyList(),
                        fixedExpensesTotal = doc.getLong("fixedExpensesTotal") ?: 0L,
                        otherExpenses = doc.getLong("otherExpenses") ?: 0L,
                        savedAmount = doc.getLong("savedAmount") ?: 0L,
                        standardThresholdSnapshot = doc.getLong("standardThresholdSnapshot") ?: 10_000_000L,
                        rankSnapshot = parseSavingRank(doc.getString("rankSnapshot")),
                    )
                }.sortedBy { it.month }
                applyRemotePatch { it.copy(monthlySavings = savings) }
            }
    }

    fun stopRealtimeSync() {
        activeListeners.forEach { runCatching { it.remove() } }
        activeListeners.clear()
        listeningUid = null
        listeningYear = null
    }

    suspend fun refreshFromRemote(): WidgetSnapshot {
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (!firebase.isConfigured || db == null || uid == null) {
            val snapshot = buildSnapshot(
                state = _state.value,
                isSignedIn = !firebase.isConfigured,
                isPreviewMode = !firebase.isConfigured,
            )
            snapshotStore.saveSnapshot(snapshot)
            refreshAllChronicleWidgets(context)
            return snapshot
        }

        val today = LocalDate.now()
        val year = _state.value.planYear
        val weekInfo = IsoWeek.fromDate(today)
        val userRef = db.collection("users").document(uid)

        val goalsSnap = userRef.collection("goals").whereEqualTo("year", year).get().await()
        val goals = goalsSnap.documents.mapNotNull { doc ->
            val title = doc.getString("title") ?: return@mapNotNull null
            YearlyGoal(
                id = doc.id,
                year = (doc.getLong("year") ?: year.toLong()).toInt(),
                month = (doc.getLong("month") ?: 1L).toInt(),
                title = title,
                category = parseGoalCategory(doc.getString("category")),
                status = parseGoalStatus(doc.getString("status")),
                rolledFromMonth = doc.getLong("rolledFromMonth")?.toInt(),
                linkedStudyCardId = doc.getString("linkedStudyCardId"),
                order = (doc.getLong("order") ?: 0L).toInt(),
            )
        }

        val cardsSnap = userRef.collection("studyCards").get().await()
        val studyCards = cardsSnap.documents.mapNotNull { doc ->
            val title = doc.getString("title") ?: return@mapNotNull null
            StudyCard(
                id = doc.id,
                folderId = doc.getString("folderId") ?: "",
                title = title,
                column = parseKanbanColumn(doc.getString("column")),
                estimatedMinutes = (doc.getLong("estimatedMinutes") ?: 60L).toInt(),
                outputType = parseOutputType(doc.getString("outputType")),
                outputNote = doc.getString("outputNote") ?: "",
                masteredAtEpochMs = doc.getTimestamp("masteredAt")?.toDate()?.time,
                nextReviewAtEpochMs = doc.getTimestamp("nextReviewAt")?.toDate()?.time,
                reviewIntervalDays = doc.getLong("reviewIntervalDays")?.toInt(),
                pinnedGoalId = doc.getString("pinnedGoalId"),
                order = (doc.getLong("order") ?: 0L).toInt(),
            )
        }

        val inboxSnap = userRef.collection("studyInbox").get().await()
        val studyInbox = inboxSnap.documents.mapNotNull { doc ->
            val content = doc.getString("content") ?: return@mapNotNull null
            StudyInboxItem(
                id = doc.id,
                content = content,
                source = doc.getString("source") ?: "web",
                status = when (doc.getString("status")) {
                    "converted" -> InboxStatus.CONVERTED
                    "dismissed" -> InboxStatus.DISMISSED
                    else -> InboxStatus.PENDING
                },
                createdAtEpochMs = doc.getTimestamp("createdAt")?.toDate()?.time ?: System.currentTimeMillis(),
            )
        }.sortedByDescending { it.createdAtEpochMs }

        val sessionsSnap = userRef.collection("studySessions")
            .whereEqualTo("weekKey", weekInfo.weekKey)
            .get()
            .await()
        val sessions = sessionsSnap.documents.mapNotNull { doc ->
            val title = doc.getString("cardTitleSnapshot") ?: return@mapNotNull null
            StudySession(
                id = doc.id,
                cardId = doc.getString("cardId") ?: "",
                cardTitleSnapshot = title,
                folderColorSnapshot = doc.getString("folderColorSnapshot") ?: "blue",
                weekKey = doc.getString("weekKey") ?: weekInfo.weekKey,
                date = doc.getString("date") ?: today.format(DateTimeFormatter.ISO_LOCAL_DATE),
                isCompleted = doc.getBoolean("isCompleted") ?: false,
            )
        }

        val healthSnap = userRef.collection("weeklyHealth").get().await()
        val weeklyHealth = healthSnap.documents.map { doc ->
            WeeklyHealthLog(
                weekKey = doc.getString("weekKey") ?: doc.id,
                year = (doc.getLong("year") ?: year.toLong()).toInt(),
                isoWeek = (doc.getLong("isoWeek") ?: weekInfo.isoWeek.toLong()).toInt(),
                gymCount = (doc.getLong("gymCount") ?: 0L).toInt(),
                eatingOutCount = (doc.getLong("eatingOutCount") ?: 0L).toInt(),
                weightKg = doc.getDouble("weightKg"),
                isFrozen = doc.getBoolean("isFrozen") ?: false,
                hasCheckedIn = doc.getBoolean("hasCheckedIn") ?: false,
            )
        }

        val savingsSnap = userRef.collection("monthlySavings")
            .whereEqualTo("year", year)
            .get()
            .await()
        val savings = savingsSnap.documents.map { doc ->
            MonthlySavingLog(
                monthKey = doc.getString("monthKey") ?: doc.id,
                year = (doc.getLong("year") ?: year.toLong()).toInt(),
                month = (doc.getLong("month") ?: 1L).toInt(),
                income = doc.getLong("income") ?: 0L,
                fixedExpensesSnapshot = emptyList(),
                fixedExpensesTotal = doc.getLong("fixedExpensesTotal") ?: 0L,
                otherExpenses = doc.getLong("otherExpenses") ?: 0L,
                savedAmount = doc.getLong("savedAmount") ?: 0L,
                standardThresholdSnapshot = doc.getLong("standardThresholdSnapshot") ?: 10_000_000L,
                rankSnapshot = parseSavingRank(doc.getString("rankSnapshot")),
            )
        }

        val updated = _state.value.copy(
            goals = goals,
            studyCards = studyCards,
            studyInbox = studyInbox,
            studySessions = sessions,
            weeklyHealth = weeklyHealth,
            monthlySavings = savings,
        )
        _state.value = updated
        val snapshot = buildSnapshot(updated, isSignedIn = true, isPreviewMode = false)
        snapshotStore.saveSnapshot(snapshot)
        refreshAllChronicleWidgets(context)
        return snapshot
    }

    // --- F1.3: Home quick actions ---
    suspend fun toggleGoalDone(goalId: String) {
        val nextGoals = _state.value.goals.map { g ->
            if (g.id == goalId) {
                g.copy(status = if (g.status == GoalStatus.DONE) GoalStatus.TODO else GoalStatus.DONE)
            } else g
        }
        val target = nextGoals.firstOrNull { it.id == goalId }
        updateState { it.copy(goals = nextGoals) }
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null && target != null) {
            db.collection("users").document(uid).collection("goals").document(goalId)
                .update(
                    mapOf(
                        "status" to target.status.name.lowercase(),
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    suspend fun addQuickGoal(title: String, month: Int, category: GoalCategory) {
        val trimmed = title.trim()
        if (trimmed.isEmpty()) return
        val year = _state.value.planYear
        val id = "g-${UUID.randomUUID().toString().take(8)}"
        val goal = YearlyGoal(
            id = id,
            year = year,
            month = month.coerceIn(1, 12),
            title = trimmed,
            category = category,
            status = GoalStatus.TODO,
            order = _state.value.goals.count { it.month == month },
        )
        updateState { it.copy(goals = it.goals + goal) }
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null) {
            db.collection("users").document(uid).collection("goals").document(id)
                .set(
                    mapOf(
                        "id" to id,
                        "year" to goal.year,
                        "month" to goal.month,
                        "title" to goal.title,
                        "category" to goal.category.name.lowercase(),
                        "status" to "todo",
                        "order" to goal.order,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    // --- F2.4: Study (Braindump -> Web Inbox, All-day Weekly Research, Review Queue) ---
    suspend fun submitBraindump(content: String) {
        val trimmed = content.trim()
        if (trimmed.isEmpty()) return
        val id = "in-${UUID.randomUUID().toString().take(8)}"
        val nowMs = System.currentTimeMillis()
        val item = StudyInboxItem(
            id = id,
            content = trimmed,
            source = "android",
            status = InboxStatus.PENDING,
            createdAtEpochMs = nowMs,
        )
        updateState { it.copy(studyInbox = listOf(item) + it.studyInbox) }
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null) {
            db.collection("users").document(uid).collection("studyInbox").document(id)
                .set(
                    mapOf(
                        "id" to id,
                        "content" to trimmed,
                        "source" to "android",
                        "status" to "pending",
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    suspend fun toggleStudySessionCompleted(sessionId: String) {
        val next = _state.value.studySessions.map { s ->
            if (s.id == sessionId) s.copy(isCompleted = !s.isCompleted) else s
        }
        val target = next.firstOrNull { it.id == sessionId }
        updateState { it.copy(studySessions = next) }
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null && target != null) {
            db.collection("users").document(uid).collection("studySessions").document(sessionId)
                .update(
                    mapOf(
                        "isCompleted" to target.isCompleted,
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    suspend fun completeReviewQueueCard(cardId: String) {
        val nowMs = System.currentTimeMillis()
        var updatedScheduleInterval = 60
        var updatedNextMs = nowMs
        val nextCards = _state.value.studyCards.map { card ->
            if (card.id == cardId) {
                val schedule = ReviewQueueCalculator.nextSchedule(nowMs, card.reviewIntervalDays)
                updatedScheduleInterval = schedule.reviewIntervalDays
                updatedNextMs = schedule.nextReviewAtEpochMs
                card.copy(
                    reviewIntervalDays = schedule.reviewIntervalDays,
                    nextReviewAtEpochMs = schedule.nextReviewAtEpochMs,
                )
            } else card
        }
        updateState { it.copy(studyCards = nextCards) }
        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null) {
            db.collection("users").document(uid).collection("studyCards").document(cardId)
                .update(
                    mapOf(
                        "reviewIntervalDays" to updatedScheduleInterval,
                        "nextReviewAt" to Timestamp(Date(updatedNextMs)),
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    // --- F3.2: Health check-in (Gym, Eating Out, Freeze, Weight) ---
    suspend fun updateCurrentWeekHealth(transform: (WeeklyHealthLog) -> WeeklyHealthLog) {
        val weekInfo = IsoWeek.fromDate(LocalDate.now())
        val existing = _state.value.weeklyHealth.firstOrNull { it.weekKey == weekInfo.weekKey }
            ?: WeeklyHealthLog(
                weekKey = weekInfo.weekKey,
                year = weekInfo.isoYear,
                isoWeek = weekInfo.isoWeek,
                hasCheckedIn = true,
            )
        val updated = transform(existing).copy(
            gymCount = transform(existing).gymCount.coerceAtLeast(0),
            eatingOutCount = transform(existing).eatingOutCount.coerceAtLeast(0),
            hasCheckedIn = true,
        )
        val nextLogs = _state.value.weeklyHealth
            .filterNot { it.weekKey == weekInfo.weekKey } + updated
        updateState { it.copy(weeklyHealth = nextLogs) }

        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null) {
            val payload = mutableMapOf<String, Any>(
                "weekKey" to updated.weekKey,
                "year" to updated.year,
                "isoWeek" to updated.isoWeek,
                "gymCount" to updated.gymCount,
                "eatingOutCount" to updated.eatingOutCount,
                "isFrozen" to updated.isFrozen,
                "hasCheckedIn" to updated.hasCheckedIn,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
            if (updated.weightKg != null) {
                payload["weightKg"] = updated.weightKg
            }
            db.collection("users").document(uid)
                .collection("weeklyHealth")
                .document(updated.weekKey)
                .set(payload)
        }
    }

    // --- F4.2: Saving monthly check-in ---
    suspend fun saveMonthlySaving(month: Int, income: Long, fixedTotal: Long, otherExpenses: Long) {
        val year = LocalDate.now().year
        val safeMonth = month.coerceIn(1, 12)
        val monthKey = "$year-${safeMonth.toString().padStart(2, '0')}"
        val thresholds = _state.value.settings.savingRanks
        val saved = SavingRankCalculator.savedAmount(income, fixedTotal, otherExpenses)
        val rank = SavingRankCalculator.rank(saved, thresholds)
        val log = MonthlySavingLog(
            monthKey = monthKey,
            year = year,
            month = safeMonth,
            income = income.coerceAtLeast(0L),
            fixedExpensesSnapshot = _state.value.settings.fixedExpenses,
            fixedExpensesTotal = fixedTotal.coerceAtLeast(0L),
            otherExpenses = otherExpenses.coerceAtLeast(0L),
            savedAmount = saved,
            standardThresholdSnapshot = thresholds.bronze,
            rankSnapshot = rank,
        )
        val next = _state.value.monthlySavings.filterNot { it.monthKey == monthKey } + log
        updateState { it.copy(monthlySavings = next.sortedBy { s -> s.month }) }

        val db = firebase.firestore
        val uid = firebase.currentUid
        if (db != null && uid != null) {
            db.collection("users").document(uid)
                .collection("monthlySavings")
                .document(monthKey)
                .set(
                    mapOf(
                        "monthKey" to log.monthKey,
                        "year" to log.year,
                        "month" to log.month,
                        "income" to log.income,
                        "fixedExpensesSnapshot" to log.fixedExpensesSnapshot.map {
                            mapOf("id" to it.id, "name" to it.name, "amount" to it.amount)
                        },
                        "fixedExpensesTotal" to log.fixedExpensesTotal,
                        "otherExpenses" to log.otherExpenses,
                        "savedAmount" to log.savedAmount,
                        "standardThresholdSnapshot" to log.standardThresholdSnapshot,
                        "rankSnapshot" to log.rankSnapshot.name.lowercase(),
                        "updatedAt" to FieldValue.serverTimestamp(),
                    )
                )
        }
    }

    // --- Stitch UI Preferences, Quick Check-in & Saving Variable Widget ---
    suspend fun toggleDarkTheme() {
        updateState { it.copy(isDarkTheme = !it.isDarkTheme) }
    }

    suspend fun setDarkTheme(dark: Boolean) {
        updateState { it.copy(isDarkTheme = dark) }
    }

    suspend fun setPlanYear(year: Int) {
        val clamped = year.coerceIn(2000, 2100)
        updateState { it.copy(planYear = clamped) }
        if (firebase.isConfigured && firebase.currentUid != null) {
            startRealtimeSync()
        }
    }

    suspend fun toggleStudiedToday() {
        updateState { it.copy(studiedToday60m = !it.studiedToday60m) }
    }

    suspend fun updateLivingCost(millions: Double) {
        val safeMillions = millions.coerceAtLeast(0.0)
        val today = LocalDate.now()
        val year = _state.value.planYear
        val month = today.monthValue
        val monthKey = "$year-${month.toString().padStart(2, '0')}"

        updateState { cur ->
            val updated = cur.copy(livingCostMillions = safeMillions)
            recalculateCurrentMonthSaving(updated, year, month, monthKey)
        }
        _state.value.monthlySavings.firstOrNull { it.monthKey == monthKey }?.let {
            persistMonthlySaving(it)
        }
    }

    suspend fun addVariableSavingEntry(note: String, deltaMillions: Double) {
        if (deltaMillions == 0.0) return
        val today = LocalDate.now()
        val year = _state.value.planYear
        val month = today.monthValue
        val monthKey = "$year-${month.toString().padStart(2, '0')}"
        val cleanNote = note.trim().ifEmpty {
            if (deltaMillions > 0) "Thu thêm" else "Phát sinh"
        }
        val entry = VariableSavingEntry(
            id = "ve-${UUID.randomUUID().toString().take(8)}",
            monthKey = monthKey,
            note = cleanNote,
            deltaMillions = deltaMillions,
            createdAtEpochMs = System.currentTimeMillis(),
        )
        updateState { cur ->
            val updated = cur.copy(variableEntries = listOf(entry) + cur.variableEntries)
            recalculateCurrentMonthSaving(updated, year, month, monthKey)
        }
        _state.value.monthlySavings.firstOrNull { it.monthKey == monthKey }?.let {
            persistMonthlySaving(it)
        }
    }

    private fun persistMonthlySaving(log: MonthlySavingLog) {
        val db = firebase.firestore ?: return
        val uid = firebase.currentUid ?: return
        db.collection("users").document(uid)
            .collection("monthlySavings").document(log.monthKey)
            .set(
                mapOf(
                    "monthKey" to log.monthKey,
                    "year" to log.year,
                    "month" to log.month,
                    "income" to log.income,
                    "fixedExpensesSnapshot" to log.fixedExpensesSnapshot.map {
                        mapOf("id" to it.id, "name" to it.name, "amount" to it.amount)
                    },
                    "fixedExpensesTotal" to log.fixedExpensesTotal,
                    "otherExpenses" to log.otherExpenses,
                    "savedAmount" to log.savedAmount,
                    "standardThresholdSnapshot" to log.standardThresholdSnapshot,
                    "rankSnapshot" to log.rankSnapshot.name.lowercase(),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            )
    }

    suspend fun toggleReminder(key: String) {
        updateState { cur ->
            when (key) {
                "daily_checkin" -> cur.copy(remindDailyCheckIn = !cur.remindDailyCheckIn)
                "light_review" -> cur.copy(remindLightReview = !cur.remindLightReview)
                "quick_variable_widget" -> cur.copy(enableQuickVariableWidget = !cur.enableQuickVariableWidget)
                else -> cur
            }
        }
    }

    suspend fun signOut() {
        stopRealtimeSync()
        runCatching { firebase.auth?.signOut() }
        GoogleAuthHelper.clearCredentialState(context)
        _authState.value = buildAuthUiState(isSigningIn = false, error = null)
        syncWidgetSnapshot(_state.value, pushGlanceUpdate = true)
    }

    private fun recalculateCurrentMonthSaving(
        state: PlannerState,
        year: Int,
        month: Int,
        monthKey: String,
    ): PlannerState {
        val monthVarMillions = state.variableEntries
            .filter { it.monthKey == monthKey }
            .sumOf { it.deltaMillions }
        val incomeVnd = (state.monthlyIncomeMillions * 1_000_000.0).roundToLong()
        val fixedVnd = (state.livingCostMillions * 1_000_000.0).roundToLong()
        // Negative variable delta increases otherExpenses; positive reduces it (or adds to net saved).
        val netSavedVnd = ((state.monthlyIncomeMillions - state.livingCostMillions + monthVarMillions) * 1_000_000.0)
            .roundToLong()
        val otherExpensesVnd = (incomeVnd - fixedVnd - netSavedVnd).coerceAtLeast(0L)
        val thresholds = state.settings.savingRanks
        val rank = SavingRankCalculator.rank(netSavedVnd, thresholds)
        val log = MonthlySavingLog(
            monthKey = monthKey,
            year = year,
            month = month,
            income = incomeVnd,
            fixedExpensesSnapshot = state.settings.fixedExpenses,
            fixedExpensesTotal = fixedVnd,
            otherExpenses = otherExpensesVnd,
            savedAmount = netSavedVnd,
            standardThresholdSnapshot = thresholds.gold,
            rankSnapshot = rank,
        )
        val nextSavings = state.monthlySavings.filterNot { it.monthKey == monthKey } + log
        return state.copy(monthlySavings = nextSavings.sortedBy { it.month })
    }

    private suspend fun updateState(reducer: (PlannerState) -> PlannerState) {
        val next = reducer(_state.value)
        _state.value = next
        if (!firebase.isConfigured) {
            snapshotStore.saveRawLocalState(json.encodeToString(next))
        }
        syncWidgetSnapshot(next, pushGlanceUpdate = true)
    }

    private suspend fun syncWidgetSnapshot(state: PlannerState, pushGlanceUpdate: Boolean) {
        val snapshot = buildSnapshot(
            state = state,
            isSignedIn = isSignedIn,
            isPreviewMode = !firebase.isConfigured,
        )
        snapshotStore.saveSnapshot(snapshot)
        if (pushGlanceUpdate) {
            refreshAllChronicleWidgets(context)
        }
    }

    fun buildSnapshot(
        state: PlannerState,
        isSignedIn: Boolean,
        isPreviewMode: Boolean,
    ): WidgetSnapshot {
        val today = LocalDate.now()
        val todayStr = today.format(DateTimeFormatter.ISO_LOCAL_DATE)
        val year = state.planYear
        val month = today.monthValue
        val weekInfo = IsoWeek.fromDate(today)
        val nowMs = System.currentTimeMillis()

        val yearGoals = state.goals.filter { it.year == year }
        val timeProgress = GoalProgressCalculator.yearTimeProgress(year, today)
        val goalSummary = GoalProgressCalculator.goalCompletion(yearGoals)
        val monthDots = (1..12).map { m ->
            val mGoals = yearGoals.filter { it.month == m }
            mGoals.isNotEmpty() && mGoals.all { it.status == GoalStatus.DONE }
        }
        val upcomingDeadlines = yearGoals
            .filter { it.month >= month && it.status != GoalStatus.DONE }
            .sortedWith(compareBy<YearlyGoal> { it.month }.thenBy { it.order })
            .take(2)
            .map { WidgetDeadlineItem(title = it.title, isDone = false) }

        val weekSessions = state.studySessions.filter { it.weekKey == weekInfo.weekKey }
        val todayOrWeekSessions = weekSessions
            .sortedWith(compareByDescending<StudySession> { it.date == todayStr }.thenBy { it.date })
            .take(2)
            .map {
                WidgetStudyItem(
                    title = it.cardTitleSnapshot,
                    isCompleted = it.isCompleted,
                    dateLabel = it.date.takeLast(5),
                )
            }
        val dueReviews = state.studyCards.count { ReviewQueueCalculator.isDue(it, nowMs) }

        val streaks = HealthStreakCalculator.calculate(state.weeklyHealth, weekInfo.weekKey)
        val currentHealth = state.weeklyHealth.firstOrNull { it.weekKey == weekInfo.weekKey }
        val latestWeight = state.weeklyHealth
            .filter { it.weightKg != null }
            .maxByOrNull { it.weekKey }
            ?.weightKg

        val yearSavings = state.monthlySavings.filter { it.year == year }
        val savingSummary = SavingRankCalculator.yearSummary(yearSavings)
        val latestSaving = yearSavings.maxByOrNull { it.month }

        return WidgetSnapshot(
            isSignedIn = isSignedIn,
            isPreviewMode = isPreviewMode,
            year = year,
            currentMonth = month,
            yearTimePercent = timeProgress.percent,
            goalCompletionPercent = goalSummary.percent,
            completedGoals = goalSummary.completed,
            totalGoals = goalSummary.total,
            monthlyCompletionDots = monthDots,
            upcomingDeadlines = upcomingDeadlines,
            todayResearchItems = todayOrWeekSessions,
            learningCount = state.studyCards.count { it.column == KanbanColumn.LEARNING },
            masteredCount = state.studyCards.count { it.column == KanbanColumn.MASTERED },
            totalStudyCards = state.studyCards.size,
            dueReviewCount = dueReviews,
            gymCount = currentHealth?.gymCount ?: 0,
            gymTarget = HealthStreakCalculator.GYM_WEEKLY_TARGET,
            gymStreak = streaks.gymStreak,
            eatingOutCount = currentHealth?.eatingOutCount ?: 0,
            eatingOutLimit = HealthStreakCalculator.EATING_OUT_WEEKLY_LIMIT,
            cleanEatingStreak = streaks.cleanEatingStreak,
            isHealthFrozen = currentHealth?.isFrozen ?: false,
            currentWeightKg = latestWeight,
            targetWeightKg = state.settings.weightGoal.targetKg,
            latestSavingMonth = latestSaving?.month ?: month,
            latestSavingAmount = latestSaving?.savedAmount ?: 0L,
            latestSavingRank = latestSaving?.rankSnapshot ?: SavingRank.NONE,
            latestStandardProgressPercent = SavingRankCalculator.standardProgressPercent(
                latestSaving?.savedAmount ?: 0L,
                latestSaving?.standardThresholdSnapshot ?: state.settings.savingRanks.bronze,
            ),
            yearTotalSaved = savingSummary.totalSaved,
            standardMonthsCount = savingSummary.standardMonthsCount,
        )
    }

    private fun seedPreviewState(): PlannerState {
        val today = LocalDate.now()
        val year = today.year
        val month = today.monthValue
        val currentMonthKey = "$year-${month.toString().padStart(2, '0')}"
        val weekInfo = IsoWeek.fromDate(today)
        val prev1 = IsoWeek.previousWeekKey(weekInfo.weekKey)
        val prev2 = IsoWeek.previousWeekKey(prev1)
        val weekDates = IsoWeek.weekDates(weekInfo.weekKey)
        val nowMs = System.currentTimeMillis()
        val pastDueMs = nowMs - 2 * 86_400_000L

        val fixed = listOf(
            FixedExpenseItem("fe-1", "Tiền nhà", 5_500_000L),
            FixedExpenseItem("fe-2", "Điện nước & Internet", 1_500_000L),
            FixedExpenseItem("fe-3", "Gửi gia đình", 3_000_000L),
        )
        return PlannerState(
            settings = UserSettings(fixedExpenses = fixed),
            planYear = year,
            isDarkTheme = true,
            monthlyIncomeMillions = 32.0,
            livingCostMillions = 10.0,
            studiedToday60m = true,
            variableEntries = listOf(
                VariableSavingEntry("ve-1", currentMonthKey, "Ăn ngoài", -0.2, nowMs - 3_600_000L),
                VariableSavingEntry("ve-2", currentMonthKey, "Di chuyển & phát sinh", -1.3, nowMs - 86_400_000L),
            ),
            goals = listOf(
                YearlyGoal("g1", year, 1, "Chốt OKR năm & thiết lập thói quen", GoalCategory.OTHER, GoalStatus.DONE),
                YearlyGoal("g2", year, 2, "IELTS Reading Mock 7.5", GoalCategory.STUDY, GoalStatus.DONE),
                YearlyGoal("g3", year, month, "Hoàn thành System Design: Caching", GoalCategory.STUDY, GoalStatus.IN_PROGRESS),
                YearlyGoal("g4", year, month, "Chốt sổ tiết kiệm Hạng Vàng", GoalCategory.SAVING, GoalStatus.TODO),
                YearlyGoal("g5", year, month, "Duy trì Gym 3 buổi/tuần", GoalCategory.HEALTH, GoalStatus.IN_PROGRESS),
            ),
            studyCards = listOf(
                StudyCard(
                    id = "sc-1",
                    folderId = "f-cert",
                    title = "System Design: Caching & CDN",
                    column = KanbanColumn.LEARNING,
                    outputType = StudyOutputType.MINI_PROJECT,
                ),
                StudyCard(
                    id = "sc-2",
                    folderId = "f-lang",
                    title = "IELTS Speaking Part 2",
                    column = KanbanColumn.LEARNING,
                    outputType = StudyOutputType.DEMO,
                ),
                StudyCard(
                    id = "sc-4",
                    folderId = "f-design",
                    title = "Design Tokens & Editorial Grid",
                    column = KanbanColumn.LEARNING,
                    outputType = StudyOutputType.SUMMARY,
                ),
                StudyCard(
                    id = "sc-3",
                    folderId = "f-books",
                    title = "Deep Work — Cal Newport",
                    column = KanbanColumn.MASTERED,
                    outputType = StudyOutputType.SUMMARY,
                    outputNote = "5 nguyên tắc block 90p mỗi sáng",
                    nextReviewAtEpochMs = pastDueMs,
                    reviewIntervalDays = 30,
                ),
                StudyCard(
                    id = "sc-5",
                    folderId = "f-cert",
                    title = "Consistent Hashing & Sharding",
                    column = KanbanColumn.MASTERED,
                    outputType = StudyOutputType.SUMMARY,
                    outputNote = "Ring hash và virtual nodes",
                    nextReviewAtEpochMs = pastDueMs - 86_400_000L,
                    reviewIntervalDays = 30,
                ),
            ),
            studyInbox = listOf(
                StudyInboxItem("in-1", "Bài viết Jetpack Glance SizeMode.Responsive", "android", InboxStatus.PENDING),
            ),
            studySessions = listOf(
                StudySession("ss-1", "sc-1", "System Design: Caching & CDN", "amber", weekInfo.weekKey, weekDates[0], true),
                StudySession("ss-2", "sc-2", "IELTS Speaking Part 2", "blue", weekInfo.weekKey, weekDates[2], false),
                StudySession("ss-3", "sc-4", "Design Tokens & Editorial Grid", "purple", weekInfo.weekKey, weekDates[4], false),
            ),
            weeklyHealth = listOf(
                WeeklyHealthLog(prev2, year, IsoWeek.parseKey(prev2)!!.second, gymCount = 3, eatingOutCount = 1, weightKg = 68.9, hasCheckedIn = true),
                WeeklyHealthLog(prev1, year, IsoWeek.parseKey(prev1)!!.second, gymCount = 4, eatingOutCount = 0, weightKg = 68.5, hasCheckedIn = true),
                WeeklyHealthLog(weekInfo.weekKey, weekInfo.isoYear, weekInfo.isoWeek, gymCount = 2, eatingOutCount = 0, weightKg = 68.2, hasCheckedIn = true),
            ),
            monthlySavings = listOf(
                MonthlySavingLog("$year-01", year, 1, 28_000_000L, fixed, 10_000_000L, 2_000_000L, 16_000_000L, 10_000_000L, SavingRank.SILVER),
                MonthlySavingLog("$year-02", year, 2, 25_000_000L, fixed, 10_000_000L, 3_000_000L, 12_000_000L, 10_000_000L, SavingRank.BRONZE),
                MonthlySavingLog("$year-03", year, 3, 36_000_000L, fixed, 10_000_000L, 4_000_000L, 22_000_000L, 10_000_000L, SavingRank.GOLD),
                MonthlySavingLog(currentMonthKey, year, month, 32_000_000L, fixed, 10_000_000L, 1_500_000L, 20_500_000L, 20_000_000L, SavingRank.GOLD),
            ).distinctBy { it.monthKey }.sortedBy { it.month },
        )
    }

    private fun parseGoalCategory(raw: String?): GoalCategory = when (raw) {
        "study" -> GoalCategory.STUDY
        "health" -> GoalCategory.HEALTH
        "saving" -> GoalCategory.SAVING
        else -> GoalCategory.OTHER
    }

    private fun parseGoalStatus(raw: String?): GoalStatus = when (raw) {
        "done" -> GoalStatus.DONE
        "in_progress" -> GoalStatus.IN_PROGRESS
        else -> GoalStatus.TODO
    }

    private fun parseKanbanColumn(raw: String?): KanbanColumn = when (raw) {
        "learning" -> KanbanColumn.LEARNING
        "reviewing" -> KanbanColumn.REVIEWING
        "mastered" -> KanbanColumn.MASTERED
        else -> KanbanColumn.PLANNED
    }

    private fun parseOutputType(raw: String?): StudyOutputType = when (raw) {
        "mini_project" -> StudyOutputType.MINI_PROJECT
        "demo" -> StudyOutputType.DEMO
        else -> StudyOutputType.SUMMARY
    }

    private fun parseSavingRank(raw: String?): SavingRank = when (raw) {
        "bronze" -> SavingRank.BRONZE
        "silver" -> SavingRank.SILVER
        "gold" -> SavingRank.GOLD
        "diamond" -> SavingRank.DIAMOND
        else -> SavingRank.NONE
    }
}
