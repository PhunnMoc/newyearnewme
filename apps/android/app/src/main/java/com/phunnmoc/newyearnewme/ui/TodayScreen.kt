package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Eco
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Restaurant
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.GoalCategory
import com.phunnmoc.newyearnewme.domain.GoalProgressCalculator
import com.phunnmoc.newyearnewme.domain.GoalStatus
import com.phunnmoc.newyearnewme.domain.HealthStreakCalculator
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.domain.SavingRankCalculator
import com.phunnmoc.newyearnewme.domain.StudySession
import com.phunnmoc.newyearnewme.domain.WeeklyHealthLog
import com.phunnmoc.newyearnewme.domain.YearlyGoal
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.DateTimeFormatter

@Composable
fun TodayScreen(
    state: PlannerState,
    onToggleStudiedToday: () -> Unit,
    onIncrementGym: () -> Unit,
    onIncrementEatingOut: () -> Unit,
    onSubmitBraindump: (String) -> Unit,
    onToggleSession: (String) -> Unit,
    onOpenHealth: () -> Unit,
    onOpenStudy: () -> Unit,
    onOpenSaving: () -> Unit,
    onOpenYear: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    val today = remember { LocalDate.now() }
    val dayOfWeekLabel = stringResource(
        when (today.dayOfWeek) {
            DayOfWeek.MONDAY -> R.string.day_monday
            DayOfWeek.TUESDAY -> R.string.day_tuesday
            DayOfWeek.WEDNESDAY -> R.string.day_wednesday
            DayOfWeek.THURSDAY -> R.string.day_thursday
            DayOfWeek.FRIDAY -> R.string.day_friday
            DayOfWeek.SATURDAY -> R.string.day_saturday
            DayOfWeek.SUNDAY -> R.string.day_sunday
        }
    )
    val dateHeader = remember(today, dayOfWeekLabel) {
        "$dayOfWeekLabel · ${today.format(DateTimeFormatter.ofPattern("dd/MM"))}"
    }
    val weekInfo = remember(today) { IsoWeek.fromDate(today) }
    val todayStr = remember(today) { today.format(DateTimeFormatter.ISO_LOCAL_DATE) }

    val currentHealth = state.weeklyHealth.firstOrNull { it.weekKey == weekInfo.weekKey }
        ?: WeeklyHealthLog(weekInfo.weekKey, weekInfo.isoYear, weekInfo.isoWeek)
    val streaks = remember(state.weeklyHealth, weekInfo.weekKey) {
        HealthStreakCalculator.calculate(state.weeklyHealth, weekInfo.weekKey)
    }
    val latestWeight = state.weeklyHealth
        .filter { it.weightKg != null }
        .maxByOrNull { it.weekKey }
        ?.weightKg

    val weekSessions = remember(state.studySessions, weekInfo.weekKey, todayStr) {
        state.studySessions
            .filter { it.weekKey == weekInfo.weekKey }
            .sortedWith(compareByDescending<StudySession> { it.date == todayStr }.thenBy { it.date })
            .take(2)
    }

    val year = state.planYear
    val month = today.monthValue
    val currentMonthKey = "$year-${month.toString().padStart(2, '0')}"
    val monthVarMillions = state.variableEntries
        .filter { it.monthKey == currentMonthKey }
        .sumOf { it.deltaMillions }
    val netMonthMillions = state.monthlyIncomeMillions - state.livingCostMillions + monthVarMillions
    val netMonthVnd = (netMonthMillions * 1_000_000.0).toLong()
    val currentRank = SavingRankCalculator.rank(netMonthVnd, state.settings.savingRanks)
    val yearSavings = state.monthlySavings.filter { it.year == year }
    val savingSummary = SavingRankCalculator.yearSummary(yearSavings)

    val yearGoals = state.goals.filter { it.year == year }
    val timeProgress = GoalProgressCalculator.yearTimeProgress(year, today)
    val goalSummary = GoalProgressCalculator.goalCompletion(yearGoals)
    val upcomingDeadlines = remember(yearGoals, month) {
        yearGoals
            .filter { it.month >= month && it.status != GoalStatus.DONE }
            .sortedWith(compareBy<YearlyGoal> { it.month }.thenBy { it.order })
            .take(2)
    }

    var braindumpInput by remember { mutableStateOf("") }
    var sentFeedback by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        // Header
        item {
            ChronicleHeader(
                eyebrow = dateHeader,
                title = stringResource(R.string.today_title),
                trailing = {
                    Row(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(palette.surfaceHigh)
                            .border(1.dp, palette.outlineVariant, CircleShape)
                            .padding(horizontal = 10.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Bolt,
                            contentDescription = null,
                            tint = palette.primary,
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = "< 10s",
                            style = ChronicleType.MonoSm,
                            color = palette.onSurface,
                        )
                    }
                },
            )
        }

        // Section 1: Quick Daily Check-in (< 10s)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = stringResource(R.string.today_habits_title),
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Text(
                        text = stringResource(R.string.today_tap_to_save),
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    QuickHabitTile(
                        label = stringResource(R.string.today_habit_study),
                        icon = Icons.Outlined.CheckCircle,
                        active = state.studiedToday60m,
                        activeBg = palette.pastelBlueBg,
                        activeFg = palette.pastelBlueFg,
                        onClick = onToggleStudiedToday,
                        modifier = Modifier.weight(1f),
                    )
                    QuickHabitTile(
                        label = stringResource(R.string.today_habit_gym),
                        icon = Icons.Outlined.FitnessCenter,
                        active = currentHealth.gymCount >= HealthStreakCalculator.GYM_WEEKLY_TARGET,
                        activeBg = palette.pastelGreenBg,
                        activeFg = palette.pastelGreenFg,
                        onClick = onIncrementGym,
                        modifier = Modifier.weight(1f),
                    )
                    QuickHabitTile(
                        label = stringResource(R.string.today_habit_eating_out),
                        icon = Icons.Outlined.Restaurant,
                        active = currentHealth.eatingOutCount > HealthStreakCalculator.EATING_OUT_WEEKLY_LIMIT,
                        activeBg = palette.pastelCoralBg,
                        activeFg = palette.pastelCoralFg,
                        onClick = onIncrementEatingOut,
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }

        // Section 1b: Quick Braindump -> Web Inbox
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = stringResource(R.string.today_braindump_title),
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Text(
                        text = stringResource(R.string.today_braindump_dest),
                        style = ChronicleType.MonoSm,
                        color = palette.pastelBlueFg,
                    )
                }
                BraindumpBox(
                    value = braindumpInput,
                    onValueChange = {
                        braindumpInput = it
                        sentFeedback = false
                    },
                    placeholder = stringResource(R.string.today_braindump_placeholder),
                    onSubmit = {
                        if (braindumpInput.isNotBlank()) {
                            onSubmitBraindump(braindumpInput)
                            braindumpInput = ""
                            sentFeedback = true
                        }
                    },
                    sentFeedback = sentFeedback,
                    feedbackText = stringResource(R.string.today_braindump_feedback),
                )
            }
        }

        // Section 2: Today's Overview (4 Stitch 24dp cards)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = stringResource(R.string.today_overview_title),
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Text(
                        text = stringResource(R.string.today_overview_badge),
                        style = ChronicleType.LabelSm,
                        color = palette.onSurfaceVariant,
                    )
                }

                // Card 1: Health & Streak (4x2)
                ChronicleCard(onClick = onOpenHealth) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.FitnessCenter,
                                contentDescription = null,
                                tint = palette.catHealth,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = stringResource(R.string.today_gym_label),
                                style = ChronicleType.TitleMd,
                                color = palette.onSurface,
                            )
                            Text(
                                text = "(${currentHealth.gymCount}/${HealthStreakCalculator.GYM_WEEKLY_TARGET})",
                                style = ChronicleType.MonoSm,
                                color = palette.onSurfaceVariant,
                            )
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(palette.pastelAmberBg)
                                    .padding(horizontal = 8.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.LocalFireDepartment,
                                    contentDescription = null,
                                    tint = palette.pastelAmberFg,
                                    modifier = Modifier.size(14.dp),
                                )
                                Text(
                                    text = "${streaks.gymStreak}w",
                                    style = ChronicleType.MonoSm,
                                    color = palette.pastelAmberFg,
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .clip(CircleShape)
                                    .background(palette.surfaceHigh)
                                    .border(1.dp, palette.outlineVariant, CircleShape)
                                    .clickable(onClick = onIncrementGym),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text("+1", style = ChronicleType.MonoSm, color = palette.onSurface)
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Restaurant,
                                contentDescription = null,
                                tint = palette.catSaving,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = stringResource(R.string.today_eating_out_label),
                                style = ChronicleType.TitleMd,
                                color = palette.onSurface,
                            )
                            Text(
                                text = "(${currentHealth.eatingOutCount}/${HealthStreakCalculator.EATING_OUT_WEEKLY_LIMIT})",
                                style = ChronicleType.MonoSm,
                                color = palette.onSurfaceVariant,
                            )
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(palette.pastelGreenBg)
                                    .padding(horizontal = 8.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.Eco,
                                    contentDescription = null,
                                    tint = palette.pastelGreenFg,
                                    modifier = Modifier.size(14.dp),
                                )
                                Text(
                                    text = "${streaks.cleanEatingStreak}w",
                                    style = ChronicleType.MonoSm,
                                    color = palette.pastelGreenFg,
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .clip(CircleShape)
                                    .background(palette.surfaceHigh)
                                    .border(1.dp, palette.outlineVariant, CircleShape)
                                    .clickable(onClick = onIncrementEatingOut),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text("+1", style = ChronicleType.MonoSm, color = palette.onSurface)
                            }
                        }
                    }

                    HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val weightLabel = latestWeight?.let { formatMillions1(it) } ?: "--"
                        Text(
                            text = stringResource(
                                R.string.today_weight_summary,
                                weightLabel,
                                formatMillions1(state.settings.weightGoal.targetKg),
                            ),
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                        Text(
                            text = stringResource(R.string.common_details_arrow),
                            style = ChronicleType.MonoSm,
                            color = palette.onSurfaceVariant,
                        )
                    }
                }

                // Card 2: Upcoming Study Schedule
                ChronicleCard(onClick = onOpenStudy) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = stringResource(R.string.today_study_schedule_title),
                            style = ChronicleType.LabelLg,
                            color = palette.catStudy,
                        )
                        Text(
                            text = stringResource(R.string.today_week_label, weekInfo.isoWeek),
                            style = ChronicleType.MonoSm,
                            color = palette.onSurfaceVariant,
                        )
                    }

                    if (weekSessions.isEmpty()) {
                        Text(
                            text = stringResource(R.string.today_study_empty),
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            weekSessions.forEach { session ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(palette.surfaceLow)
                                        .clickable { onToggleSession(session.id) }
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Row(
                                        modifier = Modifier.weight(1f),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(22.dp)
                                                .clip(CircleShape)
                                                .background(if (session.isCompleted) palette.pastelBlueBg else Color.Transparent)
                                                .border(
                                                    1.5.dp,
                                                    if (session.isCompleted) palette.pastelBlueFg else palette.outline,
                                                    CircleShape,
                                                ),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            if (session.isCompleted) {
                                                Icon(
                                                    imageVector = Icons.Outlined.Check,
                                                    contentDescription = null,
                                                    tint = palette.pastelBlueFg,
                                                    modifier = Modifier.size(14.dp),
                                                )
                                            }
                                        }
                                        Text(
                                            text = session.cardTitleSnapshot,
                                            style = ChronicleType.BodyMd,
                                            color = if (session.isCompleted) palette.onSurfaceVariant else palette.onSurface,
                                            textDecoration = if (session.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = session.date.takeLast(5),
                                        style = ChronicleType.MonoSm,
                                        color = if (session.isCompleted) palette.onSurfaceVariant else palette.catStudy,
                                    )
                                }
                            }
                        }
                    }
                }

                // Card 3: Saving Rank
                val rankColor = when (currentRank) {
                    SavingRank.DIAMOND -> palette.rankDiamond
                    SavingRank.GOLD -> palette.rankGold
                    SavingRank.SILVER -> palette.rankSilver
                    SavingRank.BRONZE -> palette.rankBronze
                    SavingRank.NONE -> palette.rankUnranked
                }
                val rankPillBg = when (currentRank) {
                    SavingRank.DIAMOND -> palette.pastelBlueBg
                    SavingRank.GOLD, SavingRank.BRONZE -> palette.pastelAmberBg
                    SavingRank.SILVER -> palette.surfaceHigh
                    SavingRank.NONE -> palette.surfaceHigh
                }
                val rankPillFg = when (currentRank) {
                    SavingRank.DIAMOND -> palette.pastelBlueFg
                    SavingRank.GOLD, SavingRank.BRONZE -> palette.pastelAmberFg
                    SavingRank.SILVER, SavingRank.NONE -> palette.onSurface
                }

                ChronicleCard(onClick = onOpenSaving) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(RoundedCornerShape(16.dp))
                                .background(rankPillBg)
                                .border(1.dp, rankColor, RoundedCornerShape(16.dp)),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.WorkspacePremium,
                                contentDescription = null,
                                tint = rankPillFg,
                                modifier = Modifier.size(24.dp),
                            )
                        }
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(2.dp),
                        ) {
                            Text(
                                text = "${stringResource(rankLabelRes(currentRank))} · ${formatMillions1(netMonthMillions)}M",
                                style = ChronicleType.TitleMd,
                                color = rankPillFg,
                            )
                            Text(
                                text = stringResource(
                                    R.string.today_saving_year_summary,
                                    SavingRankCalculator.formatMillions(savingSummary.totalSaved),
                                    savingSummary.standardMonthsCount,
                                ),
                                style = ChronicleType.BodySm,
                                color = palette.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }

                // Card 4: Year Progress (2-column split)
                ChronicleCard(onClick = onOpenYear) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(IntrinsicSize.Min),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        // Left Half: 4x3 Month Dot Grid + 2 Thin Bars
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                for (rowIdx in 0 until 3) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        for (colIdx in 0 until 4) {
                                            val m = rowIdx * 4 + colIdx + 1
                                            val mGoals = yearGoals.filter { it.month == m }
                                            val allDone = mGoals.isNotEmpty() && mGoals.all { it.status == GoalStatus.DONE }
                                            val dotColor = when {
                                                allDone -> palette.catHealth
                                                m == month -> palette.catStudy
                                                else -> palette.surfaceHighest
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .size(10.dp)
                                                    .clip(CircleShape)
                                                    .background(dotColor),
                                            )
                                        }
                                    }
                                }
                            }

                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(
                                        text = stringResource(R.string.today_year_label),
                                        style = ChronicleType.MonoSm,
                                        color = palette.onSurface,
                                    )
                                    Text("${timeProgress.percent}%", style = ChronicleType.MonoSm, color = palette.onSurface)
                                }
                                ChronicleProgressBar(
                                    progress = timeProgress.percent / 100f,
                                    fillColor = palette.secondary,
                                )
                                Spacer(Modifier.height(2.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(
                                        text = stringResource(R.string.today_goals_label),
                                        style = ChronicleType.MonoSm,
                                        color = palette.onSurface,
                                    )
                                    Text("${goalSummary.percent}%", style = ChronicleType.MonoSm, color = palette.pastelGreenFg)
                                }
                                ChronicleProgressBar(
                                    progress = goalSummary.percent / 100f,
                                    fillColor = palette.pastelGreenFg,
                                )
                            }
                        }

                        // Vertical divider
                        Box(
                            modifier = Modifier
                                .width(1.dp)
                                .fillMaxHeight()
                                .background(palette.outlineVariant),
                        )

                        // Right Half: 2 Nearest Deadlines
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = stringResource(R.string.today_deadlines_title),
                                style = ChronicleType.LabelSm,
                                color = palette.onSurfaceVariant,
                            )
                            if (upcomingDeadlines.isEmpty()) {
                                Text(
                                    text = stringResource(R.string.today_deadlines_empty),
                                    style = ChronicleType.BodySm,
                                    color = palette.onSurfaceVariant,
                                )
                            } else {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    upcomingDeadlines.forEach { goal ->
                                        val dotColor = when (goal.category) {
                                            GoalCategory.STUDY -> palette.catStudy
                                            GoalCategory.HEALTH -> palette.catHealth
                                            GoalCategory.SAVING -> palette.catSaving
                                            GoalCategory.OTHER -> palette.catOther
                                        }
                                        Row(
                                            verticalAlignment = Alignment.Top,
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .padding(top = 5.dp)
                                                    .size(8.dp)
                                                    .clip(CircleShape)
                                                    .background(dotColor),
                                            )
                                            Text(
                                                text = goal.title,
                                                style = ChronicleType.BodySm,
                                                color = palette.onSurface,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickHabitTile(
    label: String,
    icon: ImageVector,
    active: Boolean,
    activeBg: Color,
    activeFg: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    val bg = if (active) activeBg else palette.surfaceLow
    val fg = if (active) activeFg else palette.onSurface
    val border = if (active) activeFg else palette.outlineVariant

    Column(
        modifier = modifier
            .heightIn(min = 64.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = fg,
            modifier = Modifier.size(20.dp),
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = label,
            style = ChronicleType.LabelSm,
            color = fg,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
