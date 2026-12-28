package org.qrl.app

import android.content.Intent
import android.net.Uri
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import dagger.hilt.android.EntryPointAccessors
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.UUID
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.qrl.auth.R
import org.qrl.auth.SessionState
import retrofit2.HttpException

@RunWith(AndroidJUnit4::class)
class AuthBackendE2ETest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val apiBaseUrl = BuildConfig.API_BASE_URL.trimEnd('/')
    private val servicesBaseUrl = apiBaseUrl.replace(Regex(":3000/api/v1$"), ":8025")
    private val authEntryPoint: AuthRuntimeEntryPoint by lazy {
        EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        )
    }

    @Test
    fun registrationVerificationLoginRecoveryRefreshAndLogoutUseRealBackend() {
        val health = request("GET", "/health/live")
        assertTrue("The emulator test process cannot reach the backend: ${health.status}", health.status == 200)
        assertTrue(
            "The app connectivity monitor reports offline",
            runBlocking { authEntryPoint.connectivityMonitor().isOnline.first() },
        )
        runBlocking {
            authEntryPoint.authRepository().requestVerification("no-account-${UUID.randomUUID()}@qrl.test")
        }
        val email = "android-${UUID.randomUUID()}@qrl.test"
        val originalPassword = "Quran123!"
        val recoveryPassword = "Changed123!"
        openMode("register")
        enter("auth-full-name", "Android E2E Learner")
        enter("auth-email", email)
        enter("auth-password", originalPassword)
        enter("auth-password-confirmation", originalPassword)
        val formState = ViewModelProvider(composeRule.activity)[org.qrl.auth.AuthViewModel::class.java].state.value
        assertTrue("ViewModel did not receive the intended password", formState.password == originalPassword)
        assertTrue("ViewModel did not receive the matching confirmation", formState.confirmPassword == originalPassword)
        assertTrue("Android registration validator rejected the valid password", org.qrl.auth.RegistrationPasswordPolicy.isValid(formState.password))
        assertTrue(
            "Android registration validator rejected the matching confirmation",
            org.qrl.auth.RegistrationPasswordPolicy.confirmationMatches(formState.password, formState.confirmPassword),
        )
        submit()
        assertMessage(R.string.auth_register_sent)

        openMode("login")
        enter("auth-password", originalPassword)
        submit()
        assertMessage(R.string.auth_invalid_credentials)

        val verificationLink = awaitEmailLink(email, isRecovery = false)
        openRealEmailLink(verificationLink)
        val reusedVerificationLink = request("GET", verificationLink)
        assertTrue(
            "Opening the email link in Chrome did not verify the account exactly once",
            reusedVerificationLink.status == 401,
        )
        UiDevice.getInstance(instrumentation).pressBack()

        replace("auth-password", "Wrong-Pass9!")
        submit()
        assertMessage(R.string.auth_invalid_credentials)
        replace("auth-password", originalPassword)
        submit()
        composeRule.waitUntil(15_000) {
            composeRule.onAllNodes(
                hasTestTag("authenticated-home"),
            ).fetchSemanticsNodes().isNotEmpty()
        }

        val firstTokens = runBlocking { authEntryPoint.sessionManager().currentTokens() }
        assertNotNull("Login did not persist tokens", firstTokens)
        Thread.sleep(5_500)
        assertTrue(
            "Protected request did not succeed after automatic 401 refresh",
            runBlocking { authEntryPoint.authApi().currentSession().authenticated },
        )
        val automaticallyRotatedTokens = runBlocking { authEntryPoint.sessionManager().currentTokens() }
        assertNotNull("Authenticator did not persist refreshed tokens", automaticallyRotatedTokens)
        assertNotEquals(firstTokens?.refreshToken, automaticallyRotatedTokens?.refreshToken)

        Thread.sleep(5_500)
        val concurrentSessionChecks = runBlocking {
            coroutineScope {
                (1..3).map {
                    async(Dispatchers.IO) { authEntryPoint.authApi().currentSession().authenticated }
                }.awaitAll()
            }
        }
        assertTrue("Concurrent expired-token requests did not all succeed", concurrentSessionChecks.all { it })
        val concurrentTokens = runBlocking { authEntryPoint.sessionManager().currentTokens() }
        assertNotNull("Concurrent refresh requests left no session tokens", concurrentTokens)

        assertTrue("App repository refresh failed", runBlocking { authEntryPoint.authRepository().refresh() })
        val rotatedTokens = runBlocking { authEntryPoint.sessionManager().currentTokens() }
        assertNotNull(rotatedTokens)
        assertNotEquals(concurrentTokens?.refreshToken, rotatedTokens?.refreshToken)
        val oldRefresh = postToken("auth/refresh", firstTokens!!.refreshToken)
        assertTrue("Prior refresh token was accepted after rotation", oldRefresh.status == 401)

        composeRule.onNodeWithTag("auth-sign-out").performClick()
        composeRule.waitUntil(10_000) {
            runBlocking { authEntryPoint.sessionManager().currentTokens() == null }
        }
        assertRefreshRevoked(rotatedTokens!!.refreshToken)

        enter("auth-email", email)
        enter("auth-password", originalPassword)
        submit()
        composeRule.waitUntil(15_000) {
            composeRule.onAllNodes(hasTestTag("authenticated-home")).fetchSemanticsNodes().isNotEmpty()
        }
        val refreshToRevoke = runBlocking { authEntryPoint.sessionManager().currentTokens() }!!.refreshToken
        assertTrue("Backend did not revoke the refresh token", postToken("auth/logout", refreshToRevoke).status == 204)
        Thread.sleep(5_500)
        val unauthorizedResult = runCatching {
            runBlocking { authEntryPoint.authApi().currentSession() }
        }
        assertTrue(
            "Revoked refresh did not return the original protected request as HTTP 401",
            (unauthorizedResult.exceptionOrNull() as? HttpException)?.code() == 401,
        )
        composeRule.waitUntil(10_000) {
            runBlocking { authEntryPoint.sessionManager().currentTokens() == null }
        }
        composeRule.waitUntil(10_000) {
            composeRule.onAllNodes(hasTestTag("auth-submit")).fetchSemanticsNodes().isNotEmpty()
        }

        openMode("recovery")
        replace("auth-email", email)
        submit()
        assertMessage(R.string.auth_recovery_sent)
        val recoveryLink = awaitEmailLink(email, isRecovery = true)
        openRealEmailLink(recoveryLink)
        fillBrowserPassword("Changed123!", "Wrong-Confirm9!")
        composeRule.waitUntil(10_000) {
            UiDevice.getInstance(instrumentation)
                .hasObject(By.textContains("غير متطابقتين"))
        }
        UiDevice.getInstance(instrumentation).pressBack()
        composeRule.waitUntil(15_000) {
            UiDevice.getInstance(instrumentation)
                .hasObject(By.text("إعادة تعيين كلمة المرور"))
        }
        fillBrowserPassword(recoveryPassword, recoveryPassword)
        composeRule.waitUntil(15_000) {
            UiDevice.getInstance(instrumentation).hasObject(By.textContains("تم تحديث كلمة المرور"))
        }
        val recoveredLogin = postCredentials(email, recoveryPassword)
        assertTrue("Login with the recovered password was rejected", recoveredLogin.status == 201)
        val recoveredRefreshToken = JSONObject(recoveredLogin.body).getString("refreshToken")
        assertTrue("Recovered-password test session was not revoked", postToken("auth/logout", recoveredRefreshToken).status == 204)
    }

    private fun openMode(mode: String) {
        composeRule.onNodeWithTag("auth-mode-$mode").performClick()
    }

    private fun enter(tag: String, value: String) {
        composeRule.onNodeWithTag(tag).performTextInput(value)
    }

    private fun replace(tag: String, value: String) {
        composeRule.onNodeWithTag(tag).performTextClearance()
        composeRule.onNodeWithTag(tag).performTextInput(value)
    }

    private fun submit() {
        composeRule.onNodeWithTag("auth-submit").performClick()
    }

    private fun assertMessage(message: Int) {
        composeRule.waitUntil(15_000) {
            composeRule.onAllNodes(
                androidx.compose.ui.test.hasTestTag("auth-message"),
            ).fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.onNodeWithTag("auth-message").assertTextEquals(context.getString(message))
    }

    private fun awaitEmailLink(email: String, isRecovery: Boolean): String {
        val query = encode("to:$email")
        val deadline = System.currentTimeMillis() + 30_000
        while (System.currentTimeMillis() < deadline) {
            val messages = request("GET", "$servicesBaseUrl/api/v1/search?query=$query&limit=20")
            if (messages.status == 200) {
                val rows = JSONObject(messages.body).optJSONArray("messages")
                for (index in 0 until (rows?.length() ?: 0)) {
                    val summary = rows!!.getJSONObject(index)
                    val recipients = summary.optJSONArray("To") ?: continue
                    val addressed = (0 until recipients.length()).any { recipientIndex ->
                        recipients.getJSONObject(recipientIndex)
                            .optString("Address")
                            .equals(email, ignoreCase = true)
                    }
                    if (addressed) {
                        val message = request(
                            "GET",
                            "$servicesBaseUrl/api/v1/message/${summary.getString("ID")}",
                        )
                        if (message.status != 200) continue
                        val content = JSONObject(message.body).optString("Text")
                        val expectedRoute = if (isRecovery) {
                            "/auth/recovery?token="
                        } else {
                            "/auth/verify-email?token="
                        }
                        if (expectedRoute in content) {
                            Regex("https?://[^\\s<>]+").find(content)?.value
                                ?.trimEnd('.', ')', ']')
                                ?.let { return it }
                        }
                    }
                }
            }
            Thread.sleep(300)
        }
        throw AssertionError("No verification or recovery email arrived for the test address")
    }

    private fun openRealEmailLink(link: String) {
        val device = UiDevice.getInstance(instrumentation)
        val uri = Uri.parse(link)
        val expectedPath = when {
            uri.path?.endsWith("/auth/recovery") == true -> "/api/v1/auth/recovery"
            uri.path?.endsWith("/auth/verify-email") == true -> "/api/v1/auth/verify-email"
            else -> error("Email link has an unexpected authentication route")
        }
        check(uri.path == expectedPath && !uri.getQueryParameter("token").isNullOrBlank()) {
            "Email link does not contain the expected auth route and token (token redacted)"
        }
        val intent = Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        assertTrue("The email link did not open in Chrome", device.wait(Until.hasObject(By.pkg("com.android.chrome")), 60_000))
        listOf("signin_fre_dismiss_button", "sync_consent_dismiss_button", "negative_button").forEach { resourceName ->
            device.wait(Until.findObject(By.res("com.android.chrome", resourceName)), 2_000)
                ?.click()
            device.waitForIdle(3_000)
        }
        context.startActivity(intent)
        device.wait(Until.findObject(By.res("com.android.chrome", "negative_button")), 5_000)
            ?.click()
        device.waitForIdle(3_000)
        context.startActivity(intent)
        assertTrue(
            "Chrome did not navigate to the emailed backend URL",
            device.wait(Until.hasObject(By.res("com.android.chrome", "url_bar")), 60_000),
        )
        device.waitForIdle(10_000)
    }

    private fun fillBrowserPassword(password: String, confirmation: String) {
        val device = UiDevice.getInstance(instrumentation)
        val recoveryHeading = By.text("إعادة تعيين كلمة المرور")
        check(device.wait(Until.hasObject(recoveryHeading), 15_000)) {
            "Recovery URL did not render the reset form heading; expected /api/v1/auth/recovery (token redacted)"
        }
        val passwordField = device.wait(Until.findObject(By.res("password")), 10_000)
        val confirmationField = device.wait(Until.findObject(By.res("confirm-password")), 10_000)
        checkNotNull(passwordField) { "Loaded recovery form did not expose its accessible password input" }
        checkNotNull(confirmationField) { "Loaded recovery form did not expose its accessible confirmation input" }
        passwordField.click()
        passwordField.text = password
        confirmationField.click()
        confirmationField.text = confirmation
        device.findObject(By.text("حفظ كلمة المرور")).click()
    }

    private fun postToken(path: String, token: String): HttpResult = request(
        "POST",
        "/$path",
        JSONObject().put("token", token).toString(),
    )

    private fun postCredentials(email: String, password: String): HttpResult = request(
        "POST",
        "/auth/login",
        JSONObject().put("email", email).put("password", password).toString(),
    )

    private fun assertRefreshRevoked(refreshToken: String) {
        val deadline = System.currentTimeMillis() + 10_000
        var result = postToken("auth/refresh", refreshToken)
        while (result.status != 401 && System.currentTimeMillis() < deadline) {
            Thread.sleep(200)
            result = postToken("auth/refresh", refreshToken)
        }
        assertTrue("Refresh token was not revoked: ${result.status}", result.status == 401)
    }

    private fun request(method: String, path: String, body: String? = null): HttpResult {
        val requestedUrl = if (path.startsWith("http")) path else "$apiBaseUrl$path"
        val deviceReachableUrl = requestedUrl.replaceFirst("http://localhost:", "http://127.0.0.1:")
        val connection = URL(deviceReachableUrl)
            .openConnection() as HttpURLConnection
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
