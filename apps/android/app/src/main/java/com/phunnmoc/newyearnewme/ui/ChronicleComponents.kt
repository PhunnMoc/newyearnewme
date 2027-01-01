package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarViewMonth
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Savings
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.Widgets
import androidx.compose.material.icons.outlined.CalendarViewMonth
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.Savings
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.Widgets
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.annotation.StringRes
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import java.util.Locale
import kotlin.math.abs

@Composable
fun ChronicleHeader(
    eyebrow: String,
    title: String,
    modifier: Modifier = Modifier,
    trailing: @Composable RowScope.() -> Unit = {},
) {
    val palette = LocalChroniclePalette.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(top = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = eyebrow.uppercase(Locale.getDefault()),
                style = ChronicleType.MonoSm,
                color = palette.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = title,
                style = ChronicleType.DisplayMobile,
                color = palette.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
            content = trailing,
        )
    }
}

@Composable
fun ThemeToggleButton(
    isDark: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    Box(
        modifier = modifier
            .size(48.dp)
            .clip(CircleShape)
            .background(palette.surfaceLow)
            .border(1.dp, palette.outlineVariant, CircleShape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = if (isDark) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
            contentDescription = stringResource(R.string.common_toggle_theme),
            tint = palette.onSurface,
            modifier = Modifier.size(20.dp),
        )
    }
}

@Composable
fun ChronicleCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 24.dp,
    containerColor: Color = LocalChroniclePalette.current.surface,
    borderColor: Color = LocalChroniclePalette.current.outlineVariant,
    onClick: (() -> Unit)? = null,
    contentPadding: Dp = 16.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(cornerRadius)
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clip(shape).clickable(onClick = onClick) else Modifier),
        shape = shape,
        color = containerColor,
        border = BorderStroke(1.dp, borderColor),
        shadowElevation = 0.dp,
        tonalElevation = 0.dp,
    ) {
        Column(
            modifier = Modifier.padding(contentPadding),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            content = content,
        )
    }
}

@Composable
fun ChronicleProgressBar(
    progress: Float,
    fillColor: Color,
    modifier: Modifier = Modifier,
    height: Dp = 6.dp,
) {
    val palette = LocalChroniclePalette.current
    val clamped = progress.coerceIn(0f, 1f)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(CircleShape)
            .background(palette.surfaceHighest),
    ) {
        if (clamped > 0f) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(clamped)
                    .height(height)
                    .clip(CircleShape)
                    .background(fillColor),
            )
        }
    }
}

@Composable
fun BraindumpBox(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    onSubmit: () -> Unit,
    sentFeedback: Boolean,
    feedbackText: String,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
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
                if (value.isEmpty()) {
                    Text(
                        text = placeholder,
                        style = ChronicleType.BodySm,
                        color = palette.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                BasicTextField(
                    value = value,
                    onValueChange = onValueChange,
                    singleLine = true,
                    textStyle = ChronicleType.BodySm.copy(color = palette.onSurface),
                    cursorBrush = SolidColor(palette.primary),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { onSubmit() }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            Box(
                modifier = Modifier
                    .heightIn(min = 48.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(palette.primary)
                    .clickable(onClick = onSubmit)
                    .padding(horizontal = 16.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = stringResource(R.string.common_send),
                    style = ChronicleType.LabelSm,
                    color = palette.onPrimary,
                )
            }
        }
        if (sentFeedback) {
            Text(
                text = feedbackText,
                style = ChronicleType.MonoSm,
                color = palette.pastelGreenFg,
            )
        }
    }
}

private data class ChronicleTab(
    val route: String,
    @StringRes val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
)

private val ChronicleTabs = listOf(
    ChronicleTab("today", R.string.nav_today, Icons.Filled.Widgets, Icons.Outlined.Widgets),
    ChronicleTab("home", R.string.nav_year, Icons.Filled.CalendarViewMonth, Icons.Outlined.CalendarViewMonth),
    ChronicleTab("study", R.string.nav_study, Icons.Filled.MenuBook, Icons.Outlined.MenuBook),
    ChronicleTab("saving", R.string.nav_saving, Icons.Filled.Savings, Icons.Outlined.Savings),
    ChronicleTab("settings", R.string.nav_settings, Icons.Filled.Tune, Icons.Outlined.Tune),
)

@Composable
fun ChronicleBottomBar(
    currentRoute: String,
    onSelectRoute: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(palette.surfaceLow)
            .navigationBarsPadding(),
    ) {
        HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 4.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ChronicleTabs.forEach { tab ->
                val isSelected = currentRoute == tab.route ||
                    (tab.route == "today" && currentRoute == "health")
                val tint = if (isSelected) palette.primary else palette.onSurfaceVariant
                val label = stringResource(tab.labelRes)
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .clickable { onSelectRoute(tab.route) }
                        .padding(vertical = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    Icon(
                        imageVector = if (isSelected) tab.selectedIcon else tab.unselectedIcon,
                        contentDescription = label,
                        tint = tint,
                        modifier = Modifier.size(22.dp),
                    )
                    Text(
                        text = label,
                        style = ChronicleType.LabelSm.copy(fontSize = 11.sp),
                        color = tint,
                        maxLines = 1,
                        overflow = TextOverflow.Clip,
                    )
                }
            }
        }
    }
}

@StringRes
fun rankLabelRes(rank: SavingRank): Int = when (rank) {
    SavingRank.NONE -> R.string.rank_none
    SavingRank.BRONZE -> R.string.rank_bronze
    SavingRank.SILVER -> R.string.rank_silver
    SavingRank.GOLD -> R.string.rank_gold
    SavingRank.DIAMOND -> R.string.rank_diamond
}

@StringRes
fun monthShortRes(month: Int): Int = when (month) {
    1 -> R.string.month_short_1
    2 -> R.string.month_short_2
    3 -> R.string.month_short_3
    4 -> R.string.month_short_4
    5 -> R.string.month_short_5
    6 -> R.string.month_short_6
    7 -> R.string.month_short_7
    8 -> R.string.month_short_8
    9 -> R.string.month_short_9
    10 -> R.string.month_short_10
    11 -> R.string.month_short_11
    12 -> R.string.month_short_12
    else -> R.string.month_short_1
}

fun formatMillions1(value: Double): String {
    return String.format(Locale.US, "%.1f", value)
}

fun formatMillionsSigned(delta: Double): String {
    val sign = if (delta < 0) "−" else "+"
    val absVal = abs(delta)
    val formatted = if (absVal < 0.1 && absVal > 0.0) {
        String.format(Locale.US, "%.2fM", absVal)
    } else {
        String.format(Locale.US, "%.1fM", absVal)
    }
    return "$sign$formatted"
}
