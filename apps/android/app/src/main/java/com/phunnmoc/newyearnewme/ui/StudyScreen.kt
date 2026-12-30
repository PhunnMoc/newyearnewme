package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.KanbanColumn
import com.phunnmoc.newyearnewme.domain.ReviewQueueCalculator
import com.phunnmoc.newyearnewme.ui.theme.ChronicleColors
import java.time.LocalDate

/**
 * F2.4: Matches Stitch screen `Android — Học tập (Tuần & Braindump)`:
 * 1. Quăng nhanh Braindump -> Web Inbox
 * 2. Lịch Research tuần hiện tại (All-day theo ngày)
 * 3. Nhắc ôn tập nhẹ (Review Queue 30/60 ngày)
 */
@Composable
fun StudyScreen(
    state: PlannerState,
    onSubmitBraindump: (String) -> Unit,
    onToggleSession: (String) -> Unit,
    onCompleteReview: (String) -> Unit,
) {
    val today = remember { LocalDate.now() }
    val weekInfo = remember { IsoWeek.fromDate(today) }
    val weekDates = remember { IsoWeek.weekDates(weekInfo.weekKey) }
    val nowMs = remember(state.studyCards) { System.currentTimeMillis() }

    val masteredCount = state.studyCards.count { it.column == KanbanColumn.MASTERED }
    val weekSessions = state.studySessions
        .filter { it.weekKey == weekInfo.weekKey }
        .sortedBy { it.date }
    val dueReviews = state.studyCards.filter { ReviewQueueCalculator.isDue(it, nowMs) }

    var braindumpInput by remember { mutableStateOf("") }
    var sentFeedback by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Column {
                    Text(
                        text = "Tuần ${weekInfo.isoWeek} · ${weekDates.first().takeLast(5)}–${weekDates.last().takeLast(5)}",
                        fontSize = 12.sp,
                        color = ChronicleColors.TextMuted,
                    )
                    Text(
                        text = "Học tập",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ChronicleColors.TextPrimary,
                    )
                }
                Text(
                    text = "$masteredCount/${state.studyCards.size} nắm vững",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = ChronicleColors.CatStudy,
                )
            }
        }

        // Block 1: Quăng nhanh Braindump -> Web Inbox
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Quăng nhanh Braindump", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        Text("Gửi → Web Inbox", fontSize = 11.sp, color = ChronicleColors.CatStudy)
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedTextField(
                            value = braindumpInput,
                            onValueChange = {
                                braindumpInput = it
                                sentFeedback = false
                            },
                            placeholder = { Text("Link, sách hoặc ý tưởng muốn tìm hiểu...", fontSize = 13.sp) },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        Button(
                            onClick = {
                                if (braindumpInput.isNotBlank()) {
                                    onSubmitBraindump(braindumpInput)
                                    braindumpInput = ""
                                    sentFeedback = true
                                }
                            },
                        ) {
                            Text("Gửi")
                        }
                    }
                    if (sentFeedback) {
                        Text(
                            text = "Đã gửi vào Inbox Web — mở Web để tạo thẻ & gắn Topic.",
                            fontSize = 12.sp,
                            color = ChronicleColors.CatHealth,
                        )
                    }
                }
            }
        }

        // Block 2: Lịch Research Tuần (All-day theo ngày)
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    text = "Lịch Research Tuần ${weekInfo.isoWeek}",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Text("Theo ngày · All-day", fontSize = 12.sp, color = ChronicleColors.TextMuted)
            }
        }

        if (weekSessions.isEmpty()) {
            item {
                Text(
                    text = "Chưa có buổi Research nào được xếp tuần này (xếp lịch trên Web).",
                    fontSize = 13.sp,
                    color = ChronicleColors.TextMuted,
                )
            }
        } else {
            items(weekSessions, key = { it.id }) { session ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                    border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onToggleSession(session.id) },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(
                            checked = session.isCompleted,
                            onCheckedChange = { onToggleSession(session.id) },
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = session.cardTitleSnapshot,
                                fontSize = 14.sp,
                                color = if (session.isCompleted) ChronicleColors.TextMuted else ChronicleColors.TextPrimary,
                                textDecoration = if (session.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                            )
                            Text(
                                text = "All-day · ${session.date}",
                                fontSize = 11.sp,
                                color = ChronicleColors.TextMuted,
                            )
                        }
                    }
                }
            }
        }

        // Block 3: Nhắc ôn tập nhẹ (Review Queue 30/60 ngày)
        item {
            Spacer(Modifier.height(4.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("Nhắc ôn tập nhẹ", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Text(
                    text = "${dueReviews.size} đến hạn",
                    fontSize = 12.sp,
                    color = if (dueReviews.isNotEmpty()) ChronicleColors.CatSaving else ChronicleColors.TextMuted,
                )
            }
        }

        if (dueReviews.isEmpty()) {
            item {
                Text(
                    text = "Không có chủ đề nào đến hạn ôn tập (30/60 ngày).",
                    fontSize = 13.sp,
                    color = ChronicleColors.TextMuted,
                )
            }
        } else {
            items(dueReviews, key = { it.id }) { card ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                    border = BorderStroke(1.dp, ChronicleColors.CatSaving.copy(alpha = 0.5f)),
                    shape = RoundedCornerShape(8.dp),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                            Text(card.title, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                            Text(
                                text = "Chu kỳ ${card.reviewIntervalDays ?: 30} ngày",
                                fontSize = 11.sp,
                                color = ChronicleColors.TextMuted,
                            )
                        }
                        OutlinedButton(onClick = { onCompleteReview(card.id) }) {
                            Text("Đã ôn", fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}
