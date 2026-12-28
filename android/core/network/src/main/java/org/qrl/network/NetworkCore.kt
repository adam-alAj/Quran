package org.qrl.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit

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

fun createApiClient(configuration: ApiConfiguration): Retrofit {
    val json = Json { ignoreUnknownKeys = true }
    val mediaType = "application/json; charset=UTF-8".toMediaType()
    return Retrofit.Builder()
        .baseUrl(configuration.baseUrl)
        .client(
            OkHttpClient.Builder()
                .callTimeout(CALL_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .build(),
        )
        .addConverterFactory(json.asConverterFactory(mediaType))
        .build()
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
