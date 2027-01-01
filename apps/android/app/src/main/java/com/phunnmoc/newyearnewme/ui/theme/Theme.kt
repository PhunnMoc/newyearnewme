package com.phunnmoc.newyearnewme.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

@Immutable
data class ChroniclePalette(
    val isDark: Boolean,
    val primary: Color,
    val onPrimary: Color,
    val secondary: Color,
    val onSecondary: Color,
    val background: Color,
    val surfaceLow: Color,
    val surface: Color,
    val surfaceHigh: Color,
    val surfaceHighest: Color,
    val onSurface: Color,
    val onSurfaceVariant: Color,
    val outline: Color,
    val outlineVariant: Color,
    val error: Color,
    val errorContainer: Color,
    val success: Color,
    // Category & rank accents
    val catStudy: Color,
    val catHealth: Color,
    val catSaving: Color,
    val catOther: Color,
    val rankUnranked: Color,
    val rankBronze: Color,
    val rankSilver: Color,
    val rankGold: Color,
    val rankDiamond: Color,
    // Notion-style pastel pairs
    val pastelBlueBg: Color,
    val pastelBlueFg: Color,
    val pastelGreenBg: Color,
    val pastelGreenFg: Color,
    val pastelAmberBg: Color,
    val pastelAmberFg: Color,
    val pastelCoralBg: Color,
    val pastelCoralFg: Color,
    val pastelPurpleBg: Color,
    val pastelPurpleFg: Color,
)

val ChronicleDarkPalette = ChroniclePalette(
    isDark = true,
    primary = Color(0xFFFFFFFF),
    onPrimary = Color(0xFF1B1B1B),
    secondary = Color(0xFFC6C6C6),
    onSecondary = Color(0xFF1B1B1B),
    background = Color(0xFF131313),
    surfaceLow = Color(0xFF1B1B1B),
    surface = Color(0xFF1F1F1F),
    surfaceHigh = Color(0xFF2A2A2A),
    surfaceHighest = Color(0xFF353535),
    onSurface = Color(0xFFE2E2E2),
    onSurfaceVariant = Color(0xFFC6C6C6),
    outline = Color(0xFF919191),
    outlineVariant = Color(0xFF474747),
    error = Color(0xFFFFB4AB),
    errorContainer = Color(0xFF93000A),
    success = Color(0xFF86EFAC),
    catStudy = Color(0xFF93C5FD),
    catHealth = Color(0xFF86EFAC),
    catSaving = Color(0xFFFDE68A),
    catOther = Color(0xFFD8B4FE),
    rankUnranked = Color(0xFF919191),
    rankBronze = Color(0xFFFDBA74),
    rankSilver = Color(0xFFCBD5E1),
    rankGold = Color(0xFFFDE68A),
    rankDiamond = Color(0xFF93C5FD),
    pastelBlueBg = Color(0xFF1E3242),
    pastelBlueFg = Color(0xFF93C5FD),
    pastelGreenBg = Color(0xFF1E3528),
    pastelGreenFg = Color(0xFF86EFAC),
    pastelAmberBg = Color(0xFF3A2E1A),
    pastelAmberFg = Color(0xFFFDE68A),
    pastelCoralBg = Color(0xFF3F2021),
    pastelCoralFg = Color(0xFFFCA5A5),
    pastelPurpleBg = Color(0xFF2E233B),
    pastelPurpleFg = Color(0xFFD8B4FE),
)

val ChronicleLightPalette = ChroniclePalette(
    isDark = false,
    primary = Color(0xFF000000),
    onPrimary = Color(0xFFE2E2E2),
    secondary = Color(0xFF5E5E5E),
    onSecondary = Color(0xFFFFFFFF),
    background = Color(0xFFF9F9F9),
    surfaceLow = Color(0xFFF3F3F3),
    surface = Color(0xFFFFFFFF),
    surfaceHigh = Color(0xFFE8E8E8),
    surfaceHighest = Color(0xFFE2E2E2),
    onSurface = Color(0xFF1B1B1B),
    onSurfaceVariant = Color(0xFF474747),
    outline = Color(0xFF777777),
    outlineVariant = Color(0xFFC6C6C6),
    error = Color(0xFFBA1A1A),
    errorContainer = Color(0xFFFFDAD6),
    success = Color(0xFF1B4D2E),
    catStudy = Color(0xFF183B56),
    catHealth = Color(0xFF1B4D2E),
    catSaving = Color(0xFFD97706),
    catOther = Color(0xFF4B2B6B),
    rankUnranked = Color(0xFF919191),
    rankBronze = Color(0xFFFDBA74),
    rankSilver = Color(0xFF94A3B8),
    rankGold = Color(0xFFD97706),
    rankDiamond = Color(0xFF2563EB),
    pastelBlueBg = Color(0xFFD3E5EF),
    pastelBlueFg = Color(0xFF183B56),
    pastelGreenBg = Color(0xFFDBEDDB),
    pastelGreenFg = Color(0xFF1B4D2E),
    pastelAmberBg = Color(0xFFFDECC8),
    pastelAmberFg = Color(0xFF6B440B),
    pastelCoralBg = Color(0xFFFFE2DD),
    pastelCoralFg = Color(0xFF8B231C),
    pastelPurpleBg = Color(0xFFE8DEEE),
    pastelPurpleFg = Color(0xFF4B2B6B),
)

