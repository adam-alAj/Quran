package org.qrl.auth

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.first
import org.qrl.datastore.EncryptedTokenStore
import org.qrl.datastore.TokenBundle
import javax.inject.Inject
import javax.inject.Singleton

sealed interface SessionState {
    data object Loading : SessionState
    data object SignedOut : SessionState
    data object SignedIn : SessionState
}

fun interface SessionEndedListener {
    suspend fun onSessionEnded()
}

@Singleton
class SessionManager @Inject constructor(
    private val tokenStore: EncryptedTokenStore,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val listeners = mutableSetOf<SessionEndedListener>()

    val state: StateFlow<SessionState> = tokenStore.tokens
        .map { tokens -> if (tokens == null) SessionState.SignedOut else SessionState.SignedIn }
        .stateIn(scope, SharingStarted.Eagerly, SessionState.Loading)

    suspend fun establish(tokens: AuthTokenResponse) {
        tokenStore.save(TokenBundle(tokens.accessToken, tokens.refreshToken))
    }

    suspend fun currentTokens(): TokenBundle? = tokenStore.tokens.first()

    suspend fun saveRefreshed(tokens: AuthTokenResponse) = establish(tokens)

    fun addListener(listener: SessionEndedListener) {
        listeners += listener
    }

    fun removeListener(listener: SessionEndedListener) {
        listeners -= listener
    }

    suspend fun endSession(): String? {
        val refreshToken = currentTokens()?.refreshToken
        if (refreshToken != null) tokenStore.queueRevocation(refreshToken)
        tokenStore.clearTokens()
        listeners.toList().forEach { it.onSessionEnded() }
        return refreshToken
    }

    val pendingRevocations = tokenStore.pendingRevocations

    suspend fun markRevocationComplete(refreshToken: String) {
        tokenStore.removePendingRevocation(refreshToken)
    }
}
