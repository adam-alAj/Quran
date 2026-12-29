package org.qrl.feature.profile

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlinx.serialization.json.JsonPrimitive
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class ProfileViewModelTest {
    private val dispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        Dispatchers.setMain(dispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun US_005_AC1_and_US_005_AC2_emptyNameIsShownWithoutInventingAValue() = runTest(dispatcher) {
        val repository = TestProfileRepository()
        val viewModel = ProfileViewModel(repository)
        advanceUntilIdle()

        assertEquals("learner@example.test", viewModel.state.value.profile?.email)
        assertEquals(null, viewModel.state.value.profile?.displayName)
        assertEquals("", viewModel.state.value.displayNameDraft)
    }

    @Test
    fun US_006_AC1_emptyRegistryProducesNoPreferenceRows() = runTest(dispatcher) {
        val viewModel = ProfileViewModel(TestProfileRepository())
        advanceUntilIdle()

        assertEquals(emptyList<PreferenceSetting>(), viewModel.state.value.preferences)
    }

    @Test
    fun US_005_AC1_savedDisplayNameLoadsAgainAfterViewModelRecreation() = runTest(dispatcher) {
        val repository = TestProfileRepository()
        val firstViewModel = ProfileViewModel(repository)
        advanceUntilIdle()
        firstViewModel.updateDisplayNameDraft("Synthetic Learner")
        firstViewModel.saveDisplayName()
        advanceUntilIdle()

        val restoredViewModel = ProfileViewModel(repository)
        advanceUntilIdle()
        assertEquals("Synthetic Learner", restoredViewModel.state.value.displayNameDraft)
        assertEquals("learner@example.test", restoredViewModel.state.value.profile?.email)
    }

    private class TestProfileRepository : ProfileRepository {
        private var displayName: String? = null

        override suspend fun load(): ProfileData = ProfileData(
            profile = LearnerProfile("learner@example.test", displayName),
            preferences = emptyList(),
        )

        override suspend fun updateDisplayName(displayName: String?): LearnerProfile {
            this.displayName = displayName
            return LearnerProfile("learner@example.test", displayName)
        }

        override suspend fun updatePreference(
            key: String,
            value: kotlinx.serialization.json.JsonElement,
        ): PreferencesResponse = PreferencesResponse(
            listOf(
                PreferenceSetting(
                    key = key,
                    label = "Synthetic setting",
                    type = "enum",
                    allowedValues = listOf(JsonPrimitive("guided"), JsonPrimitive("independent")),
                    value = value,
                ),
            ),
        )
    }
}
