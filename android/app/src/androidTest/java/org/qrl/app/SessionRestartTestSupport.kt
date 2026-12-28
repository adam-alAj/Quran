package org.qrl.app

import android.content.Context
import dagger.hilt.android.EntryPointAccessors
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.UUID
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.qrl.auth.AuthTokenResponse

internal object SessionRestartTestSupport {
    private val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val apiBaseUrl = BuildConfig.API_BASE_URL.trimEnd('/')
    private val mailpitBaseUrl = apiBaseUrl.replace(Regex(":3000/api/v1$"), ":8025")

    suspend fun seedSession(revokeRefreshToken: Boolean) {
        val email = "restart-${UUID.randomUUID()}@qrl.test"
        val password = "Secure-Restart9!"
        val register = request(
            "POST",
            "/auth/register",
            JSONObject()
                .put("fullName", "Session Restart Learner")
                .put("email", email)
                .put("password", password)
                .put("confirmPassword", password)
                .toString(),
        )
        assertTrue("Backend registration failed", register.status == 202)
        val token = awaitVerificationToken(email)
        assertTrue(
            "Backend email verification failed",
            request("GET", "/auth/verify-email?token=${encode(token)}").status == 200,
        )
        val login = request(
            "POST",
            "/auth/login",
            JSONObject().put("email", email).put("password", password).toString(),
        )
        assertTrue("Backend login failed", login.status == 201)
        val json = JSONObject(login.body)
        val accessToken = json.getString("accessToken")
        val refreshToken = json.getString("refreshToken")
        val entryPoint = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        )
        entryPoint.sessionManager().establish(
            AuthTokenResponse(
                accessToken = accessToken,
                refreshToken = refreshToken,
                accessExpiresAt = json.getString("accessExpiresAt"),
                refreshExpiresAt = json.getString("refreshExpiresAt"),
            ),
        )
        if (revokeRefreshToken) {
            val revoke = request("POST", "/auth/logout", JSONObject().put("token", refreshToken).toString())
            assertTrue("Backend session revocation failed", revoke.status == 204)
        }
    }

    private fun awaitVerificationToken(email: String): String {
        val query = encode("to:$email")
        val deadline = System.currentTimeMillis() + 30_000
        while (System.currentTimeMillis() < deadline) {
            val search = request("GET", "$mailpitBaseUrl/api/v1/search?query=$query&limit=20")
            if (search.status == 200) {
                val rows = JSONObject(search.body).optJSONArray("messages")
                for (index in 0 until (rows?.length() ?: 0)) {
                    val summary = rows!!.getJSONObject(index)
                    val recipients = summary.optJSONArray("To") ?: continue
                    val addressed = (0 until recipients.length()).any { recipientIndex ->
                        recipients.getJSONObject(recipientIndex)
                            .optString("Address")
                            .equals(email, ignoreCase = true)
                    }
                    if (!addressed) continue
                    val message = request(
                        "GET",
                        "$mailpitBaseUrl/api/v1/message/${summary.getString("ID")}",
                    )
                    val body = JSONObject(message.body).optString("Text")
                    Regex("[?&]token=([A-Za-z0-9_-]+)").find(body)?.let { return it.groupValues[1] }
                }
            }
            Thread.sleep(200)
        }
        throw AssertionError("Backend verification email did not arrive")
    }

    private fun request(method: String, path: String, body: String? = null): HttpResult {
        val url = if (path.startsWith("http")) path else "$apiBaseUrl$path"
        val connection = URL(url).openConnection() as HttpURLConnection
        return try {
            connection.requestMethod = method
            connection.connectTimeout = 5_000
            connection.readTimeout = 5_000
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.outputStream.use { it.write(body.toByteArray(StandardCharsets.UTF_8)) }
            }
            val status = connection.responseCode
            val stream = if (status < 400) connection.inputStream else connection.errorStream
            HttpResult(status, stream?.bufferedReader()?.use { it.readText() }.orEmpty())
        } finally {
            connection.disconnect()
        }
    }

    private fun encode(value: String): String = URLEncoder.encode(value, StandardCharsets.UTF_8)

    private data class HttpResult(val status: Int, val body: String)
}
