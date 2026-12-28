package org.qrl.app

import android.content.Context
import android.os.ParcelFileDescriptor
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import dagger.hilt.android.EntryPointAccessors
import java.io.FileInputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.UUID
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.qrl.auth.AuthMessage
import org.qrl.auth.AuthViewModel
import org.qrl.auth.R
import org.qrl.auth.SessionState

@RunWith(AndroidJUnit4::class)
class OfflineRegistrationE2ETest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context: Context = instrumentation.targetContext
    private val apiBaseUrl = BuildConfig.API_BASE_URL.trimEnd('/')
    private val mailpitBaseUrl = apiBaseUrl.replace(Regex(":3000/api/v1$"), ":8025")

    @Test
    fun US_001_AC4_realOfflineRegistrationDoesNotCreateAccountAndManualRetrySucceeds() {
        val entryPoint = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        )
        val connectivity = entryPoint.connectivityMonitor()
        val sessionManager = entryPoint.sessionManager()
        val email = "offline-${UUID.randomUUID()}@qrl.test"
        val password = "Quran123!"
        val initialWifiState = shell("settings get global wifi_on").trim()
        val initialAirplaneMode = shell("settings get global airplane_mode_on").trim()

        try {
            shell("cmd connectivity airplane-mode disable")
            shell("svc wifi enable")
            runBlocking { withTimeout(30_000) { connectivity.isOnline.first { it } } }
            runBlocking { entryPoint.authRepository().signOut() }
            composeRule.waitUntil(15_000) {
                composeRule.onAllNodes(hasTestTag("auth-submit")).fetchSemanticsNodes().isNotEmpty()
            }
            assertNull("Offline E2E precondition could not clear previous test session", runBlocking { sessionManager.currentTokens() })

            composeRule.onNodeWithTag("auth-mode-register").performClick()
            composeRule.onNodeWithTag("auth-full-name").performTextInput("Offline Learner")
            composeRule.onNodeWithTag("auth-email").performTextInput(email)
            composeRule.onNodeWithTag("auth-password").performTextInput(password)
            composeRule.onNodeWithTag("auth-password-confirmation").performTextInput(password)

            setDeviceOffline()
            runBlocking {
                withTimeout(20_000) { connectivity.isOnline.first { online -> !online } }
            }
            assertEquals(0, mailpitMessageCount(email))

            composeRule.onNodeWithTag("auth-submit").performClick()
            composeRule.waitUntil(15_000) {
                val state = androidx.lifecycle.ViewModelProvider(composeRule.activity)
                    .get(AuthViewModel::class.java).state.value
                !state.isWorking && state.message == AuthMessage.OFFLINE
            }
            composeRule.onNodeWithTag("auth-message")
                .assertTextEquals(context.getString(R.string.auth_offline))
            composeRule.onNodeWithTag("auth-full-name").assertIsEnabled()
            composeRule.onNodeWithTag("auth-email").assertIsEnabled()
            composeRule.onNodeWithTag("auth-password").assertIsEnabled()
            composeRule.onNodeWithTag("auth-password-confirmation").assertIsEnabled()
            composeRule.onNodeWithTag("auth-submit").assertIsEnabled()
            assertNull("Offline registration created local session tokens", runBlocking { sessionManager.currentTokens() })
            assertEquals(SessionState.SignedOut, sessionManager.state.value)
            assertEquals("Offline registration unexpectedly reached the email adapter", 0, mailpitMessageCount(email))

            restoreDeviceNetwork(initialWifiState, initialAirplaneMode)
            runBlocking { withTimeout(30_000) { connectivity.isOnline.first { it } } }
            composeRule.onNodeWithTag("auth-submit").performClick()
            composeRule.waitUntil(15_000) {
                val state = androidx.lifecycle.ViewModelProvider(composeRule.activity)
                    .get(AuthViewModel::class.java).state.value
                !state.isWorking && state.message == AuthMessage.REGISTER_SENT
            }
            composeRule.onNodeWithTag("auth-message")
                .assertTextEquals(context.getString(R.string.auth_register_sent))

            val verificationLink = awaitVerificationLink(email)
            assertEquals("Retry created more than one eligible registration message", 1, mailpitMessageCount(email))
            val verificationResult = request("GET", verificationLink)
            assertEquals("Retry did not create a verifiable account", 200, verificationResult.status)
            val login = request(
                "POST",
                "/auth/login",
                JSONObject().put("email", email).put("password", password).toString(),
            )
            assertEquals("Login with the manually retried account failed", 201, login.status)
            val refreshToken = JSONObject(login.body).getString("refreshToken")
            assertEquals("Test-created session cleanup failed", 204, request(
                "POST",
                "/auth/logout",
                JSONObject().put("token", refreshToken).toString(),
            ).status)
            assertNull("Registration unexpectedly created an authenticated app session", runBlocking { sessionManager.currentTokens() })
        } finally {
            restoreDeviceNetwork(initialWifiState, initialAirplaneMode)
        }
    }

    @Test
    fun US_001_AC3_invalidRegistrationPasswordShowsArabicValidationAndDoesNotSendRequest() {
        val entryPoint = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        )
        val email = "invalid-${UUID.randomUUID()}@qrl.test"
        runBlocking { entryPoint.authRepository().signOut() }
        composeRule.waitUntil(15_000) {
            composeRule.onAllNodes(hasTestTag("auth-submit")).fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.onNodeWithTag("auth-mode-register").performClick()
        composeRule.onNodeWithTag("auth-full-name").performTextInput("Validation Learner")
        composeRule.onNodeWithTag("auth-email").performTextInput(email)
        composeRule.onNodeWithTag("auth-password").performTextInput("weak")
        composeRule.onNodeWithTag("auth-password-confirmation").performTextInput("weak")
        composeRule.onNodeWithTag("auth-submit").performClick()

        composeRule.onNodeWithTag("auth-message")
            .assertTextEquals(context.getString(R.string.auth_password_policy))
        assertEquals(0, mailpitMessageCount(email))
        assertNull("Invalid registration unexpectedly created local session tokens", runBlocking {
            entryPoint.sessionManager().currentTokens()
        })
    }

    private fun setDeviceOffline() {
        shell("cmd connectivity airplane-mode enable")
        shell("svc wifi disable")
    }

    private fun restoreDeviceNetwork(wifiState: String, airplaneMode: String) {
        shell("cmd connectivity airplane-mode disable")
        shell(if (wifiState == "1") "svc wifi enable" else "svc wifi disable")
        if (airplaneMode == "1") shell("cmd connectivity airplane-mode enable")
    }

    private fun shell(command: String): String {
        val descriptor = instrumentation.uiAutomation.executeShellCommand(command)
        return ParcelFileDescriptor.AutoCloseInputStream(descriptor).bufferedReader().use { it.readText() }
    }

    private fun mailpitMessageCount(email: String): Int {
        val query = encode("to:$email")
        val response = request("GET", "$mailpitBaseUrl/api/v1/search?query=$query&limit=20")
        assertEquals("Mailpit search failed", 200, response.status)
        val messages = JSONObject(response.body).optJSONArray("messages") ?: return 0
        return (0 until messages.length()).count { index ->
            val recipients = messages.getJSONObject(index).optJSONArray("To") ?: return@count false
            (0 until recipients.length()).any { recipientIndex ->
                recipients.getJSONObject(recipientIndex).optString("Address").equals(email, ignoreCase = true)
            }
        }
    }

    private fun awaitVerificationLink(email: String): String {
        val deadline = System.currentTimeMillis() + 30_000
        while (System.currentTimeMillis() < deadline) {
            val query = encode("to:$email")
            val response = request("GET", "$mailpitBaseUrl/api/v1/search?query=$query&limit=20")
            if (response.status == 200) {
                val messages = JSONObject(response.body).optJSONArray("messages")
                for (index in 0 until (messages?.length() ?: 0)) {
                    val recipients = messages!!.getJSONObject(index).optJSONArray("To") ?: continue
                    val addressed = (0 until recipients.length()).any { recipientIndex ->
                        recipients.getJSONObject(recipientIndex).optString("Address")
                            .equals(email, ignoreCase = true)
                    }
                    if (!addressed) continue
                    val id = messages.getJSONObject(index).getString("ID")
                    val message = request("GET", "$mailpitBaseUrl/api/v1/message/$id")
                    if (message.status != 200) continue
                    val text = JSONObject(message.body).optString("Text")
                    Regex("https?://[^\\s<>]+/api/v1/auth/verify-email\\?token=[A-Za-z0-9_-]+")
                        .find(text)?.value?.let { return it }
                }
            }
            Thread.sleep(200)
        }
        throw AssertionError("Manual retry did not deliver an email verification link")
    }

    private fun request(method: String, path: String, body: String? = null): HttpResult {
        val url = if (path.startsWith("http")) path else "$apiBaseUrl$path"
        val normalizedUrl = url.replaceFirst("http://localhost:", "http://127.0.0.1:")
        val connection = URL(normalizedUrl).openConnection() as HttpURLConnection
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
