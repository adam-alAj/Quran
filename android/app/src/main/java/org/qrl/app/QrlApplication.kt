package org.qrl.app

import android.app.Application
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import dagger.hilt.android.HiltAndroidApp
import javax.inject.Inject
import org.qrl.auth.AuthRepository
import org.qrl.auth.SessionEndedListener
import org.qrl.auth.SessionManager
import org.qrl.database.QrlDatabase

@HiltAndroidApp
class QrlApplication : Application() {
    @Inject lateinit var authRepository: AuthRepository
    @Inject lateinit var sessions: SessionManager
    @Inject lateinit var database: QrlDatabase
    private val startupScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        sessions.addListener(SessionEndedListener { database.clearAllTables() })
        startupScope.launch { authRepository.restoreSession() }
    }
}
