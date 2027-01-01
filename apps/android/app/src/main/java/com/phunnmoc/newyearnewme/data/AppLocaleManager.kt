package com.phunnmoc.newyearnewme.data

import android.app.LocaleManager
import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.os.Build
import android.os.LocaleList
import java.util.Locale

enum class AppLanguage(val tag: String) {
    ENGLISH("en"),
    VIETNAMESE("vi"),
    SYSTEM("system");

    companion object {
        fun fromTag(tag: String?): AppLanguage = when (tag) {
            "vi" -> VIETNAMESE
            "system" -> SYSTEM
            else -> ENGLISH
        }
    }
}

/**
 * Persists and resolves the user's Per-App Language choice.
 *
 * - Defaults to [AppLanguage.ENGLISH] on first launch (even when the device OS is Vietnamese).
 * - Persists choice in SharedPreferences so [wrapContext] can apply it synchronously in
 *   `MainActivity.attachBaseContext` and inside Glance `provideGlance` on all API levels (26+).
 * - Syncs with Android 13+ [LocaleManager] when available.
 */
object AppLocaleManager {
    private const val PREFS_NAME = "chronicle_locale_prefs"
    private const val KEY_APP_LANGUAGE = "app_language"

    fun getLanguage(context: Context): AppLanguage {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return AppLanguage.fromTag(prefs.getString(KEY_APP_LANGUAGE, AppLanguage.ENGLISH.tag))
    }

    fun setLanguage(context: Context, language: AppLanguage) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_APP_LANGUAGE, language.tag).commit()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            runCatching {
                val localeManager = context.getSystemService(LocaleManager::class.java)
                val locales = when (language) {
                    AppLanguage.ENGLISH -> LocaleList.forLanguageTags("en")
                    AppLanguage.VIETNAMESE -> LocaleList.forLanguageTags("vi")
                    AppLanguage.SYSTEM -> LocaleList.getEmptyLocaleList()
                }
                localeManager?.applicationLocales = locales
            }
        }
    }

    fun resolveLocale(language: AppLanguage): Locale = when (language) {
        AppLanguage.ENGLISH -> Locale.ENGLISH
        AppLanguage.VIETNAMESE -> Locale("vi")
        AppLanguage.SYSTEM -> {
            val systemLocales = Resources.getSystem().configuration.locales
            if (!systemLocales.isEmpty) systemLocales[0] else Locale.ENGLISH
        }
    }

    fun wrapContext(base: Context): Context {
        val language = getLanguage(base)
        val targetLocale = resolveLocale(language)
        Locale.setDefault(targetLocale)
        val config = Configuration(base.resources.configuration)
        config.setLocale(targetLocale)
        config.setLocales(LocaleList(targetLocale))
        return base.createConfigurationContext(config)
    }
}
