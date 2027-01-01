package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Verified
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
import androidx.annotation.StringRes
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.KanbanColumn
import com.phunnmoc.newyearnewme.domain.ReviewQueueCalculator
import com.phunnmoc.newyearnewme.domain.StudyOutputType
import com.phunnmoc.newyearnewme.ui.theme.ChroniclePalette
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.time.LocalDate

/**
 * Tab 3: Aligned 1-to-1 with Stitch screen `10_android_study_body.html`:
 * - Header: Week eyebrow + Serif Study + green rounded pill `✓ X/Y mastered`
 * - Section 1: Single-frame Braindump -> Web Inbox
 * - Section 2: Weekly Research Plan with full-width 7-Day Strip (All + Mon..Sun, no scroll) + 24dp Research Cards with 48dp circular toggle
 * - Section 3: Spaced Review Queue (30 / 60 days) 24dp Review Queue Cards
 */
@Composable
fun StudyScreen(
    state: PlannerState,
    onSubmitBraindump: (String) -> Unit,
    onToggleSession: (String) -> Unit,
    onCompleteReview: (String) -> Unit,
) {
    val palette = LocalChroniclePalette.current
    val today = remember { LocalDate.now() }
    val weekInfo = remember(today) { IsoWeek.fromDate(today) }
    val weekDates = remember(weekInfo.weekKey) { IsoWeek.weekDates(weekInfo.weekKey) }
    val nowMs = remember(state.studyCards) { System.currentTimeMillis() }

    val dayLabels = listOf(
        stringResource(R.string.day_short_mon),
        stringResource(R.string.day_short_tue),
        stringResource(R.string.day_short_wed),
        stringResource(R.string.day_short_thu),
        stringResource(R.string.day_short_fri),
        stringResource(R.string.day_short_sat),
        stringResource(R.string.day_short_sun),
    )
    val allLabel = stringResource(R.string.common_all)
    val dayChips = remember(weekDates, dayLabels, allLabel) {
        listOf("ALL" to allLabel) + dayLabels.mapIndexed { idx, label -> weekDates[idx] to label }
    }
    var activeDayKey by remember { mutableStateOf("ALL") }

    val cardsById = remember(state.studyCards) { state.studyCards.associateBy { it.id } }
    val masteredCount = state.studyCards.count { it.column == KanbanColumn.MASTERED }
    val weekSessions = state.studySessions
        .filter { it.weekKey == weekInfo.weekKey }
        .filter { activeDayKey == "ALL" || it.date == activeDayKey }
        .sortedBy { it.date }

    // Keep recently completed review items visible as green "Scheduled +60d" pills during this view
    var completedReviewIds by remember { mutableStateOf(setOf<String>()) }
    val dueReviews = state.studyCards.filter {
        ReviewQueueCalculator.isDue(it, nowMs) || it.id in completedReviewIds
    }
    val remainingDueCount = dueReviews.count { it.id !in completedReviewIds }

    var braindumpInput by remember { mutableStateOf("") }
    var sentFeedback by remember { mutableStateOf(false) }

    val startShort = weekDates.first().takeLast(2)
    val endDay = weekDates.last().takeLast(2)
    val endMonth = weekDates.last().substring(5, 7)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        // Header
        item {
            ChronicleHeader(
                eyebrow = stringResource(R.string.study_eyebrow, weekInfo.isoWeek, startShort, endDay, endMonth),
                title = stringResource(R.string.study_title),
                trailing = {
                    Row(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(palette.pastelGreenBg)
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Verified,
                            contentDescription = null,
                            tint = palette.pastelGreenFg,
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = stringResource(R.string.study_mastered_pill, masteredCount, state.studyCards.size),
                            style = ChronicleType.MonoSm,
                            color = palette.pastelGreenFg,
                        )
                    }
                },
            )
        }

        // Section 1: Quick Braindump -> Web Inbox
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
                    placeholder = stringResource(R.string.study_braindump_placeholder),
                    onSubmit = {
                        if (braindumpInput.isNotBlank()) {
                            onSubmitBraindump(braindumpInput)
                            braindumpInput = ""
                            sentFeedback = true
                        }
                    },
                    sentFeedback = sentFeedback,
                    feedbackText = stringResource(R.string.study_braindump_feedback),
                )
            }
        }

        // Section 2: Weekly Research Plan + Full-width 7-Day Strip (NO horizontal scroll)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = stringResource(R.string.study_schedule_title, weekInfo.isoWeek),
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Text(
                        text = stringResource(R.string.study_schedule_sub),
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    dayChips.forEachIndexed { idx, (key, label) ->
                        val active = key == activeDayKey
                        Box(
                            modifier = Modifier
                                .weight(if (idx == 0) 1.55f else 1f)
                                .heightIn(min = 40.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) palette.primary else palette.surfaceLow)
                                .border(
                                    1.dp,
                                    if (active) palette.primary else palette.outlineVariant,
                                    RoundedCornerShape(8.dp),
                                )
                                .clickable { activeDayKey = key },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = label,
                                style = ChronicleType.MonoSm.copy(fontSize = 11.sp),
                                color = if (active) palette.onPrimary else palette.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Clip,
                            )
                        }
                    }
                }
            }
        }

        if (weekSessions.isEmpty()) {
            item {
                ChronicleCard(containerColor = palette.surfaceLow) {
                    Text(
                        text = stringResource(R.string.study_schedule_empty),
                        style = ChronicleType.BodySm,
                        color = palette.onSurfaceVariant,
                    )
                }
            }
        } else {
            items(weekSessions, key = { it.id }) { session ->
                val card = cardsById[session.cardId]
                val (topicLabelRes, topicBg, topicFg) = resolveTopicStyle(
                    folderId = card?.folderId,
                    colorSnapshot = session.folderColorSnapshot,
                    palette = palette,
                )
                val dayIndex = weekDates.indexOf(session.date)
                val dayLabel = if (dayIndex in dayLabels.indices) dayLabels[dayIndex] else session.date.takeLast(5)
                val outputLabel = stringResource(
                    when (card?.outputType) {
                        StudyOutputType.MINI_PROJECT -> R.string.study_output_mini_project
                        StudyOutputType.DEMO -> R.string.study_output_demo
                        else -> R.string.study_output_summary
                    }
                )

                ChronicleCard(
                    onClick = { onToggleSession(session.id) },
                    contentPadding = 16.dp,
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(topicBg)
                                        .padding(horizontal = 8.dp, vertical = 2.dp),
                                ) {
                                    Text(
                                        text = stringResource(topicLabelRes),
                                        style = ChronicleType.LabelSm.copy(fontSize = 11.sp),
                                        color = topicFg,
                                    )
                                }
                                Text(
                                    text = dayLabel,
                                    style = ChronicleType.MonoSm,
                                    color = palette.onSurfaceVariant,
                                )
                            }

                            Text(
                                text = session.cardTitleSnapshot,
                                style = ChronicleType.TitleMd,
                                color = if (session.isCompleted) palette.onSurfaceVariant else palette.onSurface,
                                textDecoration = if (session.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                            )

                            Text(
                                text = outputLabel,
                                style = ChronicleType.BodySm,
                                color = palette.onSurfaceVariant,
                            )
                        }

                        Spacer(Modifier.width(12.dp))

                        // 48dp circular toggle button (NO square Checkbox)
                        Box(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .background(if (session.isCompleted) palette.pastelGreenBg else Color.Transparent)
                                .border(
                                    1.5.dp,
                                    if (session.isCompleted) palette.pastelGreenFg else palette.outlineVariant,
                                    CircleShape,
                                )
                                .clickable { onToggleSession(session.id) },
                            contentAlignment = Alignment.Center,
                        ) {
                            if (session.isCompleted) {
                                Icon(
                                    imageVector = Icons.Outlined.Check,
                                    contentDescription = stringResource(R.string.common_completed),
                                    tint = palette.pastelGreenFg,
                                    modifier = Modifier.size(22.dp),
                                )
                            }
                        }
                    }
                }
            }
        }

        // Section 3: Spaced Review Queue (30 / 60 days)
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = stringResource(R.string.study_review_title),
                    style = ChronicleType.TitleMd,
                    color = palette.onSurface,
                )
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(palette.pastelAmberBg)
                        .padding(horizontal = 8.dp, vertical = 3.dp),
                ) {
                    Text(
                        text = stringResource(R.string.study_review_due_badge, remainingDueCount),
                        style = ChronicleType.MonoSm,
                        color = palette.pastelAmberFg,
                    )
                }
            }
        }

        if (dueReviews.isEmpty()) {
            item {
                ChronicleCard(containerColor = palette.surfaceLow) {
                    Text(
                        text = stringResource(R.string.study_review_empty),
                        style = ChronicleType.BodySm,
                        color = palette.onSurfaceVariant,
                    )
                }
            }
        } else {
            items(dueReviews, key = { it.id }) { card ->
                val isReviewedNow = card.id in completedReviewIds
                ChronicleCard(contentPadding = 16.dp) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .padding(end = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(2.dp),
                        ) {
                            Text(
                                text = card.title,
                                style = ChronicleType.TitleMd,
                                color = palette.onSurface,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = stringResource(R.string.study_review_interval, card.reviewIntervalDays ?: 30),
                                style = ChronicleType.MonoSm,
                                color = palette.onSurfaceVariant,
                            )
                        }

                        Box(
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .clip(CircleShape)
                                .background(if (isReviewedNow) palette.pastelGreenBg else palette.surfaceHigh)
                                .border(
                                    1.dp,
                                    if (isReviewedNow) palette.pastelGreenFg else palette.outlineVariant,
                                    CircleShape,
                                )
                                .clickable(enabled = !isReviewedNow) {
                                    completedReviewIds = completedReviewIds + card.id
                                    onCompleteReview(card.id)
                                }
                                .padding(horizontal = 16.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = stringResource(
                                    if (isReviewedNow) R.string.study_review_done_pill
                                    else R.string.study_review_action
                                ),
                                style = if (isReviewedNow) ChronicleType.MonoSm else ChronicleType.LabelSm,
                                color = if (isReviewedNow) palette.pastelGreenFg else palette.onSurface,
                            )
                        }
                    }
                }
            }
        }
    }
}

private data class TopicStyle(
    @StringRes val labelRes: Int,
    val bg: Color,
    val fg: Color,
)

private fun resolveTopicStyle(
    folderId: String?,
    colorSnapshot: String,
    palette: ChroniclePalette,
): TopicStyle = when {
    folderId == "f-cert" || colorSnapshot == "amber" ->
        TopicStyle(R.string.study_topic_cert, palette.pastelAmberBg, palette.pastelAmberFg)
    folderId == "f-design" || colorSnapshot == "purple" ->
        TopicStyle(R.string.study_topic_design, palette.pastelPurpleBg, palette.pastelPurpleFg)
    folderId == "f-books" || colorSnapshot == "green" ->
        TopicStyle(R.string.study_topic_books, palette.pastelGreenBg, palette.pastelGreenFg)
    else ->
        TopicStyle(R.string.study_topic_language, palette.pastelBlueBg, palette.pastelBlueFg)
}
