package org.qrl.auth

import java.io.IOException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.retry
import kotlinx.coroutines.launch
import org.qrl.network.ApiErrorMapper
import org.qrl.network.NetworkStatus
import retrofit2.HttpException
import javax.inject.Inject
import javax.inject.Singleton

private const val REVOCATION_RETRY_DELAY_MS = 5_000L
private const val UNAUTHENTICATED_STATUS = 401
private const val FORBIDDEN_STATUS = 403

class AuthFailure(val code: String, cause: Throwable? = null) : Exception(code, cause)

@Singleton
class AuthRepository @Inject constructor(
    private val api: AuthApi,
    private val sessions: AuthSessionStore,
    private val connectivity: NetworkStatus,
) : AuthOperations {
    private val revocationScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    init {
        revocationScope.launch {
            combine(sessions.pendingRevocations, connectivity.isOnline) { pending, online ->
                if (online) pending else emptySet()
            }.onEach { pending ->
                pending.forEach { refreshToken ->
                    revokePendingSession(refreshToken)
                }
            }.retry { error ->
                if (error is CancellationException) throw error
                val retryable = error is IOException || error is HttpException
                if (retryable) {
                    delay(REVOCATION_RETRY_DELAY_MS)
                }
                retryable
            }.collect { }
        }
    }

    override suspend fun register(
        fullName: String,
        email: String,
        password: String,
        confirmPassword: String,
    ): String {
        requireOnline()
        return call {
            api.register(RegisterRequest(fullName, email, password, confirmPassword)).message
        }
    }

    override suspend fun login(email: String, password: String) {
        requireOnline()
        val tokens = call { api.login(LoginRequest(email, password)) }
        sessions.establish(tokens)
    }

    override suspend fun requestRecovery(email: String) {
        requireOnline()
        call { api.requestRecovery(EmailRequest(email)) }
    }

    override suspend fun requestVerification(email: String) {
        requireOnline()
        call { api.requestVerification(EmailRequest(email)) }
    }

    suspend fun restoreSession(): Boolean {
        val current = sessions.currentTokens()
        if (current == null) {
            sessions.markSignedOut()
            return false
        }
        return try {
            val rotated = api.refresh(TokenRequest(current.refreshToken))
            sessions.saveRefreshed(rotated)
            true
        } catch (error: HttpException) {
            if (error.code() == UNAUTHENTICATED_STATUS || error.code() == FORBIDDEN_STATUS) {
                sessions.clearInvalidSession()
            } else {
                sessions.markSignedOut()
            }
            false
        } catch (_: IOException) {
            sessions.markSignedOut()
            false
        }
    }

    suspend fun refresh(): Boolean {
        val current = sessions.currentTokens() ?: return false
        return runCatching {
            val tokens = api.refresh(TokenRequest(current.refreshToken))
            sessions.saveRefreshed(tokens)
            true
        }.getOrDefault(false)
    }

    override suspend fun signOut() {
        sessions.endSession()
    }

    private suspend fun revokePendingSession(refreshToken: String) {
        api.logout(TokenRequest(refreshToken))
        sessions.markRevocationComplete(refreshToken)
    }

    private suspend fun requireOnline() {
        if (!connectivity.isOnline.first()) throw AuthFailure("OFFLINE")
    }

    private suspend fun <T> call(operation: suspend () -> T): T = try {
        operation()
    } catch (error: HttpException) {
        throw AuthFailure(
            ApiErrorMapper.map(error.code(), error.response()?.errorBody()?.string()).code,
            error,
        )
    } catch (error: IOException) {
        throw AuthFailure("NETWORK_ERROR", error)
    }
}
