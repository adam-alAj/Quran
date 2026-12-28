package org.qrl.auth

import java.io.IOException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.first
import org.qrl.network.ApiErrorMapper
import org.qrl.network.ConnectivityMonitor
import retrofit2.HttpException
import javax.inject.Inject
import javax.inject.Singleton

class AuthFailure(val code: String) : Exception(code)

@Singleton
class AuthRepository @Inject constructor(
    private val api: AuthApi,
    private val sessions: SessionManager,
    private val connectivity: ConnectivityMonitor,
) {
    private val revocationScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    init {
        revocationScope.launch {
            sessions.pendingRevocations.collect { pending ->
                pending.forEach { refreshToken ->
                    runCatching { api.logout(TokenRequest(refreshToken)) }
                        .onSuccess { sessions.markRevocationComplete(refreshToken) }
                }
            }
        }
    }

    suspend fun register(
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

    suspend fun login(email: String, password: String) {
        requireOnline()
        val tokens = call { api.login(LoginRequest(email, password)) }
        sessions.establish(tokens)
    }

    suspend fun requestRecovery(email: String) {
        requireOnline()
        call { api.requestRecovery(EmailRequest(email)) }
    }

    suspend fun requestVerification(email: String) {
        requireOnline()
        call { api.requestVerification(EmailRequest(email)) }
    }

    suspend fun refresh(): Boolean {
        val current = sessions.currentTokens() ?: return false
        return runCatching {
            val tokens = api.refresh(TokenRequest(current.refreshToken))
            sessions.saveRefreshed(tokens)
            true
        }.getOrDefault(false)
    }

    suspend fun signOut() {
        sessions.endSession()
    }

    private suspend fun requireOnline() {
        if (!connectivity.isOnline.first()) throw AuthFailure("OFFLINE")
    }

    private suspend fun <T> call(operation: suspend () -> T): T = try {
        operation()
    } catch (error: HttpException) {
        throw AuthFailure(ApiErrorMapper.map(error.code(), error.response()?.errorBody()?.string()).code)
    } catch (error: IOException) {
        throw AuthFailure("NETWORK_ERROR")
    }
}
