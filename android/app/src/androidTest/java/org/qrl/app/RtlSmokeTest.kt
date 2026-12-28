package org.qrl.app

import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.compose.ui.unit.LayoutDirection
import androidx.test.platform.app.InstrumentationRegistry
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class RtlSmokeTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun homeIsVisibleAndUsesRtl() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        runBlocking {
            EntryPointAccessors.fromApplication(
                context.applicationContext,
                AuthRuntimeEntryPoint::class.java,
            ).authRepository().signOut()
        }
        composeRule.onNodeWithText("تسجيل الدخول إلى منصة تعلّم التلاوة").assertIsDisplayed()
        composeRule.onNodeWithTag("qrl-root").assert(
            SemanticsMatcher.expectValue(QrlLayoutDirectionKey, LayoutDirection.Rtl),
        )
    }
}
