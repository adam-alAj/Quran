package org.qrl.app

import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.qrl.auth.SessionState

@RunWith(AndroidJUnit4::class)
class SessionPersistenceRestoreTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun validPersistedSessionIsRestoredAfterHostForceStopAndRelaunch() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val sessions = EntryPointAccessors.fromApplication(
            context.applicationContext,
            AuthRuntimeEntryPoint::class.java,
        ).sessionManager()
        composeRule.waitUntil(30_000) {
            composeRule.onAllNodes(hasTestTag("authenticated-home")).fetchSemanticsNodes().isNotEmpty()
        }
        assertNotNull("Restored session tokens were not persisted", runBlocking { sessions.currentTokens() })
        assertEquals(SessionState.SignedIn, sessions.state.value)
        composeRule.onNodeWithTag("authenticated-home").assertExists()
        composeRule.onNodeWithTag("auth-sign-out").assertExists()
    }
}
