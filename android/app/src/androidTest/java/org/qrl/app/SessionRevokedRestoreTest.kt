package org.qrl.app

import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SessionRevokedRestoreTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun revokedPersistedSessionIsClearedAndDoesNotRestoreAuthenticatedUi() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val sessions = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        ).sessionManager()
        composeRule.waitUntil(30_000) {
            composeRule.onAllNodes(hasTestTag("auth-submit")).fetchSemanticsNodes().isNotEmpty()
        }
        assertNull("Revoked refresh token remained persisted", runBlocking { sessions.currentTokens() })
        assertTrue(
            "Revoked session exposed the authenticated screen",
            composeRule.onAllNodes(hasTestTag("authenticated-home")).fetchSemanticsNodes().isEmpty(),
        )
    }
}
