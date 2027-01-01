package com.phunnmoc.newyearnewme.widget

import android.content.Context
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Spacer
import androidx.glance.layout.height
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.phunnmoc.newyearnewme.ChronicleApp
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.ChronicleDeepLinks

/**
 * F2.4: Weekly Study Focus Widget (4x2, Read-Only + ↻ Reload + Deep Link)
 * Displays All-day Research items and Review Queue / Learning summary.
 */
class WeeklyStudyFocusWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snapshot = (context.applicationContext as ChronicleApp).snapshotStore.readSnapshot()
        val localized = AppLocaleManager.wrapContext(context)
        provideContent {
            ChronicleWidgetShell(
                context = context,
                title = localized.getString(R.string.widget_study_title),
                deepLinkUri = ChronicleDeepLinks.STUDY,
                snapshot = snapshot,
            ) {
                if (snapshot.todayResearchItems.isEmpty()) {
                    Text(
                        text = localized.getString(R.string.widget_study_empty),
                        style = TextStyle(color = WidgetTextMuted, fontSize = 11.sp),
                    )
                } else {
                    snapshot.todayResearchItems.take(2).forEach { item ->
                        val mark = if (item.isCompleted) "✓" else "○"
                        val color = if (item.isCompleted) WidgetAccentGreen else WidgetTextPrimary
                        Text(
                            text = "$mark ${item.title}",
                            style = TextStyle(color = color, fontSize = 12.sp),
                            maxLines = 1,
                        )
                        Spacer(modifier = GlanceModifier.height(3.dp))
                    }
                }
                Spacer(modifier = GlanceModifier.height(6.dp))
                val reviewText = if (snapshot.dueReviewCount > 0) {
                    localized.getString(R.string.widget_study_review_due, snapshot.dueReviewCount)
                } else ""
                Text(
                    text = localized.getString(
                        R.string.widget_study_footer,
                        snapshot.learningCount,
                        snapshot.masteredCount,
                        snapshot.totalStudyCards,
                        reviewText,
                    ),
                    style = TextStyle(
                        color = if (snapshot.dueReviewCount > 0) WidgetAccentAmber else WidgetAccentBlue,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium,
                    ),
                    maxLines = 1,
                )
            }
        }
    }
}

class WeeklyStudyFocusWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = WeeklyStudyFocusWidget()
}
