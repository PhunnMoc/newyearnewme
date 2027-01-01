package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.HealthStreakCalculator
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.WeeklyHealthLog
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.time.LocalDate

@Composable
fun HealthScreen(
    state: PlannerState,
    onUpdateCurrentWeek: ((WeeklyHealthLog) -> WeeklyHealthLog) -> Unit,
    onBack: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    val weekInfo = remember { IsoWeek.fromDate(LocalDate.now()) }
    val current = state.weeklyHealth.firstOrNull { it.weekKey == weekInfo.weekKey }
        ?: WeeklyHealthLog(weekInfo.weekKey, weekInfo.isoYear, weekInfo.isoWeek)
    val streaks = HealthStreakCalculator.calculate(state.weeklyHealth, weekInfo.weekKey)
    val overEatingLimit = current.eatingOutCount > HealthStreakCalculator.EATING_OUT_WEEKLY_LIMIT

    var weightInput by remember(current.weightKg) {
        mutableStateOf(current.weightKg?.toString() ?: "")
    }
    var savedWeightFeedback by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(palette.surfaceLow)
                        .border(1.dp, palette.outlineVariant, CircleShape)
                        .clickable(onClick = onBack),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Quay lại",
                        tint = palette.onSurface,
                        modifier = Modifier.size(20.dp),
                    )
                }
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = "TUẦN ${weekInfo.isoWeek}/${weekInfo.isoYear} · CHECK-IN NHANH",
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                    Text(
                        text = "Sức khỏe & Streaks",
                        style = ChronicleType.DisplayMobile,
                        color = palette.onSurface,
                    )
                }
            }
        }

        // Gym Card
        item {
            ChronicleCard(
                borderColor = if (current.gymCount >= 3) palette.pastelGreenFg else palette.outlineVariant,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Tập Gym (${current.gymCount}/3 buổi)",
                        style = ChronicleType.TitleMd,
                        color = palette.onSurface,
                    )
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(palette.pastelAmberBg)
                            .padding(horizontal = 10.dp, vertical = 4.dp),
                    ) {
                        Text(
                            text = "🔥 ${streaks.gymStreak}w",
                            style = ChronicleType.MonoSm,
                            color = palette.pastelAmberFg,
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.surfaceLow)
                            .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable {
                                onUpdateCurrentWeek { it.copy(gymCount = (it.gymCount - 1).coerceAtLeast(0)) }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("-1 Sửa", style = ChronicleType.LabelSm, color = palette.onSurface)
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.primary)
                            .clickable {
                                onUpdateCurrentWeek { it.copy(gymCount = it.gymCount + 1) }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("+1 Buổi Gym", style = ChronicleType.LabelSm, color = palette.onPrimary)
                    }
                }
            }
        }

        // Eating Out Card
        item {
            ChronicleCard(
                borderColor = if (overEatingLimit) palette.pastelCoralFg else palette.outlineVariant,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Ăn ngoài (${current.eatingOutCount}/1 lần)",
                        style = ChronicleType.TitleMd,
                        color = if (overEatingLimit) palette.pastelCoralFg else palette.onSurface,
                    )
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(palette.pastelGreenBg)
                            .padding(horizontal = 10.dp, vertical = 4.dp),
                    ) {
                        Text(
                            text = "🥗 ${streaks.cleanEatingStreak}w",
                            style = ChronicleType.MonoSm,
                            color = palette.pastelGreenFg,
                        )
                    }
                }
                if (overEatingLimit) {
                    Text(
                        text = "Đã vượt quota tuần — giảm lại nếu bấm nhầm để khôi phục streak.",
                        style = ChronicleType.BodySm,
                        color = palette.pastelCoralFg,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.surfaceLow)
                            .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable {
                                onUpdateCurrentWeek { it.copy(eatingOutCount = (it.eatingOutCount - 1).coerceAtLeast(0)) }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("-1 Hoàn tác", style = ChronicleType.LabelSm, color = palette.onSurface)
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.primary)
                            .clickable {
                                onUpdateCurrentWeek { it.copy(eatingOutCount = it.eatingOutCount + 1) }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("+1 Ăn ngoài", style = ChronicleType.LabelSm, color = palette.onPrimary)
                    }
                }
            }
        }

        // Freeze week toggle
        item {
            ChronicleCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Đóng băng tuần (Nghỉ phép / Ốm)",
                            style = ChronicleType.TitleMd,
                            color = palette.onSurface,
                        )
                        Text(
                            text = "Không làm gãy streak và không cộng thêm tuần này",
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                    }
                    Switch(
                        checked = current.isFrozen,
                        onCheckedChange = { frozen -> onUpdateCurrentWeek { it.copy(isFrozen = frozen) } },
                    )
                }
            }
        }

        // Quick weight input
        item {
            ChronicleCard {
                Text(
                    text = "Cân nặng tuần này (Mục tiêu: ${state.settings.weightGoal.targetKg} kg)",
                    style = ChronicleType.TitleMd,
                    color = palette.onSurface,
                )
                val saveWeight: () -> Unit = {
                    val parsed = weightInput.replace(',', '.').toDoubleOrNull()
                    if (parsed != null && parsed in 20.0..300.0) {
                        onUpdateCurrentWeek { it.copy(weightKg = parsed) }
                        savedWeightFeedback = true
                    }
                }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(palette.surfaceLow)
                        .border(1.dp, palette.outlineVariant, RoundedCornerShape(16.dp))
                        .padding(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .padding(horizontal = 10.dp),
                        contentAlignment = Alignment.CenterStart,
                    ) {
                        if (weightInput.isEmpty()) {
                            Text("VD: 68.2", style = ChronicleType.MonoMd, color = palette.onSurfaceVariant)
                        }
                        BasicTextField(
                            value = weightInput,
                            onValueChange = {
                                weightInput = it
                                savedWeightFeedback = false
                            },
                            singleLine = true,
                            textStyle = ChronicleType.MonoMd.copy(color = palette.onSurface),
                            cursorBrush = SolidColor(palette.primary),
                            keyboardOptions = KeyboardOptions(
                                keyboardType = KeyboardType.Decimal,
                                imeAction = ImeAction.Done,
                            ),
                            keyboardActions = KeyboardActions(onDone = { saveWeight() }),
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    Box(
                        modifier = Modifier
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.primary)
                            .clickable(onClick = saveWeight)
                            .padding(horizontal = 16.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = if (savedWeightFeedback) "Đã lưu" else "Lưu kg",
                            style = ChronicleType.LabelSm,
                            color = palette.onPrimary,
                        )
                    }
                }
            }
        }
    }
}
