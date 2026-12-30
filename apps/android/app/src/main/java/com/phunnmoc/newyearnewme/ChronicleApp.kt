package com.phunnmoc.newyearnewme

import android.app.Application
import com.phunnmoc.newyearnewme.data.FirebaseClient
import com.phunnmoc.newyearnewme.data.PlannerRepository
import com.phunnmoc.newyearnewme.data.WidgetSnapshotStore

class ChronicleApp : Application() {
    lateinit var firebaseClient: FirebaseClient
        private set
    lateinit var snapshotStore: WidgetSnapshotStore
        private set
    lateinit var repository: PlannerRepository
        private set

    override fun onCreate() {
        super.onCreate()
        firebaseClient = FirebaseClient(this)
        snapshotStore = WidgetSnapshotStore(this)
        repository = PlannerRepository(this, firebaseClient, snapshotStore)
    }
}
