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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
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
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.domain.SavingRankCalculator
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.time.LocalDate
import kotlin.math.abs

/**
 * Tab 4: Aligned 1-to-1 with Stitch screen `12_android_saving_body.html`:
 * - Header: `THÁNG MM · YEAR` + Serif `Tiết kiệm` + Rank pill + 48dp Dark/Light toggle
 * - Section 1: 24dp card with `Tích lũy cuối tháng`, `Chuẩn 20.0M`, big mono amount + formula, yellow bar
 * - Section 2: `Tiền sống cố định` 24dp bordered box with borderless numeric input + `tr/tháng` + `Lưu`
 * - Section 3: `Widget Biến động` 24dp card with 4-col quick chips (-50k, -200k, -500k, +500k), custom entry, and last entry footer
 */
@Composable
fun SavingScreen(
    state: PlannerState,
    onUpdateLivingCost: (Double) -> Unit,
    onAddVariableEntry: (note: String, deltaMillions: Double) -> Unit,
    onToggleTheme: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    val today = remember { LocalDate.now() }
    val year = state.planYear
    val month = today.monthValue
    val monthPadded = month.toString().padStart(2, '0')
    val currentMonthKey = "$year-$monthPadded"

    val monthEntries = state.variableEntries.filter { it.monthKey == currentMonthKey }
    val varTotalMillions = monthEntries.sumOf { it.deltaMillions }
    val netMonthMillions = state.monthlyIncomeMillions - state.livingCostMillions + varTotalMillions
    val netMonthVnd = (netMonthMillions * 1_000_000.0).toLong()
    val currentRank = SavingRankCalculator.rank(netMonthVnd, state.settings.savingRanks)
    val goldTargetMillions = state.settings.savingRanks.gold / 1_000_000.0
    val barProgress = if (goldTargetMillions > 0.0) {
        (netMonthMillions / goldTargetMillions).toFloat().coerceIn(0f, 1f)
    } else 0f

    var livingCostInput by remember(state.livingCostMillions) {
        mutableStateOf(formatMillions1(state.livingCostMillions))
    }
    var savedLivingFeedback by remember { mutableStateOf(false) }

    var customNote by remember { mutableStateOf("") }
    var customAmount by remember { mutableStateOf("") }

    val rankPillBg = when (currentRank) {
        SavingRank.DIAMOND -> palette.pastelBlueBg
        SavingRank.GOLD, SavingRank.BRONZE -> palette.pastelAmberBg
        SavingRank.SILVER, SavingRank.NONE -> palette.surfaceHigh
    }
    val rankPillFg = when (currentRank) {
        SavingRank.DIAMOND -> palette.pastelBlueFg
        SavingRank.GOLD, SavingRank.BRONZE -> palette.pastelAmberFg
        SavingRank.SILVER, SavingRank.NONE -> palette.onSurface
    }

    val varFormulaPart = if (varTotalMillions < 0) {
        "− ${formatMillions1(abs(varTotalMillions))}"
    } else if (varTotalMillions > 0) {
        "+ ${formatMillions1(varTotalMillions)}"
    } else {
        "− 0.0"
    }
    val formulaSummary = "${formatMillions1(state.monthlyIncomeMillions)} − ${formatMillions1(state.livingCostMillions)} $varFormulaPart"

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        // Header
        item {
            ChronicleHeader(
                eyebrow = "THÁNG $monthPadded · $year",
                title = "Tiết kiệm",
                trailing = {
                    Row(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(rankPillBg)
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.WorkspacePremium,
                            contentDescription = null,
                            tint = rankPillFg,
                            modifier = Modifier.size(16.dp),
                        )
                        Text(
                            text = SavingRankCalculator.rankLabelVi(currentRank),
                            style = ChronicleType.MonoSm,
                            color = rankPillFg,
                        )
                    }
                    ThemeToggleButton(isDark = state.isDarkTheme, onClick = onToggleTheme)
                },
            )
        }

        // Section 1: Tích lũy cuối tháng
        item {
            ChronicleCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Tích lũy cuối tháng", style = ChronicleType.TitleMd, color = palette.onSurface)
                    Text(
                        text = "Chuẩn ${formatMillions1(goldTargetMillions)}M",
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    Text(
                        text = "${formatMillions1(netMonthMillions)}M",
                        style = ChronicleType.MonoDisplay,
                        color = if (netMonthMillions < 0) palette.pastelCoralFg else palette.onSurface,
                    )
                    Text(
                        text = formulaSummary,
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }

                ChronicleProgressBar(
                    progress = barProgress,
                    fillColor = palette.catSaving,
                    height = 8.dp,
                )
            }
        }

        // Section 2: Tiền sống cố định
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Tiền sống cố định", style = ChronicleType.TitleMd, color = palette.onSurface)
                    Text("Cố định/tháng", style = ChronicleType.MonoSm, color = palette.onSurfaceVariant)
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(24.dp))
                        .background(palette.surfaceLow)
                        .border(1.dp, palette.outlineVariant, RoundedCornerShape(24.dp))
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .padding(horizontal = 6.dp),
                        contentAlignment = Alignment.CenterStart,
                    ) {
                        BasicTextField(
                            value = livingCostInput,
                            onValueChange = {
                                livingCostInput = it
                                savedLivingFeedback = false
                            },
                            singleLine = true,
                            textStyle = ChronicleType.MonoMd.copy(color = palette.onSurface),
                            cursorBrush = SolidColor(palette.primary),
                            keyboardOptions = KeyboardOptions(
                                keyboardType = KeyboardType.Decimal,
                                imeAction = ImeAction.Done,
                            ),
                            keyboardActions = KeyboardActions(onDone = {
                                livingCostInput.replace(',', '.').toDoubleOrNull()?.let { parsed ->
                                    onUpdateLivingCost(parsed)
                                    savedLivingFeedback = true
                                }
                            }),
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    Text(
                        text = "tr/tháng",
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                    Box(
                        modifier = Modifier
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.surfaceHigh)
                            .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable {
                                livingCostInput.replace(',', '.').toDoubleOrNull()?.let { parsed ->
                                    onUpdateLivingCost(parsed)
                                    savedLivingFeedback = true
                                }
                            }
                            .padding(horizontal = 16.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = if (savedLivingFeedback) "Đã lưu" else "Lưu",
                            style = ChronicleType.LabelSm,
                            color = if (savedLivingFeedback) palette.pastelGreenFg else palette.onSurface,
                        )
                    }
                }
            }
        }

        // Section 3: Widget Biến động
        item {
            val varTotalLabel = "${formatMillionsSigned(varTotalMillions)} tháng này"
            val varTotalColor = if (varTotalMillions < 0) palette.pastelCoralFg else palette.pastelGreenFg

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Widget Biến động", style = ChronicleType.TitleMd, color = palette.onSurface)
                    Text(varTotalLabel, style = ChronicleType.MonoSm, color = varTotalColor)
                }

                ChronicleCard {
                    // 4-column quick-tap chips
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        QuickVarChip(
                            label = "−50k",
                            isPositive = false,
                            onClick = { onAddVariableEntry("Cà phê / vặt", -0.05) },
                            modifier = Modifier.weight(1f),
                        )
                        QuickVarChip(
                            label = "−200k",
                            isPositive = false,
                            onClick = { onAddVariableEntry("Ăn ngoài", -0.2) },
                            modifier = Modifier.weight(1f),
                        )
                        QuickVarChip(
                            label = "−500k",
                            isPositive = false,
                            onClick = { onAddVariableEntry("Phát sinh", -0.5) },
                            modifier = Modifier.weight(1f),
                        )
                        QuickVarChip(
                            label = "+500k",
                            isPositive = true,
                            onClick = { onAddVariableEntry("Thu thêm", 0.5) },
                            modifier = Modifier.weight(1f),
                        )
                    }

                    HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)

                    // 1-row custom entry
                    val submitCustom: () -> Unit = {
                        val parsed = customAmount.replace(',', '.').toDoubleOrNull()
                        if (parsed != null && parsed != 0.0) {
                            onAddVariableEntry(customNote, parsed)
                            customNote = ""
                            customAmount = ""
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(palette.surfaceLow)
                                .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                                .padding(horizontal = 10.dp),
                            contentAlignment = Alignment.CenterStart,
                        ) {
                            if (customNote.isEmpty()) {
                                Text(
                                    text = "Ghi chú (vd: Grab, quà...)",
                                    style = ChronicleType.BodySm,
                                    color = palette.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            BasicTextField(
                                value = customNote,
                                onValueChange = { customNote = it },
                                singleLine = true,
                                textStyle = ChronicleType.BodySm.copy(color = palette.onSurface),
                                cursorBrush = SolidColor(palette.primary),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }

                        Box(
                            modifier = Modifier
                                .width(72.dp)
                                .heightIn(min = 48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(palette.surfaceLow)
                                .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                                .padding(horizontal = 8.dp),
                            contentAlignment = Alignment.CenterStart,
                        ) {
                            if (customAmount.isEmpty()) {
                                Text(
                                    text = "-0.3",
                                    style = ChronicleType.MonoSm,
                                    color = palette.onSurfaceVariant,
                                )
                            }
                            BasicTextField(
                                value = customAmount,
                                onValueChange = { customAmount = it },
                                singleLine = true,
                                textStyle = ChronicleType.MonoSm.copy(color = palette.onSurface),
                                cursorBrush = SolidColor(palette.primary),
                                keyboardOptions = KeyboardOptions(
                                    keyboardType = KeyboardType.Number,
                                    imeAction = ImeAction.Done,
                                ),
                                keyboardActions = KeyboardActions(onDone = { submitCustom() }),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }

                        Box(
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(palette.primary)
                                .clickable(onClick = submitCustom)
                                .padding(horizontal = 14.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "Thêm",
                                style = ChronicleType.LabelSm,
                                color = palette.onPrimary,
                            )
                        }
                    }

                    // Footer: Gần nhất
                    val lastEntry = monthEntries.firstOrNull()
                    val lastLabel = if (lastEntry != null) {
                        "Gần nhất: ${lastEntry.note} (${formatMillionsSigned(lastEntry.deltaMillions)})"
                    } else {
                        "Chưa có khoản biến động tháng này."
                    }
                    Text(
                        text = lastLabel,
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun QuickVarChip(
    label: String,
    isPositive: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    val bg = if (isPositive) palette.pastelGreenBg else palette.surfaceLow
    val fg = if (isPositive) palette.pastelGreenFg else palette.onSurface
    val border = if (isPositive) palette.pastelGreenFg else palette.outlineVariant

    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = label,
            style = ChronicleType.MonoSm,
            color = fg,
            maxLines = 1,
        )
    }
}
