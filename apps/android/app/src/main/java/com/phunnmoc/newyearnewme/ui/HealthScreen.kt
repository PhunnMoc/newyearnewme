package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.HealthStreakCalculator
import com.phunnmoc.newyearnewme.domain.IsoWeek
import com.phunnmoc.newyearnewme.domain.WeeklyHealthLog
import com.phunnmoc.newyearnewme.ui.theme.ChronicleColors
import java.time.LocalDate

@Composable
fun HealthScreen(
    state: PlannerState,
    onUpdateCurrentWeek: ((WeeklyHealthLog) -> WeeklyHealthLog) -> Unit,
) {
    val weekInfo = remember { IsoWeek.fromDate(LocalDate.now()) }
    val current = state.weeklyHealth.firstOrNull { it.weekKey == weekInfo.weekKey }
        ?: WeeklyHealthLog(weekInfo.weekKey, weekInfo.isoYear, weekInfo.isoWeek)
    val streaks = HealthStreakCalculator.calculate(state.weeklyHealth, weekInfo.weekKey)
    val overEatingLimit = current.eatingOutCount > HealthStreakCalculator.EATING_OUT_WEEKLY_LIMIT

    var weightInput by remember(current.weightKg) {
        mutableStateOf(current.weightKg?.toString() ?: "")
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text("Sức khỏe & Streaks", fontSize = 24.sp, fontWeight = FontWeight.SemiBold)
            Text(
                text = "Tuần ${weekInfo.isoWeek}/${weekInfo.isoYear} · Check-in nhanh (<10s)",
                fontSize = 13.sp,
                color = ChronicleColors.TextMuted,
            )
        }

        // Gym Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(
                    1.dp,
                    if (current.gymCount >= 3) ChronicleColors.CatHealth else ChronicleColors.OutlineVariant,
                ),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Tập Gym (${current.gymCount}/3 buổi)", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text("🔥 ${streaks.gymStreak}w", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.CatSaving)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { onUpdateCurrentWeek { it.copy(gymCount = (it.gymCount - 1).coerceAtLeast(0)) } },
                            modifier = Modifier.weight(1f),
                        ) { Text("-1 Sửa") }
                        Button(
                            onClick = { onUpdateCurrentWeek { it.copy(gymCount = it.gymCount + 1) } },
                            modifier = Modifier.weight(1f),
                        ) { Text("+1 Buổi Gym") }
                    }
                }
            }
        }

        // Eating Out Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(
                    1.dp,
                    if (overEatingLimit) ChronicleColors.Coral else ChronicleColors.OutlineVariant,
                ),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(
                            text = "Ăn ngoài (${current.eatingOutCount}/1 lần)",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (overEatingLimit) ChronicleColors.Coral else ChronicleColors.TextPrimary,
                        )
                        Text("🥗 ${streaks.cleanEatingStreak}w", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.CatHealth)
                    }
                    if (overEatingLimit) {
                        Text(
                            text = "Đã vượt quota tuần — giảm lại nếu bấm nhầm để khôi phục streak.",
                            fontSize = 12.sp,
                            color = ChronicleColors.Coral,
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { onUpdateCurrentWeek { it.copy(eatingOutCount = (it.eatingOutCount - 1).coerceAtLeast(0)) } },
                            modifier = Modifier.weight(1f),
                        ) { Text("-1 Hoàn tác") }
                        Button(
                            onClick = { onUpdateCurrentWeek { it.copy(eatingOutCount = it.eatingOutCount + 1) } },
                            modifier = Modifier.weight(1f),
                        ) { Text("+1 Ăn ngoài") }
                    }
                }
            }
        }

        // Freeze week toggle
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Đóng băng tuần (Nghỉ phép / Ốm)", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Text("Không làm gãy streak và không cộng thêm tuần này", fontSize = 11.sp, color = ChronicleColors.TextMuted)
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
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Cân nặng tuần này (Mục tiêu: ${state.settings.weightGoal.targetKg} kg)",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedTextField(
                            value = weightInput,
                            onValueChange = { weightInput = it },
                            placeholder = { Text("VD: 68.2") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            modifier = Modifier.weight(1f),
                        )
                        Button(
                            onClick = {
                                val parsed = weightInput.replace(',', '.').toDoubleOrNull()
                                if (parsed != null && parsed in 20.0..300.0) {
                                    onUpdateCurrentWeek { it.copy(weightKg = parsed) }
                                }
                            },
                        ) { Text("Lưu kg") }
                    }
                }
            }
        }
    }
}
