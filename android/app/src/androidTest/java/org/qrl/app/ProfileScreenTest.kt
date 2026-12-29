package org.qrl.app

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.Density
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import kotlinx.serialization.json.JsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.qrl.designsystem.QrlTheme
import org.qrl.feature.profile.LearnerProfile
import org.qrl.feature.profile.ProfileContentScreen
import org.qrl.feature.profile.ProfileActions
import org.qrl.feature.profile.ProfilePage
import org.qrl.feature.profile.ProfileUiState
import org.qrl.feature.profile.PreferenceSetting

@RunWith(AndroidJUnit4::class)
class ProfileScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun US_005_AC1_US_005_AC2_emptyProfileShowsEmptyNameAndReadOnlyEmailInRtlAtLargeFont() {
        composeRule.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(
                androidx.compose.ui.platform.LocalLayoutDirection provides LayoutDirection.Rtl,
                LocalDensity provides Density(density.density, 2f),
            ) {
                QrlTheme {
                    ProfileContentScreen(
                        ProfileUiState(
                            isLoading = false,
                            profile = LearnerProfile("learner@example.test", null),
                        ),
                    )
                }
            }
        }

        composeRule.onNodeWithTag("profile-email").assertIsDisplayed()
        composeRule.onNodeWithTag("profile-display-name")
            .performScrollTo()
            .assertIsDisplayed()
        composeRule.onNodeWithTag("profile-display-name-empty", useUnmergedTree = true)
            .assertExists()
            .assertIsDisplayed()
    }

    @Test
    fun US_006_AC1_emptyPreferencesShowsHonestEmptyState() {
        composeRule.setContent {
            QrlTheme {
                ProfileContentScreen(
                    state = ProfileUiState(
                        page = ProfilePage.SETTINGS,
                        isLoading = false,
                        profile = LearnerProfile("learner@example.test", null),
                    ),
                )
            }
        }

        composeRule.onNodeWithTag("profile-preferences-empty").assertIsDisplayed()
    }

    @Test
    fun US_006_AC1_testOnlyRegistryEntryShowsOnlyItsConfiguredValues() {
        var selectedValue: String? = null
        composeRule.setContent {
            QrlTheme {
                ProfileContentScreen(
                    state = ProfileUiState(
                        page = ProfilePage.SETTINGS,
                        isLoading = false,
                        preferences = listOf(
                            PreferenceSetting(
                                key = "syntheticMode",
                                label = "Synthetic test setting",
                                type = "enum",
                                allowedValues = listOf(
                                    JsonPrimitive("guided"),
                                    JsonPrimitive("independent"),
                                ),
                                defaultValue = JsonPrimitive("guided"),
                                value = JsonPrimitive("guided"),
                            ),
                        ),
                    ),
                    actions = ProfileActions(
                        onPreferenceChange = { _, value -> selectedValue = value },
                    ),
                )
            }
        }

        composeRule.onNodeWithText("Synthetic test setting").assertIsDisplayed()
        composeRule.onNodeWithText("independent").performClick()
        composeRule.runOnIdle { assertEquals("independent", selectedValue) }
        composeRule.onNodeWithTag("profile-preferences-empty").assertDoesNotExist()
    }
}
