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
import com.phunnmoc.newyearnewme.domain.SavingRank
import com.phunnmoc.newyearnewme.domain.SavingRankCalculator
import com.phunnmoc.newyearnewme.ui.monthShortRes
import com.phunnmoc.newyearnewme.ui.rankLabelRes

/**
 * F4.2: Saving Rank Badge Widget (2x2, Read-Only + ↻ Reload + Deep Link)
 */
class SavingRankWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snapshot = (context.applicationContext as ChronicleApp).snapshotStore.readSnapshot()
        val localized = AppLocaleManager.wrapContext(context)
        provideContent {
            val rankColor = when (snapshot.latestSavingRank) {
                SavingRank.DIAMOND -> WidgetAccentBlue
                SavingRank.GOLD -> WidgetAccentAmber
                SavingRank.SILVER -> WidgetTextPrimary
                SavingRank.BRONZE -> WidgetAccentCoral
                SavingRank.NONE -> WidgetTextMuted
            }
            ChronicleWidgetShell(
                context = context,
                title = localized.getString(monthShortRes(snapshot.latestSavingMonth)),
                deepLinkUri = ChronicleDeepLinks.SAVING,
                snapshot = snapshot,
            ) {
                Text(
                    text = localized.getString(rankLabelRes(snapshot.latestSavingRank)),
                    style = TextStyle(color = rankColor, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                    maxLines = 1,
                )
                Spacer(modifier = GlanceModifier.height(2.dp))
                val subtitle = if (snapshot.latestSavingRank == SavingRank.NONE) {
                    localized.getString(R.string.widget_saving_to_standard, snapshot.latestStandardProgressPercent)
                } else {
                    SavingRankCalculator.formatMillions(snapshot.latestSavingAmount)
                }
                Text(
                    text = subtitle,
                    style = TextStyle(color = WidgetTextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium),
                )
                Spacer(modifier = GlanceModifier.height(6.dp))
                Text(
                    text = localized.getString(
                        R.string.widget_saving_year_footer,
                        SavingRankCalculator.formatMillions(snapshot.yearTotalSaved),
                        snapshot.standardMonthsCount,
                    ),
                    style = TextStyle(color = WidgetTextMuted, fontSize = 10.sp),
                    maxLines = 1,
                )
            }
        }
    }
}

class SavingRankWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = SavingRankWidget()
}
