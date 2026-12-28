package org.qrl.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class AuthMode { LOGIN, REGISTER, RECOVERY, VERIFY }

private const val MAX_EMAIL_LENGTH = 320
private const val MAX_NAME_LENGTH = 120

enum class AuthMessage(val resourceId: Int) {
    LOGIN_SUCCESS(R.string.auth_login_success),
    REGISTER_SENT(R.string.auth_register_sent),
    RECOVERY_SENT(R.string.auth_recovery_sent),
    VERIFICATION_SENT(R.string.auth_verification_sent),
    INVALID_EMAIL(R.string.auth_invalid_email),
    INVALID_NAME(R.string.auth_invalid_name),
    REQUIRED_PASSWORD(R.string.auth_required_password),
    REQUIRED_NAME(R.string.auth_required_name),
    PASSWORD_POLICY(R.string.auth_password_policy),
    PASSWORD_MISMATCH(R.string.auth_password_mismatch),
    OFFLINE(R.string.auth_offline),
    INVALID_CREDENTIALS(R.string.auth_invalid_credentials),
    RATE_LIMITED(R.string.auth_rate_limited),
    GENERIC_ERROR(R.string.auth_generic_error),
}

data class AuthUiState(
    val mode: AuthMode = AuthMode.LOGIN,
    val fullName: String = "",
    val email: String = "",
    val password: String = "",
    val confirmPassword: String = "",
    val isWorking: Boolean = false,
    val message: AuthMessage? = null,
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val repository: AuthOperations,
    private val sessions: SessionStateSource,
) : ViewModel() {
    private val mutableState = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = mutableState.asStateFlow()
    val sessionState: StateFlow<SessionState> = sessions.state

    fun setMode(mode: AuthMode) = mutableState.update {
        it.copy(mode = mode, message = null, password = "", confirmPassword = "")
    }

    fun updateFullName(value: String) = mutableState.update {
        it.copy(fullName = value, message = null)
    }

    fun updateEmail(value: String) = mutableState.update {
        it.copy(email = value, message = null)
    }

    fun updatePassword(value: String) = mutableState.update {
        it.copy(password = value, message = null)
    }

    fun updateConfirmation(value: String) = mutableState.update {
        it.copy(confirmPassword = value, message = null)
    }

    fun submit() {
        val current = state.value
        validate(current)?.let { validation ->
            mutableState.update { it.copy(message = validation) }
            return
        }
        viewModelScope.launch {
            mutableState.update { it.copy(isWorking = true, message = null) }
            val message = runCatching {
                when (current.mode) {
                    AuthMode.LOGIN -> {
                        repository.login(current.email, current.password)
                        AuthMessage.LOGIN_SUCCESS
                    }
                    AuthMode.REGISTER -> {
                        repository.register(
                            current.fullName,
                            current.email,
                            current.password,
                            current.confirmPassword,
                        )
                        AuthMessage.REGISTER_SENT
                    }
                    AuthMode.RECOVERY -> {
                        repository.requestRecovery(current.email)
                        AuthMessage.RECOVERY_SENT
                    }
                    AuthMode.VERIFY -> {
                        repository.requestVerification(current.email)
                        AuthMessage.VERIFICATION_SENT
                    }
                }
            }.getOrElse(::authFailureMessage)
            mutableState.update {
                it.copy(
                    isWorking = false,
                    message = message,
                    password = if (
                        message == AuthMessage.LOGIN_SUCCESS ||
                        message == AuthMessage.REGISTER_SENT
                    ) {
                        ""
                    } else {
                        it.password
                    },
                    confirmPassword = if (message == AuthMessage.REGISTER_SENT) {
                        ""
                    } else {
                        it.confirmPassword
                    },
                )
            }
        }
    }

    fun signOut() {
        mutableState.value = AuthUiState()
        viewModelScope.launch { repository.signOut() }
    }

    private fun validate(value: AuthUiState): AuthMessage? {
        if (value.email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.matches(value.email.trim())) {
            return AuthMessage.INVALID_EMAIL
        }
        return when (value.mode) {
            AuthMode.LOGIN -> if (value.password.isBlank()) AuthMessage.REQUIRED_PASSWORD else null
            AuthMode.RECOVERY, AuthMode.VERIFY -> null
            AuthMode.REGISTER -> when {
                value.fullName.isBlank() -> AuthMessage.REQUIRED_NAME
                value.fullName.length > MAX_NAME_LENGTH -> AuthMessage.INVALID_NAME
                !RegistrationPasswordPolicy.isValid(value.password) -> AuthMessage.PASSWORD_POLICY
                !RegistrationPasswordPolicy.confirmationMatches(value.password, value.confirmPassword) ->
                    AuthMessage.PASSWORD_MISMATCH
                else -> null
            }
        }
    }

    private fun authFailureMessage(error: Throwable): AuthMessage =
        when ((error as? AuthFailure)?.code) {
            "OFFLINE", "NETWORK_ERROR" -> AuthMessage.OFFLINE
            "INVALID_CREDENTIALS", "UNAUTHENTICATED" -> AuthMessage.INVALID_CREDENTIALS
            "PASSWORD_POLICY_VIOLATION" -> AuthMessage.PASSWORD_POLICY
            "PASSWORD_CONFIRMATION_MISMATCH" -> AuthMessage.PASSWORD_MISMATCH
            "RATE_LIMITED" -> AuthMessage.RATE_LIMITED
            else -> AuthMessage.GENERIC_ERROR
        }

    private companion object {
        val EMAIL_PATTERN = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
    }
}
