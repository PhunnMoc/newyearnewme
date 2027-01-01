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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.GoalCategory
import com.phunnmoc.newyearnewme.domain.GoalProgressCalculator
import com.phunnmoc.newyearnewme.domain.GoalStatus
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.time.LocalDate

@Composable
fun HomeScreen(
    state: PlannerState,
    onToggleGoalDone: (String) -> Unit,
    onAddQuickGoal: (String, Int, GoalCategory) -> Unit,
    onToggleTheme: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    val today = remember { LocalDate.now() }
    val year = state.planYear
    var selectedMonth by remember { mutableIntStateOf(today.monthValue) }

    val yearGoals = state.goals.filter { it.year == year }
    val timeProgress = GoalProgressCalculator.yearTimeProgress(year, today)
    val goalSummary = GoalProgressCalculator.goalCompletion(yearGoals)
    val selectedMonthGoals = yearGoals.filter { it.month == selectedMonth }

    var quickTitle by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        // Editorial Header
        item {
            ChronicleHeader(
                eyebrow = stringResource(R.string.home_eyebrow, year, timeProgress.isoWeek, timeProgress.totalWeeks),
                title = stringResource(R.string.home_title),
                trailing = {
                    ThemeToggleButton(isDark = state.isDarkTheme, onClick = onToggleTheme)
                },
            )
        }

        // 2-Bar Progress Card (24dp)
        item {
            ChronicleCard {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(
                            text = stringResource(R.string.home_time_elapsed),
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                        Text("${timeProgress.percent}%", style = ChronicleType.MonoSm, color = palette.onSurface)
                    }
                    ChronicleProgressBar(
                        progress = timeProgress.percent / 100f,
                        fillColor = palette.secondary,
                        height = 8.dp,
                    )
                }

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(
                            text = stringResource(R.string.home_goals_completed),
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                        Text(
                            text = "${goalSummary.percent}% (${goalSummary.completed}/${goalSummary.total})",
                            style = ChronicleType.MonoSm,
                            color = palette.pastelGreenFg,
                        )
                    }
                    ChronicleProgressBar(
                        progress = goalSummary.percent / 100f,
                        fillColor = palette.pastelGreenFg,
                        height = 8.dp,
                    )
                }
            }
        }

        // Compact 4x3 Month Selector Grid
        item {
            ChronicleCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = stringResource(R.string.home_select_month),
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Text(
                        text = stringResource(R.string.home_month_year, selectedMonth, year),
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (rowIdx in 0 until 3) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            for (colIdx in 0 until 4) {
                                val m = rowIdx * 4 + colIdx + 1
                                val mGoals = yearGoals.filter { it.month == m }
                                val mDone = mGoals.count { it.status == GoalStatus.DONE }
                                val allDone = mGoals.isNotEmpty() && mDone == mGoals.size
                                val isSelected = m == selectedMonth
                                val bg = when {
                                    isSelected -> palette.primary
                                    allDone -> palette.pastelGreenBg
                                    else -> palette.surfaceLow
                                }
                                val fg = when {
                                    isSelected -> palette.onPrimary
                                    allDone -> palette.pastelGreenFg
                                    else -> palette.onSurface
                                }
                                val border = when {
                                    isSelected -> palette.primary
                                    allDone -> palette.pastelGreenFg
                                    else -> palette.outlineVariant
                                }
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(bg)
                                        .border(1.dp, border, RoundedCornerShape(12.dp))
                                        .clickable { selectedMonth = m }
                                        .padding(vertical = 6.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center,
                                ) {
                                    Text(stringResource(monthShortRes(m)), style = ChronicleType.MonoSm, color = fg)
                                    Text(
                                        text = if (mGoals.isEmpty()) "—" else "$mDone/${mGoals.size}",
                                        style = ChronicleType.MonoSm,
                                        color = if (isSelected) palette.onPrimary.copy(alpha = 0.8f) else palette.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Quick Add Goal Input for Selected Month
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(palette.surfaceLow)
                    .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                    .padding(4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp)
                        .padding(horizontal = 10.dp),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    if (quickTitle.isEmpty()) {
                        Text(
                            text = stringResource(R.string.home_quick_add_placeholder, selectedMonth),
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    BasicTextField(
                        value = quickTitle,
                        onValueChange = { quickTitle = it },
                        singleLine = true,
                        textStyle = ChronicleType.BodySm.copy(color = palette.onSurface),
                        cursorBrush = SolidColor(palette.primary),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = {
                            if (quickTitle.isNotBlank()) {
                                onAddQuickGoal(quickTitle, selectedMonth, GoalCategory.OTHER)
                                quickTitle = ""
                            }
                        }),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                Box(
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(palette.primary)
                        .clickable {
                            if (quickTitle.isNotBlank()) {
                                onAddQuickGoal(quickTitle, selectedMonth, GoalCategory.OTHER)
                                quickTitle = ""
                            }
                        }
                        .padding(horizontal = 16.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = stringResource(R.string.common_add_plus),
                        style = ChronicleType.LabelSm,
                        color = palette.onPrimary,
                    )
                }
            }
        }

        // Section Header for Selected Month Goals
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = stringResource(R.string.home_month_goals_title, selectedMonth),
                    style = ChronicleType.TitleMd,
                    color = palette.onSurface,
                )
                Text(
                    text = stringResource(
                        R.string.home_goals_done_count,
                        selectedMonthGoals.count { it.status == GoalStatus.DONE },
                        selectedMonthGoals.size,
                    ),
                    style = ChronicleType.MonoSm,
                    color = palette.onSurfaceVariant,
                )
            }
        }

        if (selectedMonthGoals.isEmpty()) {
            item {
                ChronicleCard(containerColor = palette.surfaceLow) {
                    Text(
                        text = stringResource(R.string.home_month_empty, selectedMonth),
                        style = ChronicleType.BodySm,
                        color = palette.onSurfaceVariant,
                    )
                }
            }
        } else {
            items(selectedMonthGoals, key = { it.id }) { goal ->
                val isDone = goal.status == GoalStatus.DONE
                val dotColor = when (goal.category) {
                    GoalCategory.STUDY -> palette.catStudy
                    GoalCategory.HEALTH -> palette.catHealth
                    GoalCategory.SAVING -> palette.catSaving
                    GoalCategory.OTHER -> palette.catOther
                }
                ChronicleCard(
                    onClick = { onToggleGoalDone(goal.id) },
                    contentPadding = 14.dp,
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(8.dp)
                                    .clip(CircleShape)
                                    .background(dotColor),
                            )
                            Spacer(Modifier.width(10.dp))
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(
                                    text = goal.title,
                                    style = ChronicleType.BodyMd,
                                    color = if (isDone) palette.onSurfaceVariant else palette.onSurface,
                                    textDecoration = if (isDone) TextDecoration.LineThrough else TextDecoration.None,
                                )
                                if (goal.rolledFromMonth != null) {
                                    Text(
                                        text = stringResource(
                                            R.string.home_rolled_from,
                                            stringResource(monthShortRes(goal.rolledFromMonth)),
                                        ),
                                        style = ChronicleType.MonoSm,
                                        color = palette.pastelAmberFg,
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.width(10.dp))
                        Box(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .background(if (isDone) palette.pastelGreenBg else Color.Transparent)
                                .border(
                                    1.dp,
                                    if (isDone) palette.pastelGreenFg else palette.outlineVariant,
                                    CircleShape,
                                )
                                .clickable { onToggleGoalDone(goal.id) },
                            contentAlignment = Alignment.Center,
                        ) {
                            if (isDone) {
                                Icon(
                                    imageVector = Icons.Outlined.Check,
                                    contentDescription = stringResource(R.string.common_completed),
                                    tint = palette.pastelGreenFg,
                                    modifier = Modifier.size(20.dp),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
