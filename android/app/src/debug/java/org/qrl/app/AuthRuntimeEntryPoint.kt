package org.qrl.app

import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import org.qrl.auth.AuthRepository
import org.qrl.auth.AuthApi
import org.qrl.auth.SessionManager
import org.qrl.network.ConnectivityMonitor

@EntryPoint
@InstallIn(SingletonComponent::class)
interface AuthRuntimeEntryPoint {
    fun authApi(): AuthApi
    fun authRepository(): AuthRepository
    fun sessionManager(): SessionManager
    fun connectivityMonitor(): ConnectivityMonitor
}
