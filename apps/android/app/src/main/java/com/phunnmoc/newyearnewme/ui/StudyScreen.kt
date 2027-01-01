package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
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
 * F2.4: Aligned 1-to-1 with Stitch screen `Android — Học tập (Tuần & Braindump)`:
 * - Header: Week label + title + green rounded pill `✓ X/Y nắm vững`
 * - Section 1: Quăng nhanh Braindump -> Web Inbox
 * - Section 2: Lịch Research Tuần Này with 7-Day Strip (Tất cả, T2..CN)
 * - Section 3: Nhắc ôn tập nhẹ (Review Queue 30/60 ngày)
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

    val dayChips = remember(weekDates) {
        listOf("ALL" to "Tất cả") + listOf("T2", "T3", "T4", "T5", "T6", "T7", "CN")
            .mapIndexed { idx, label -> weekDates[idx] to label }
    }
    var activeDayKey by remember { mutableStateOf("ALL") }

    val masteredCount = state.studyCards.count { it.column == KanbanColumn.MASTERED }
    val weekSessions = state.studySessions
        .filter { it.weekKey == weekInfo.weekKey }
        .filter { activeDayKey == "ALL" || it.date == activeDayKey }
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
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "TUẦN ${weekInfo.isoWeek} · ${weekDates.first().takeLast(5)}–${weekDates.last().takeLast(5)}",
                        fontSize = 11.sp,
                        color = ChronicleColors.TextMuted,
                    )
                    Text(
                        text = "Học tập",
                        fontSize = 26.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ChronicleColors.TextPrimary,
                    )
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(Color(0xFF1E3528))
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = "✓ $masteredCount/${state.studyCards.size} nắm vững",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ChronicleColors.CatHealth,
                    )
                }
            }
        }

        // Section 1: Quăng nhanh Braindump -> Web Inbox
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.SurfaceLow),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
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

        // Section 2: Lịch Research Tuần (All-day) + 7-Day Strip matching Stitch
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(
                        text = "Lịch Research Tuần ${weekInfo.isoWeek}",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Text("Theo ngày · All-day", fontSize = 12.sp, color = ChronicleColors.TextMuted)
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    dayChips.forEach { (key, label) ->
                        val active = key == activeDayKey
                        Card(
                            colors = CardDefaults.cardColors(
                                containerColor = if (active) Color.White else ChronicleColors.SurfaceLow,
                            ),
                            border = BorderStroke(
                                1.dp,
                                if (active) Color.White else ChronicleColors.OutlineVariant,
                            ),
                            shape = RoundedCornerShape(6.dp),
                            modifier = Modifier.clickable { activeDayKey = key },
                        ) {
                            Text(
                                text = label,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = if (active) Color(0xFF1B1B1B) else ChronicleColors.TextMuted,
                                modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
                            )
                        }
                    }
                }
            }
        }

        if (weekSessions.isEmpty()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = ChronicleColors.SurfaceLow),
                    border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = "Không có thẻ research nào xếp vào ngày này.",
                        fontSize = 13.sp,
                        color = ChronicleColors.TextMuted,
                        modifier = Modifier.padding(16.dp),
                    )
                }
            }
        } else {
            items(weekSessions, key = { it.id }) { session ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                    border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                    shape = RoundedCornerShape(10.dp),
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

        // Section 3: Nhắc ôn tập nhẹ (Review Queue 30/60 ngày)
        item {
            Spacer(Modifier.height(4.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Nhắc ôn tập nhẹ", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(Color(0xFF3A2E1A))
                        .padding(horizontal = 8.dp, vertical = 3.dp),
                ) {
                    Text(
                        text = "${dueReviews.size} đến hạn",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ChronicleColors.CatSaving,
                    )
                }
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
                                text = "Mốc ${card.reviewIntervalDays ?: 30} ngày",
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
