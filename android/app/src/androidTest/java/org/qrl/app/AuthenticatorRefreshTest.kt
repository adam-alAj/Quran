package org.qrl.app

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AuthenticatorRefreshTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun protected401AutomaticallyRefreshesAndRetriesWithNewTokens() = runBlocking {
        SessionRestartTestSupport.seedSession(revokeRefreshToken = false)
        val context = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val entryPoint = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        )
        val originalTokens = entryPoint.sessionManager().currentTokens()
        assertNotNull("Seeded backend session was not persisted", originalTokens)

        Thread.sleep(5_500)
        assertTrue(
            "Protected request did not succeed after automatic HTTP 401 refresh",
            entryPoint.authApi().currentSession().authenticated,
        )

        val refreshedTokens = entryPoint.sessionManager().currentTokens()
        assertNotNull("Authenticator did not persist refreshed tokens", refreshedTokens)
        assertNotEquals(originalTokens?.refreshToken, refreshedTokens?.refreshToken)
    }
}
