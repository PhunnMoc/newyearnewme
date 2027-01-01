package com.phunnmoc.newyearnewme.widget

import android.content.Context
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.phunnmoc.newyearnewme.ChronicleApp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.ChronicleDeepLinks

/**
 * F3.2: Health & Streak Widget (4x2, Read-Only + ↻ Reload + Deep Link)
 * Intentionally Read-Only (no +1 button) to avoid accidental streak resets.
 */
class HealthStreakWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snapshot = (context.applicationContext as ChronicleApp).snapshotStore.readSnapshot()
        val localized = AppLocaleManager.wrapContext(context)
        provideContent {
            ChronicleWidgetShell(
                context = context,
                title = localized.getString(
                    if (snapshot.isHealthFrozen) R.string.widget_health_title_frozen
                    else R.string.widget_health_title
                ),
                deepLinkUri = ChronicleDeepLinks.HEALTH,
                snapshot = snapshot,
            ) {
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    Text(
                        text = localized.getString(
                            R.string.widget_health_gym,
                            snapshot.gymCount,
                            snapshot.gymTarget,
                        ),
                        style = TextStyle(
                            color = if (snapshot.gymCount >= snapshot.gymTarget) WidgetAccentGreen else WidgetTextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        ),
                        modifier = GlanceModifier.defaultWeight(),
                    )
                    Text(
                        text = "🔥 ${snapshot.gymStreak}w",
                        style = TextStyle(color = WidgetAccentAmber, fontSize = 12.sp, fontWeight = FontWeight.Bold),
                    )
                }
                Spacer(modifier = GlanceModifier.height(4.dp))
                val overEatingLimit = snapshot.eatingOutCount > snapshot.eatingOutLimit
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    Text(
                        text = localized.getString(
                            R.string.widget_health_eating_out,
                            snapshot.eatingOutCount,
                            snapshot.eatingOutLimit,
                        ),
                        style = TextStyle(
                            color = if (overEatingLimit) WidgetAccentCoral else WidgetTextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        ),
                        modifier = GlanceModifier.defaultWeight(),
                    )
                    Text(
                        text = "🥗 ${snapshot.cleanEatingStreak}w",
                        style = TextStyle(
                            color = if (overEatingLimit) WidgetAccentCoral else WidgetAccentGreen,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        ),
                    )
                }
                Spacer(modifier = GlanceModifier.height(6.dp))
                val currentW = snapshot.currentWeightKg?.let { String.format(java.util.Locale.US, "%.1f", it) } ?: "--"
                val targetW = String.format(java.util.Locale.US, "%.1f", snapshot.targetWeightKg)
                Text(
                    text = localized.getString(R.string.widget_health_weight, currentW, targetW),
                    style = TextStyle(color = WidgetTextMuted, fontSize = 11.sp),
                )
            }
        }
    }
}

class HealthStreakWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HealthStreakWidget()
}
