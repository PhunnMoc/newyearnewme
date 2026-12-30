package com.phunnmoc.newyearnewme.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object ChronicleColors {
    val Background = Color(0xFF131313)
    val SurfaceLow = Color(0xFF1B1B1B)
    val Surface = Color(0xFF1F1F1F)
    val SurfaceHigh = Color(0xFF2A2A2A)
    val OutlineVariant = Color(0xFF474747)
    val TextPrimary = Color(0xFFE2E2E2)
    val TextMuted = Color(0xFFA0A0A0)

    val CatStudy = Color(0xFF93C5FD)
    val CatHealth = Color(0xFF86EFAC)
    val CatSaving = Color(0xFFFDE68A)
    val CatOther = Color(0xFFD8B4FE)
    val Coral = Color(0xFFFCA5A5)
    val Bronze = Color(0xFFFDBA74)
    val Silver = Color(0xFFCBD5E1)
}

private val ChronicleDarkScheme = darkColorScheme(
    primary = Color.White,
    onPrimary = Color(0xFF1B1B1B),
    background = ChronicleColors.Background,
    onBackground = ChronicleColors.TextPrimary,
    surface = ChronicleColors.Surface,
    onSurface = ChronicleColors.TextPrimary,
    surfaceVariant = ChronicleColors.SurfaceHigh,
    onSurfaceVariant = ChronicleColors.TextMuted,
    outline = ChronicleColors.OutlineVariant,
    error = ChronicleColors.Coral,
)

@Composable
fun ChronicleTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ChronicleDarkScheme,
        content = content,
    )
}
