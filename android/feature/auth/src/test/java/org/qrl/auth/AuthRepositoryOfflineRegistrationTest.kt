package org.qrl.auth

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.qrl.datastore.TokenBundle
import org.qrl.network.NetworkStatus

class AuthRepositoryOfflineRegistrationTest {
    @Test
    fun offlineRegistrationDoesNotCallApiOrCreateSession() = runTest {
        val api = RecordingAuthApi()
        val sessions = RecordingSessionStore()
        val repository = AuthRepository(api, sessions, MutableNetworkStatus(false))

        val failure = runCatching {
            repository.register("Learner", "learner@example.test", "Quran123!", "Quran123!")
        }.exceptionOrNull() as? AuthFailure

        assertEquals("OFFLINE", failure?.code)
        assertEquals(0, api.registrationCalls)
        assertEquals(0, sessions.establishCalls)
        assertNull(sessions.currentTokens())
    }

    @Test
    fun registrationCanBeRetriedOnceWhenConnectivityReturns() = runTest {
        val api = RecordingAuthApi()
        val sessions = RecordingSessionStore()
        val connectivity = MutableNetworkStatus(false)
        val repository = AuthRepository(api, sessions, connectivity)

        val offlineFailure = runCatching {
            repository.register("Learner", "learner@example.test", "Quran123!", "Quran123!")
        }.exceptionOrNull() as? AuthFailure
        assertEquals("OFFLINE", offlineFailure?.code)
        assertEquals(0, api.registrationCalls)

        connectivity.setOnline(true)
        val response = repository.register("Learner", "learner@example.test", "Quran123!", "Quran123!")

        assertEquals("If this address can be registered, verification instructions will be sent by email.", response)
        assertEquals(1, api.registrationCalls)
        assertEquals(0, sessions.establishCalls)
        assertNull(sessions.currentTokens())
    }

    private class MutableNetworkStatus(initialOnline: Boolean) : NetworkStatus {
        private val online = MutableStateFlow(initialOnline)
        override val isOnline = online.asStateFlow()

        fun setOnline(value: Boolean) {
            online.value = value
        }
    }

    private class RecordingSessionStore : AuthSessionStore {
        private val mutableState = MutableStateFlow<SessionState>(SessionState.SignedOut)
        override val state: StateFlow<SessionState> = mutableState.asStateFlow()
        override val pendingRevocations = emptyFlow<Set<String>>()
        private var tokens: TokenBundle? = null
        var establishCalls = 0
            private set

        override suspend fun establish(tokens: AuthTokenResponse) {
            establishCalls++
            this.tokens = TokenBundle(tokens.accessToken, tokens.refreshToken)
            mutableState.value = SessionState.SignedIn
        }

        override suspend fun currentTokens(): TokenBundle? = tokens
        override suspend fun saveRefreshed(tokens: AuthTokenResponse) = establish(tokens)
        override fun markSignedOut() { mutableState.value = SessionState.SignedOut }
        override suspend fun clearInvalidSession() { tokens = null; markSignedOut() }
        override suspend fun endSession(): String? { tokens = null; markSignedOut(); return null }
        override suspend fun markRevocationComplete(refreshToken: String) = Unit
    }

    private class RecordingAuthApi : AuthApi {
        var registrationCalls = 0
            private set

        override suspend fun register(request: RegisterRequest): AuthMessageResponse {
            registrationCalls++
            return AuthMessageResponse(
                "If this address can be registered, verification instructions will be sent by email.",
            )
        }

        override suspend fun login(request: LoginRequest): AuthTokenResponse = error("Not used")
        override suspend fun refresh(request: TokenRequest): AuthTokenResponse = error("Not used")
        override suspend fun logout(request: TokenRequest) = Unit
        override suspend fun requestVerification(request: EmailRequest): AuthMessageResponse = error("Not used")
        override suspend fun requestRecovery(request: EmailRequest): AuthMessageResponse = error("Not used")
        override suspend fun confirmRecovery(request: RecoveryConfirmRequest): AuthMessageResponse = error("Not used")
        override suspend fun currentSession(): SessionCheckResponse = error("Not used")
    }
}
