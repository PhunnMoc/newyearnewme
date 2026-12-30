package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.GoalCategory
import com.phunnmoc.newyearnewme.domain.GoalProgressCalculator
import com.phunnmoc.newyearnewme.domain.GoalStatus
import com.phunnmoc.newyearnewme.ui.theme.ChronicleColors
import java.time.LocalDate

@Composable
fun HomeScreen(
    state: PlannerState,
    onToggleGoalDone: (String) -> Unit,
    onAddQuickGoal: (String, Int, GoalCategory) -> Unit,
) {
    val today = remember { LocalDate.now() }
    val year = today.year
    val currentMonth = today.monthValue
    val yearGoals = state.goals.filter { it.year == year }
    val timeProgress = GoalProgressCalculator.yearTimeProgress(year, today)
    val goalSummary = GoalProgressCalculator.goalCompletion(yearGoals)
    val currentMonthGoals = yearGoals.filter { it.month == currentMonth }

    var quickTitle by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text(
                text = "Kế hoạch Năm $year",
                fontSize = 24.sp,
                fontWeight = FontWeight.SemiBold,
                color = ChronicleColors.TextPrimary,
            )
            Text(
                text = "Tháng $currentMonth · Tuần ${timeProgress.isoWeek}/${timeProgress.totalWeeks}",
                fontSize = 13.sp,
                color = ChronicleColors.TextMuted,
            )
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Thời gian năm đã trôi qua", fontSize = 12.sp, color = ChronicleColors.TextMuted)
                        Text("${timeProgress.percent}%", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                    LinearProgressIndicator(
                        progress = { timeProgress.percent / 100f },
                        modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape),
                    )
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Mục tiêu đã hoàn thành", fontSize = 12.sp, color = ChronicleColors.TextMuted)
                        Text(
                            "${goalSummary.percent}% (${goalSummary.completed}/${goalSummary.total})",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = ChronicleColors.CatHealth,
                        )
                    }
                    LinearProgressIndicator(
                        progress = { goalSummary.percent / 100f },
                        color = ChronicleColors.CatHealth,
                        modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape),
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedTextField(
                    value = quickTitle,
                    onValueChange = { quickTitle = it },
                    placeholder = { Text("Thêm nhanh mục tiêu T$currentMonth...", fontSize = 13.sp) },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = {
                        if (quickTitle.isNotBlank()) {
                            onAddQuickGoal(quickTitle, currentMonth, GoalCategory.OTHER)
                            quickTitle = ""
                        }
                    },
                ) {
                    Text("+ Thêm")
                }
            }
        }

        item {
            Text(
                text = "Mục tiêu Tháng $currentMonth (${currentMonthGoals.count { it.status == GoalStatus.DONE }}/${currentMonthGoals.size})",
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                color = ChronicleColors.TextPrimary,
            )
        }

        if (currentMonthGoals.isEmpty()) {
            item {
                Text(
                    text = "Chưa có mục tiêu nào cho tháng $currentMonth.",
                    fontSize = 13.sp,
                    color = ChronicleColors.TextMuted,
                )
            }
        } else {
            items(currentMonthGoals, key = { it.id }) { goal ->
                val isDone = goal.status == GoalStatus.DONE
                val dotColor = when (goal.category) {
                    GoalCategory.STUDY -> ChronicleColors.CatStudy
                    GoalCategory.HEALTH -> ChronicleColors.CatHealth
                    GoalCategory.SAVING -> ChronicleColors.CatSaving
                    GoalCategory.OTHER -> ChronicleColors.CatOther
                }
                Card(
                    colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                    border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onToggleGoalDone(goal.id) },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(checked = isDone, onCheckedChange = { onToggleGoalDone(goal.id) })
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(dotColor),
                        )
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = goal.title,
                                fontSize = 14.sp,
                                color = if (isDone) ChronicleColors.TextMuted else ChronicleColors.TextPrimary,
                                textDecoration = if (isDone) TextDecoration.LineThrough else TextDecoration.None,
                            )
                            if (goal.rolledFromMonth != null) {
                                Text(
                                    text = "Từ T${goal.rolledFromMonth}",
                                    fontSize = 11.sp,
                                    color = ChronicleColors.CatSaving,
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