val LocalChroniclePalette = staticCompositionLocalOf { ChronicleDarkPalette }

object ChronicleType {
    val DisplayMobile = TextStyle(
        fontFamily = FontFamily.Serif,
        fontSize = 28.sp,
        fontWeight = FontWeight.SemiBold,
        lineHeight = 36.sp,
        letterSpacing = (-0.25).sp,
    )
    val TitleMd = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 15.sp,
        fontWeight = FontWeight.SemiBold,
        lineHeight = 22.sp,
        letterSpacing = 0.1.sp,
    )
    val BodyMd = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 14.sp,
        fontWeight = FontWeight.Normal,
        lineHeight = 21.sp,
        letterSpacing = 0.15.sp,
    )
    val BodySm = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 12.sp,
        fontWeight = FontWeight.Normal,
        lineHeight = 18.sp,
        letterSpacing = 0.2.sp,
    )
    val LabelLg = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 13.sp,
        fontWeight = FontWeight.SemiBold,
        lineHeight = 18.sp,
        letterSpacing = 0.25.sp,
    )
    val LabelSm = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 12.sp,
        fontWeight = FontWeight.SemiBold,
        lineHeight = 16.sp,
        letterSpacing = 0.4.sp,
    )
    val MonoDisplay = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontSize = 28.sp,
        fontWeight = FontWeight.SemiBold,
        lineHeight = 36.sp,
        letterSpacing = (-0.25).sp,
        fontFeatureSettings = "tnum",
    )
    val MonoMd = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontSize = 14.sp,
        fontWeight = FontWeight.Medium,
        lineHeight = 20.sp,
        fontFeatureSettings = "tnum",
    )
    val MonoSm = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
        lineHeight = 16.sp,
        fontFeatureSettings = "tnum",
    )
}

private val ChronicleDarkScheme = darkColorScheme(
    primary = ChronicleDarkPalette.primary,
    onPrimary = ChronicleDarkPalette.onPrimary,
    secondary = ChronicleDarkPalette.secondary,
    onSecondary = ChronicleDarkPalette.onSecondary,
    background = ChronicleDarkPalette.background,
    onBackground = ChronicleDarkPalette.onSurface,
    surface = ChronicleDarkPalette.surface,
    onSurface = ChronicleDarkPalette.onSurface,
    surfaceVariant = ChronicleDarkPalette.surfaceHigh,
    onSurfaceVariant = ChronicleDarkPalette.onSurfaceVariant,
    outline = ChronicleDarkPalette.outlineVariant,
    error = ChronicleDarkPalette.error,
    errorContainer = ChronicleDarkPalette.errorContainer,
)

private val ChronicleLightScheme = lightColorScheme(
    primary = ChronicleLightPalette.primary,
    onPrimary = ChronicleLightPalette.onPrimary,
    secondary = ChronicleLightPalette.secondary,
    onSecondary = ChronicleLightPalette.onSecondary,
    background = ChronicleLightPalette.background,
    onBackground = ChronicleLightPalette.onSurface,
    surface = ChronicleLightPalette.surface,
    onSurface = ChronicleLightPalette.onSurface,
    surfaceVariant = ChronicleLightPalette.surfaceHigh,
    onSurfaceVariant = ChronicleLightPalette.onSurfaceVariant,
    outline = ChronicleLightPalette.outlineVariant,
    error = ChronicleLightPalette.error,
    errorContainer = ChronicleLightPalette.errorContainer,
)

private val ChronicleTypography = Typography(
    displaySmall = ChronicleType.DisplayMobile,
    titleMedium = ChronicleType.TitleMd,
    bodyMedium = ChronicleType.BodyMd,
    bodySmall = ChronicleType.BodySm,
    labelLarge = ChronicleType.LabelLg,
    labelSmall = ChronicleType.LabelSm,
)

@Composable
fun ChronicleTheme(
    isDark: Boolean = true,
    content: @Composable () -> Unit,
) {
    val palette = if (isDark) ChronicleDarkPalette else ChronicleLightPalette
    val colorScheme = if (isDark) ChronicleDarkScheme else ChronicleLightScheme
    CompositionLocalProvider(LocalChroniclePalette provides palette) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = ChronicleTypography,
            content = content,
        )
    }
}
