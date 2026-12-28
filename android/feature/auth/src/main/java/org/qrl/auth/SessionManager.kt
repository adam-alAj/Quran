package org.qrl.auth

import java.util.concurrent.CopyOnWriteArraySet
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import org.qrl.datastore.EncryptedTokenStore
import org.qrl.datastore.TokenBundle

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
) : AuthSessionStore {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val listeners = CopyOnWriteArraySet<SessionEndedListener>()
    private val mutableState = MutableStateFlow<SessionState>(SessionState.Loading)
    override val state: StateFlow<SessionState> = mutableState.asStateFlow()

    init {
        scope.launch {
            var hadSession = false
            tokenStore.tokens.collect { tokens ->
                if (tokens == null) mutableState.value = SessionState.SignedOut
                if (hadSession && tokens == null) {
                    listeners.toList().forEach { it.onSessionEnded() }
                }
                hadSession = tokens != null
            }
        }
    }

    override suspend fun establish(tokens: AuthTokenResponse) {
        tokenStore.save(TokenBundle(tokens.accessToken, tokens.refreshToken))
        mutableState.value = SessionState.SignedIn
    }

    override suspend fun currentTokens(): TokenBundle? = tokenStore.tokens.first()

    override suspend fun saveRefreshed(tokens: AuthTokenResponse) = establish(tokens)

    override fun markSignedOut() {
        mutableState.value = SessionState.SignedOut
    }

    override suspend fun clearInvalidSession() {
        tokenStore.clearTokens()
        mutableState.value = SessionState.SignedOut
    }

    fun addListener(listener: SessionEndedListener) {
        listeners += listener
    }

    fun removeListener(listener: SessionEndedListener) {
        listeners -= listener
    }

    override suspend fun endSession(): String? {
        val refreshToken = currentTokens()?.refreshToken
        if (refreshToken != null) tokenStore.queueRevocation(refreshToken)
        tokenStore.clearTokens()
        mutableState.value = SessionState.SignedOut
        return refreshToken
    }

    override val pendingRevocations = tokenStore.pendingRevocations

    override suspend fun markRevocationComplete(refreshToken: String) {
        tokenStore.removePendingRevocation(refreshToken)
    }
}
