package com.phunnmoc.newyearnewme.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalSize
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.phunnmoc.newyearnewme.ChronicleApp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.ChronicleDeepLinks
import com.phunnmoc.newyearnewme.data.WidgetSnapshot
import com.phunnmoc.newyearnewme.ui.monthShortRes

/**
 * F1.3: Year Progress Grid Widget (4x2, Read-Only + ↻ Reload + Deep Link)
 * Supports SizeMode.Responsive to stay crisp on narrow Fold cover screens.
 */
class YearProgressGridWidget : GlanceAppWidget() {
    companion object {
        private val COMPACT = DpSize(180.dp, 110.dp)
        private val WIDE = DpSize(270.dp, 110.dp)
    }

    override val sizeMode: SizeMode = SizeMode.Responsive(setOf(COMPACT, WIDE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snapshot = (context.applicationContext as ChronicleApp).snapshotStore.readSnapshot()
        provideContent {
            YearProgressContent(context, snapshot)
        }
    }
}

@Composable
private fun YearProgressContent(context: Context, snapshot: WidgetSnapshot) {
    val localized = AppLocaleManager.wrapContext(context)
    val size = LocalSize.current
    val isNarrow = size.width < 250.dp

    ChronicleWidgetShell(
        context = context,
        title = localized.getString(R.string.widget_year_title, snapshot.year),
        deepLinkUri = ChronicleDeepLinks.HOME,
        snapshot = snapshot,
    ) {
        if (isNarrow) {
            // Compact layout for Fold Cover (21:9)
            Text(
                text = localized.getString(
                    R.string.widget_year_compact_progress,
                    snapshot.yearTimePercent,
                    snapshot.goalCompletionPercent,
                ),
                style = TextStyle(color = WidgetAccentGreen, fontSize = 11.sp, fontWeight = FontWeight.Medium),
                maxLines = 1,
            )
            Spacer(modifier = GlanceModifier.height(6.dp))
            snapshot.upcomingDeadlines.take(2).forEach { item ->
                Text(
                    text = "• ${item.title}",
                    style = TextStyle(color = WidgetTextPrimary, fontSize = 11.sp),
                    maxLines = 1,
                )
            }
        } else {
            Row(modifier = GlanceModifier.fillMaxWidth()) {
                Column(modifier = GlanceModifier.defaultWeight()) {
                    val row1 = snapshot.monthlyCompletionDots.take(6)
                        .joinToString(" ") { if (it) "●" else "○" }
                    val row2 = snapshot.monthlyCompletionDots.drop(6).take(6)
                        .joinToString(" ") { if (it) "●" else "○" }
                    Text(text = row1, style = TextStyle(color = WidgetAccentBlue, fontSize = 12.sp))
                    Text(text = row2, style = TextStyle(color = WidgetAccentBlue, fontSize = 12.sp))
                    Spacer(modifier = GlanceModifier.height(6.dp))
                    Text(
                        text = localized.getString(R.string.widget_year_time_progress, snapshot.yearTimePercent),
                        style = TextStyle(color = WidgetTextMuted, fontSize = 11.sp),
                    )
                    Text(
                        text = localized.getString(
                            R.string.widget_year_goal_progress,
                            snapshot.goalCompletionPercent,
                            snapshot.completedGoals,
                            snapshot.totalGoals,
                        ),
                        style = TextStyle(color = WidgetAccentGreen, fontSize = 11.sp, fontWeight = FontWeight.Medium),
                    )
                }
                Spacer(modifier = GlanceModifier.width(10.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = localized.getString(
                            R.string.widget_year_deadline_header,
                            localized.getString(monthShortRes(snapshot.currentMonth)),
                        ),
                        style = TextStyle(color = WidgetTextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold),
                    )
                    Spacer(modifier = GlanceModifier.height(4.dp))
                    if (snapshot.upcomingDeadlines.isEmpty()) {
                        Text(
                            text = localized.getString(R.string.widget_year_all_done),
                            style = TextStyle(color = WidgetAccentGreen, fontSize = 11.sp),
                        )
                    } else {
                        snapshot.upcomingDeadlines.take(2).forEach { item ->
                            Text(
                                text = "• ${item.title}",
                                style = TextStyle(color = WidgetTextPrimary, fontSize = 11.sp),
                                maxLines = 1,
                            )
                            Spacer(modifier = GlanceModifier.height(3.dp))
                        }
                    }
                }
            }
        }
    }
}

class YearProgressGridWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = YearProgressGridWidget()
}
