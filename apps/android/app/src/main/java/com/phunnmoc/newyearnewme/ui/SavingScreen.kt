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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.domain.SavingRankCalculator
import com.phunnmoc.newyearnewme.ui.theme.ChronicleColors
import java.time.LocalDate

@Composable
fun SavingScreen(
    state: PlannerState,
    onSaveMonthlySaving: (month: Int, income: Long, fixedTotal: Long, otherExpenses: Long) -> Unit,
) {
    val today = remember { LocalDate.now() }
    val year = today.year
    var selectedMonth by remember { mutableIntStateOf(today.monthValue) }

    val yearLogs = state.monthlySavings.filter { it.year == year }
    val summary = SavingRankCalculator.yearSummary(yearLogs)
    val existing = yearLogs.firstOrNull { it.month == selectedMonth }
    val defaultFixed = SavingRankCalculator.fixedExpensesTotal(state.settings.fixedExpenses)

    var incomeInput by remember(selectedMonth, existing) {
        mutableStateOf((existing?.income ?: 0L).takeIf { it > 0 }?.toString() ?: "")
    }
    var fixedInput by remember(selectedMonth, existing, defaultFixed) {
        mutableStateOf((existing?.fixedExpensesTotal ?: defaultFixed).toString())
    }
    var otherInput by remember(selectedMonth, existing) {
        mutableStateOf((existing?.otherExpenses ?: 0L).toString())
    }
    var savedBanner by remember { mutableStateOf(false) }

    val incomeVal = incomeInput.toLongOrNull() ?: 0L
    val fixedVal = fixedInput.toLongOrNull() ?: 0L
    val otherVal = otherInput.toLongOrNull() ?: 0L
    val previewSaved = SavingRankCalculator.savedAmount(incomeVal, fixedVal, otherVal)
    val previewRank = SavingRankCalculator.rank(previewSaved, state.settings.savingRanks)
    val previewProgress = SavingRankCalculator.standardProgressPercent(
        previewSaved,
        state.settings.savingRanks.bronze,
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text("Tiết kiệm & Rank", fontSize = 24.sp, fontWeight = FontWeight.SemiBold)
            Text(
                text = "Năm $year · ${summary.standardMonthsCount}/12 tháng đạt chuẩn · Chuỗi ${summary.currentStandardStreak} tháng",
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
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Tổng tích lũy năm $year", fontSize = 12.sp, color = ChronicleColors.TextMuted)
                    Text(
                        text = SavingRankCalculator.formatMillions(summary.totalSaved),
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold,
                        color = ChronicleColors.CatSaving,
                    )
                }
            }
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = ChronicleColors.Surface),
                border = BorderStroke(1.dp, ChronicleColors.OutlineVariant),
                shape = RoundedCornerShape(10.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Check-in Tháng $selectedMonth", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { if (selectedMonth > 1) selectedMonth -= 1 }) { Text("‹") }
                            Button(onClick = { if (selectedMonth < 12) selectedMonth += 1 }) { Text("›") }
                        }
                    }

                    OutlinedTextField(
                        value = incomeInput,
                        onValueChange = { incomeInput = it.filter(Char::isDigit); savedBanner = false },
                        label = { Text("Tổng thu nhập tháng (VND)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = fixedInput,
                        onValueChange = { fixedInput = it.filter(Char::isDigit); savedBanner = false },
                        label = { Text("Tổng khoản cố định (VND)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = otherInput,
                        onValueChange = { otherInput = it.filter(Char::isDigit); savedBanner = false },
                        label = { Text("Chi tiêu phát sinh khác (VND)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    val rankColor = when (previewRank) {
                        SavingRank.DIAMOND -> ChronicleColors.CatStudy
                        SavingRank.GOLD -> ChronicleColors.CatSaving
                        SavingRank.SILVER -> ChronicleColors.Silver
                        SavingRank.BRONZE -> ChronicleColors.Bronze
                        SavingRank.NONE -> ChronicleColors.TextMuted
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(
                            text = "Tiết kiệm: ${SavingRankCalculator.formatMillions(previewSaved)}",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (previewSaved < 0) ChronicleColors.Coral else ChronicleColors.TextPrimary,
                        )
                        Text(
                            text = if (previewRank == SavingRank.NONE) {
                                "Chưa đạt ($previewProgress%)"
                            } else {
                                SavingRankCalculator.rankLabelVi(previewRank)
                            },
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = rankColor,
                        )
                    }

                    Button(
                        onClick = {
                            onSaveMonthlySaving(selectedMonth, incomeVal, fixedVal, otherVal)
                            savedBanner = true
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Lưu check-in Tháng $selectedMonth")
                    }
                    if (savedBanner) {
                        Text("Đã lưu & cập nhật Widget Hạng Tiết kiệm.", fontSize = 12.sp, color = ChronicleColors.CatHealth)
                    }
                }
            }
        }
    }
}
