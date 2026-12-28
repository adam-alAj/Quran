package org.qrl.auth

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow
import org.qrl.datastore.TokenBundle

interface SessionStateSource {
    val state: StateFlow<SessionState>
}

interface AuthSessionStore : SessionStateSource {
    val pendingRevocations: Flow<Set<String>>

    suspend fun establish(tokens: AuthTokenResponse)
    suspend fun currentTokens(): TokenBundle?
    suspend fun saveRefreshed(tokens: AuthTokenResponse)
    fun markSignedOut()
    suspend fun clearInvalidSession()
    suspend fun endSession(): String?
    suspend fun markRevocationComplete(refreshToken: String)
}
