package com.phunnmoc.newyearnewme.widget

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.Action
import androidx.glance.action.ActionParameters
import androidx.glance.action.clickable
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.phunnmoc.newyearnewme.ChronicleApp
import com.phunnmoc.newyearnewme.MainActivity
import com.phunnmoc.newyearnewme.R
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.WidgetSnapshot

val WidgetBg = ColorProvider(Color(0xFF1F1F1F))
val WidgetSurface = ColorProvider(Color(0xFF2A2A2A))
val WidgetTextPrimary = ColorProvider(Color(0xFFE2E2E2))
val WidgetTextMuted = ColorProvider(Color(0xFFA0A0A0))
val WidgetAccentBlue = ColorProvider(Color(0xFF93C5FD))
val WidgetAccentGreen = ColorProvider(Color(0xFF86EFAC))
val WidgetAccentAmber = ColorProvider(Color(0xFFFDE68A))
val WidgetAccentCoral = ColorProvider(Color(0xFFFCA5A5))
val WidgetAccentPurple = ColorProvider(Color(0xFFD8B4FE))

suspend fun refreshAllChronicleWidgets(context: Context) {
    runCatching { YearProgressGridWidget().updateAll(context) }
    runCatching { WeeklyStudyFocusWidget().updateAll(context) }
    runCatching { HealthStreakWidget().updateAll(context) }
    runCatching { SavingRankWidget().updateAll(context) }
}

fun deepLinkAction(context: Context, uriString: String): Action {
    val intent = Intent(context, MainActivity::class.java).apply {
        action = Intent.ACTION_VIEW
        data = Uri.parse(uriString)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    return actionStartActivity(intent)
}

/**
 * Shared ↻ Reload ActionCallback used by all 4 Read-Only Glance Widgets.
 * Fetches latest snapshot from Firestore (or local cache when offline) and redraws widgets.
 */
class ReloadWidgetActionCallback : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters,
    ) {
        val app = context.applicationContext as? ChronicleApp ?: return
        runCatching {
            app.repository.refreshFromRemote()
        }.onFailure {
            // Keep existing snapshot visible on network failure
            refreshAllChronicleWidgets(context)
        }
    }
}

@Composable
fun ChronicleWidgetShell(
    context: Context,
    title: String,
    deepLinkUri: String,
    snapshot: WidgetSnapshot,
    content: @Composable () -> Unit,
) {
    val localizedContext = AppLocaleManager.wrapContext(context)
    GlanceTheme {
        Column(
            modifier = GlanceModifier
                .fillMaxSize()
                .cornerRadius(24.dp)
                .background(WidgetBg)
                .padding(14.dp),
        ) {
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = title,
                    style = TextStyle(
                        color = WidgetTextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    ),
                    maxLines = 1,
                    modifier = GlanceModifier
                        .defaultWeight()
                        .clickable(deepLinkAction(context, deepLinkUri)),
                )
                Text(
                    text = snapshot.lastSyncedLabel,
                    style = TextStyle(color = WidgetTextMuted, fontSize = 10.sp),
                )
                Spacer(modifier = GlanceModifier.width(6.dp))
                Text(
                    text = "↻",
                    style = TextStyle(
                        color = WidgetTextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    ),
                    modifier = GlanceModifier
                        .cornerRadius(12.dp)
                        .background(WidgetSurface)
                        .padding(horizontal = 8.dp, vertical = 2.dp)
                        .clickable(actionRunCallback<ReloadWidgetActionCallback>()),
                )
            }

            Spacer(modifier = GlanceModifier.height(8.dp))

            if (!snapshot.isSignedIn) {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .clickable(deepLinkAction(context, deepLinkUri)),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = localizedContext.getString(R.string.widget_tap_sign_in),
                        style = TextStyle(color = WidgetTextMuted, fontSize = 12.sp),
                    )
                }
            } else {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .clickable(deepLinkAction(context, deepLinkUri)),
                ) {
                    content()
                }
            }
        }
    }
}
