package org.qrl.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Authenticator
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.Response
import okhttp3.Route
import okhttp3.HttpUrl.Companion.toHttpUrl
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit
import org.json.JSONObject
import org.qrl.datastore.EncryptedTokenStore
import org.qrl.datastore.TokenBundle

private const val CALL_TIMEOUT_SECONDS = 30L

data class ApiError(
    val code: String,
    val message: String,
    val fields: Map<String, String> = emptyMap(),
    val requestId: String? = null,
)

object ApiErrorMapper {
    fun map(statusCode: Int, body: String?): ApiError {
        val fallback = ApiError("HTTP_ERROR", "The request could not be completed.")
        if (body.isNullOrBlank()) return fallback
        return runCatching {
            val json = Json.parseToJsonElement(body).jsonObject
            val fields = json["fields"]?.jsonObject?.mapValues { it.value.jsonPrimitive.content }.orEmpty()
            ApiError(
                code = json["code"]?.jsonPrimitive?.content ?: "HTTP_$statusCode",
                message = json["message"]?.jsonPrimitive?.content ?: fallback.message,
                fields = fields,
                requestId = json["requestId"]?.jsonPrimitive?.content,
            )
        }.getOrDefault(fallback)
    }
}

fun interface DispatcherProvider {
    fun io(): CoroutineDispatcher
}

object DefaultDispatcherProvider : DispatcherProvider {
    override fun io(): CoroutineDispatcher = Dispatchers.IO
}

fun createApiClient(
    configuration: ApiConfiguration,
    tokenStore: EncryptedTokenStore? = null,
): Retrofit {
    val json = Json { ignoreUnknownKeys = true }
    val mediaType = "application/json; charset=UTF-8".toMediaType()
    val client = OkHttpClient.Builder()
        .callTimeout(CALL_TIMEOUT_SECONDS, TimeUnit.SECONDS)
        .apply {
            if (tokenStore != null) {
                addInterceptor { chain ->
                    val token = runBlocking(Dispatchers.IO) { tokenStore.tokens.first()?.accessToken }
                    val request = if (token == null || chain.request().url.encodedPath.contains("/auth/")) {
                        chain.request()
                    } else {
                        chain.request().newBuilder().header("Authorization", "Bearer $token").build()
                    }
                    chain.proceed(request)
                }
                authenticator(TokenRefreshAuthenticator(configuration, tokenStore))
            }
        }
        .build()
    return Retrofit.Builder()
        .baseUrl(configuration.baseUrl)
        .client(client)
        .addConverterFactory(json.asConverterFactory(mediaType))
        .build()
}

private class TokenRefreshAuthenticator(
    private val configuration: ApiConfiguration,
    private val tokenStore: EncryptedTokenStore,
) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        if (responseCount(response) >= 2 || response.request.url.encodedPath.contains("/auth/")) return null
        val current = runBlocking(Dispatchers.IO) { tokenStore.tokens.first() } ?: return null
        val requestBody = JSONObject().put("token", current.refreshToken)
            .toString().toRequestBody("application/json; charset=utf-8".toMediaTypeOrNull())
        val refreshRequest = Request.Builder()
            .url(configuration.baseUrl.toHttpUrl().newBuilder().addPathSegments("auth/refresh").build())
            .post(requestBody)
            .build()
        val refreshResponse = OkHttpClient.Builder()
            .callTimeout(CALL_TIMEOUT_SECONDS, TimeUnit.SECONDS)
            .build()
            .newCall(refreshRequest)
            .execute()
        if (!refreshResponse.isSuccessful) {
            refreshResponse.close()
            return null
        }
        val body = refreshResponse.body?.string() ?: return null
        val data = JSONObject(body)
        val accessToken = data.optString("accessToken")
        val refreshToken = data.optString("refreshToken")
        if (accessToken.isBlank() || refreshToken.isBlank()) return null
        runBlocking(Dispatchers.IO) {
            tokenStore.save(TokenBundle(accessToken, refreshToken))
        }
        return response.request.newBuilder().header("Authorization", "Bearer $accessToken").build()
    }

    private fun responseCount(response: Response): Int {
        var result = 1
        var prior = response.priorResponse
        while (prior != null) {
            result += 1
            prior = prior.priorResponse
        }
        return result
    }
}

class ConnectivityMonitor(context: Context) {
    private val manager = context.getSystemService(ConnectivityManager::class.java)
    val isOnline: Flow<Boolean> = callbackFlow {
        fun current() = manager.activeNetwork?.let(manager::getNetworkCapabilities)
            ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
        trySend(current())
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { trySend(current()) }
            override fun onLost(network: Network) { trySend(current()) }
            override fun onCapabilitiesChanged(
                network: Network,
                capabilities: NetworkCapabilities,
            ) {
                trySend(current())
            }
        }
        manager.registerDefaultNetworkCallback(callback)
        awaitClose { manager.unregisterNetworkCallback(callback) }
    }
}
