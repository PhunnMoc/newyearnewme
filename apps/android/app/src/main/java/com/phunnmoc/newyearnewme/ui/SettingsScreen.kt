package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Logout
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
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
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.phunnmoc.newyearnewme.data.PlannerState
import com.phunnmoc.newyearnewme.ui.theme.ChronicleType
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette

/**
 * Tab 5: Aligned 1-to-1 with Stitch screen `15_android_settings_body.html`:
 * - Header: `newyearnewme · {planYear}` + Serif `Cài đặt` + green `Đã đồng bộ` pill + 48dp Dark/Light toggle
 * - Section 1: Tài khoản Google (avatar, name/email, Đồng bộ ngay & Đổi tài khoản)
 * - Section 2: Giao diện & Năm mặc định (Nền tối / Nền sáng + Năm kế hoạch input + Lưu)
 * - Section 3: Nhắc nhở & Widget (3 divided toggle rows)
 * - Section 4: Full-width 24dp red-bordered `Đăng xuất tài khoản` button
 */
@Composable
fun SettingsScreen(
    state: PlannerState,
    userName: String,
    userEmail: String,
    isFirebaseConfigured: Boolean,
    onToggleTheme: () -> Unit,
    onSetDarkTheme: (Boolean) -> Unit,
    onSavePlanYear: (Int) -> Unit,
    onToggleReminder: (String) -> Unit,
    onSyncNow: () -> Unit,
    onSwitchAccount: () -> Unit,
    onSignOut: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    var yearInput by remember(state.planYear) { mutableStateOf(state.planYear.toString()) }
    var statusPill by remember { mutableStateOf("Đã đồng bộ") }
    var accountNotice by remember { mutableStateOf<String?>(null) }

    val initials = remember(userName) {
        userName.trim()
            .split(Regex("\\s+"))
            .filter { it.isNotEmpty() }
            .take(2)
            .joinToString("") { it.first().uppercase() }
            .ifEmpty { "MN" }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        // Header
        item {
            ChronicleHeader(
                eyebrow = "newyearnewme · ${state.planYear}",
                title = "Cài đặt",
                trailing = {
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(palette.pastelGreenBg)
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                    ) {
                        Text(
                            text = statusPill,
                            style = ChronicleType.MonoSm,
                            color = palette.pastelGreenFg,
                        )
                    }
                    ThemeToggleButton(isDark = state.isDarkTheme, onClick = onToggleTheme)
                },
            )
        }

        // Section 1: Tài khoản Google
        item {
            ChronicleCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Tài khoản Google", style = ChronicleType.TitleMd, color = palette.onSurface)
                    Text(
                        text = if (isFirebaseConfigured) "Đang liên kết" else "Chế độ Preview",
                        style = ChronicleType.MonoSm,
                        color = palette.success,
                    )
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(palette.surfaceLow)
                        .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(palette.primary),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = initials,
                            style = ChronicleType.MonoSm,
                            color = palette.onPrimary,
                        )
                    }
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                    ) {
                        Text(
                            text = userName,
                            style = ChronicleType.TitleMd,
                            color = palette.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = userEmail,
                            style = ChronicleType.MonoSm,
                            color = palette.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.surfaceLow)
                            .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable {
                                onSyncNow()
                                statusPill = "Đã đồng bộ"
                                accountNotice = "Đã làm mới dữ liệu & cập nhật 4 Widgets."
                            }
                            .padding(horizontal = 10.dp),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Sync,
                            contentDescription = null,
                            tint = palette.onSurface,
                            modifier = Modifier.size(16.dp),
                        )
                        Box(Modifier.width(6.dp))
                        Text("Đồng bộ ngay", style = ChronicleType.LabelSm, color = palette.onSurface)
                    }

                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.surfaceLow)
                            .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable {
                                if (isFirebaseConfigured) {
                                    onSwitchAccount()
                                } else {
                                    accountNotice = "Thêm google-services.json để liên kết Google Account thật."
                                }
                            }
                            .padding(horizontal = 10.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("Đổi tài khoản", style = ChronicleType.LabelSm, color = palette.onSurface)
                    }
                }

                if (accountNotice != null) {
                    Text(
                        text = accountNotice!!,
                        style = ChronicleType.MonoSm,
                        color = palette.onSurfaceVariant,
                    )
                }
            }
        }

        // Section 2: Giao diện & Năm mặc định
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Giao diện & Năm mặc định", style = ChronicleType.TitleMd, color = palette.onSurface)

                ChronicleCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        ThemeChoiceButton(
                            label = "Nền tối",
                            icon = Icons.Outlined.DarkMode,
                            selected = state.isDarkTheme,
                            onClick = { onSetDarkTheme(true) },
                            modifier = Modifier.weight(1f),
                        )
                        ThemeChoiceButton(
                            label = "Nền sáng",
                            icon = Icons.Outlined.LightMode,
                            selected = !state.isDarkTheme,
                            onClick = { onSetDarkTheme(false) },
                            modifier = Modifier.weight(1f),
                        )
                    }

                    HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)

                    val saveYearAction: () -> Unit = {
                        yearInput.toIntOrNull()?.let { parsed ->
                            if (parsed in 2000..2100) {
                                onSavePlanYear(parsed)
                                statusPill = "Đã lưu $parsed"
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Năm kế hoạch",
                            style = ChronicleType.BodySm,
                            color = palette.onSurfaceVariant,
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .width(96.dp)
                                    .heightIn(min = 48.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(palette.surfaceLow)
                                    .border(1.dp, palette.outlineVariant, RoundedCornerShape(12.dp))
                                    .padding(horizontal = 12.dp),
                                contentAlignment = Alignment.CenterStart,
                            ) {
                                BasicTextField(
                                    value = yearInput,
                                    onValueChange = { yearInput = it.filter(Char::isDigit).take(4) },
                                    singleLine = true,
                                    textStyle = ChronicleType.MonoMd.copy(color = palette.onSurface),
                                    cursorBrush = SolidColor(palette.primary),
                                    keyboardOptions = KeyboardOptions(
                                        keyboardType = KeyboardType.Number,
                                        imeAction = ImeAction.Done,
                                    ),
                                    keyboardActions = KeyboardActions(onDone = { saveYearAction() }),
                                    modifier = Modifier.fillMaxWidth(),
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .heightIn(min = 48.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(palette.primary)
                                    .clickable(onClick = saveYearAction)
                                    .padding(horizontal = 16.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text("Lưu", style = ChronicleType.LabelSm, color = palette.onPrimary)
                            }
                        }
                    }
                }
            }
        }

        // Section 3: Nhắc nhở & Widget
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Nhắc nhở & Widget", style = ChronicleType.TitleMd, color = palette.onSurface)

                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(24.dp),
                    color = palette.surfaceLow,
                    border = BorderStroke(1.dp, palette.outlineVariant),
                    shadowElevation = 0.dp,
                    tonalElevation = 0.dp,
                ) {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        ReminderRow(
                            title = "Check-in cuối ngày",
                            subtitle = "Nhắc lúc 21:30 nếu chưa check-in",
                            checked = state.remindDailyCheckIn,
                            onToggle = { onToggleReminder("daily_checkin") },
                        )
                        HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)
                        ReminderRow(
                            title = "Ôn tập nhẹ (30 / 60 ngày)",
                            subtitle = "Đưa Topic cũ vào hàng đợi tuần",
                            checked = state.remindLightReview,
                            onToggle = { onToggleReminder("light_review") },
                        )
                        HorizontalDivider(thickness = 1.dp, color = palette.outlineVariant)
                        ReminderRow(
                            title = "Widget Biến động nhanh",
                            subtitle = "Cập nhật thẳng vào Tích lũy ròng",
                            checked = state.enableQuickVariableWidget,
                            onToggle = { onToggleReminder("quick_variable_widget") },
                        )
                    }
                }
            }
        }

        // Section 4: Đăng xuất tài khoản
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .border(1.dp, palette.error, RoundedCornerShape(24.dp))
                    .clickable {
                        onSignOut()
                        statusPill = "Đã đăng xuất"
                    }
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = Icons.Outlined.Logout,
                    contentDescription = null,
                    tint = palette.error,
                    modifier = Modifier.size(18.dp),
                )
                Box(Modifier.width(8.dp))
                Text(
                    text = "Đăng xuất tài khoản",
                    style = ChronicleType.LabelLg,
                    color = palette.error,
                )
            }
        }
    }
}

