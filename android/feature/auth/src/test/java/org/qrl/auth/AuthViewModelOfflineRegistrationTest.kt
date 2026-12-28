package org.qrl.auth

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class AuthViewModelOfflineRegistrationTest {
    private val dispatcher = StandardTestDispatcher()
    private lateinit var operations: RecordingAuthOperations
    private lateinit var sessions: FakeSessionStateSource
    private lateinit var viewModel: AuthViewModel

    @Before
    fun setUp() {
        Dispatchers.setMain(dispatcher)
        operations = RecordingAuthOperations()
        sessions = FakeSessionStateSource()
        viewModel = AuthViewModel(operations, sessions)
        viewModel.setMode(AuthMode.REGISTER)
        viewModel.updateFullName("Offline Learner")
        viewModel.updateEmail("offline@example.test")
        viewModel.updatePassword("Quran123!")
        viewModel.updateConfirmation("Quran123!")
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun US_001_AC4_offlineFailureEndsLoadingShowsArabicOfflineErrorAndKeepsRegistrationInput() = runTest(dispatcher) {
        operations.failNextRegistration = true

        viewModel.submit()
        advanceUntilIdle()

        val state = viewModel.state.value
        assertFalse(state.isWorking)
        assertEquals(AuthMessage.OFFLINE, state.message)
        assertEquals(AuthMode.REGISTER, state.mode)
        assertEquals("Offline Learner", state.fullName)
        assertEquals("offline@example.test", state.email)
        assertEquals("Quran123!", state.password)
        assertEquals("Quran123!", state.confirmPassword)
        assertEquals(SessionState.SignedOut, sessions.state.value)
        assertEquals(1, operations.registrationCalls)
        assertNotEquals("Offline Learner", state.message.toString())
        assertNotEquals("offline@example.test", state.message.toString())
        assertNotEquals("Quran123!", state.message.toString())
    }

    @Test
    fun US_001_AC4_userCanManuallyRetryAfterConnectivityReturnsWithoutAutomaticDuplicate() = runTest(dispatcher) {
        operations.failNextRegistration = true

        viewModel.submit()
        advanceUntilIdle()
        assertEquals(1, operations.registrationCalls)
        assertEquals(AuthMessage.OFFLINE, viewModel.state.value.message)

        viewModel.submit()
        advanceUntilIdle()

        val state = viewModel.state.value
        assertEquals(2, operations.registrationCalls)
        assertFalse(state.isWorking)
        assertEquals(AuthMessage.REGISTER_SENT, state.message)
        assertEquals("offline@example.test", state.email)
        assertEquals("", state.password)
        assertEquals("", state.confirmPassword)
        assertEquals(SessionState.SignedOut, sessions.state.value)
    }

    @Test
    fun US_001_AC3_invalidRegistrationPasswordIsRejectedLocallyWithoutCallingRepository() = runTest(dispatcher) {
        viewModel.updatePassword("weak")
        viewModel.updateConfirmation("weak")

        viewModel.submit()
        advanceUntilIdle()

        assertEquals(AuthMessage.PASSWORD_POLICY, viewModel.state.value.message)
        assertFalse(viewModel.state.value.isWorking)
        assertEquals(0, operations.registrationCalls)
        assertEquals(SessionState.SignedOut, sessions.state.value)
    }

    private class FakeSessionStateSource : SessionStateSource {
        private val mutableState = MutableStateFlow<SessionState>(SessionState.SignedOut)
        override val state: StateFlow<SessionState> = mutableState
    }

    private class RecordingAuthOperations : AuthOperations {
        var registrationCalls = 0
        var failNextRegistration = false

        override suspend fun register(
            fullName: String,
            email: String,
            password: String,
            confirmPassword: String,
        ): String {
            registrationCalls++
            if (failNextRegistration) {
                failNextRegistration = false
                throw AuthFailure("OFFLINE")
            }
            return "Verification instructions sent"
        }

        override suspend fun login(email: String, password: String) = Unit
        override suspend fun requestRecovery(email: String) = Unit
        override suspend fun requestVerification(email: String) = Unit
        override suspend fun signOut() = Unit
    }
}
