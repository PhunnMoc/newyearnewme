package com.phunnmoc.newyearnewme

import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.ChronicleDeepLinks
import com.phunnmoc.newyearnewme.ui.ChronicleAppRoot

class MainActivity : ComponentActivity() {
    private var targetRoute by mutableStateOf("today")

    override fun attachBaseContext(newBase: Context) {
        super.attachBaseContext(AppLocaleManager.wrapContext(newBase))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        targetRoute = ChronicleDeepLinks.routeFromUri(intent?.dataString)
        val app = application as ChronicleApp

        setContent {
            ChronicleAppRoot(
                repository = app.repository,
                initialRoute = targetRoute,
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        targetRoute = ChronicleDeepLinks.routeFromUri(intent.dataString)
    }
}
