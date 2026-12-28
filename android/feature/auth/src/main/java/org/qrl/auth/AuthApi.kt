package org.qrl.auth

import kotlinx.serialization.Serializable
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

@Serializable
data class RegisterRequest(
    val fullName: String,
    val email: String,
    val password: String,
    val confirmPassword: String,
)

@Serializable
data class EmailRequest(val email: String)

@Serializable
data class LoginRequest(val email: String, val password: String)

@Serializable
data class TokenRequest(val token: String)

@Serializable
data class RecoveryConfirmRequest(val token: String, val password: String)

@Serializable
data class AuthTokenResponse(
    val accessToken: String,
    val refreshToken: String,
    val accessExpiresAt: String,
    val refreshExpiresAt: String,
)

@Serializable
data class AuthMessageResponse(val message: String)

@Serializable
data class SessionCheckResponse(val authenticated: Boolean)

interface AuthApi {
    @POST("auth/register")
    suspend fun register(@Body request: RegisterRequest): AuthMessageResponse

    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): AuthTokenResponse

    @POST("auth/refresh")
    suspend fun refresh(@Body request: TokenRequest): AuthTokenResponse

    @POST("auth/logout")
    suspend fun logout(@Body request: TokenRequest)

    @POST("auth/verification/request")
    suspend fun requestVerification(@Body request: EmailRequest): AuthMessageResponse

    @POST("auth/recovery/request")
    suspend fun requestRecovery(@Body request: EmailRequest): AuthMessageResponse

    @POST("auth/recovery/confirm")
    suspend fun confirmRecovery(@Body request: RecoveryConfirmRequest): AuthMessageResponse

    @GET("session/current")
    suspend fun currentSession(): SessionCheckResponse
}