@Composable
private fun ThemeChoiceButton(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalChroniclePalette.current
    Row(
        modifier = modifier
            .heightIn(min = 48.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) palette.surfaceHigh else palette.surfaceLow)
            .border(
                1.dp,
                if (selected) palette.primary else palette.outlineVariant,
                RoundedCornerShape(12.dp),
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = palette.onSurface,
            modifier = Modifier.size(16.dp),
        )
        Box(Modifier.width(6.dp))
        Text(text = label, style = ChronicleType.LabelSm, color = palette.onSurface)
    }
}

@Composable
private fun ReminderRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onToggle: () -> Unit,
) {
    val palette = LocalChroniclePalette.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .clickable(onClick = onToggle)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(end = 12.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(text = title, style = ChronicleType.TitleMd, color = palette.onSurface)
            Text(text = subtitle, style = ChronicleType.BodySm, color = palette.onSurfaceVariant)
        }
        Box(
            modifier = Modifier
                .size(24.dp)
                .clip(RoundedCornerShape(6.dp))
                .background(if (checked) palette.primary else Color.Transparent)
                .border(
                    1.5.dp,
                    if (checked) palette.primary else palette.outline,
                    RoundedCornerShape(6.dp),
                ),
            contentAlignment = Alignment.Center,
        ) {
            if (checked) {
                Icon(
                    imageVector = Icons.Outlined.Check,
                    contentDescription = null,
                    tint = palette.onPrimary,
                    modifier = Modifier.size(16.dp),
                )
            }
        }
    }
}
