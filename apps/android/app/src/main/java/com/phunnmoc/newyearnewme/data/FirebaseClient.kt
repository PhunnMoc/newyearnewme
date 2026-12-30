package com.phunnmoc.newyearnewme.data

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreSettings
import com.google.firebase.firestore.PersistentCacheSettings

/**
 * Safely exposes FirebaseAuth and Cloud Firestore (with offline persistence enabled)
 * when `google-services.json` is configured. Returns null gracefully in Local Preview mode.
 */
class FirebaseClient(context: Context) {
    val isConfigured: Boolean
    val auth: FirebaseAuth?
    val firestore: FirebaseFirestore?

    init {
        val initialized = FirebaseApp.getApps(context).isNotEmpty() ||
            runCatching { FirebaseApp.initializeApp(context) != null }.getOrDefault(false)
        isConfigured = initialized
        if (initialized) {
            auth = FirebaseAuth.getInstance()
            firestore = FirebaseFirestore.getInstance().apply {
                firestoreSettings = FirebaseFirestoreSettings.Builder()
                    .setLocalCacheSettings(PersistentCacheSettings.newBuilder().build())
                    .build()
            }
        } else {
            auth = null
            firestore = null
        }
    }

    val currentUid: String?
        get() = auth?.currentUser?.uid
}
