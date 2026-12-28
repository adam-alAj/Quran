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

enum class AuthMode { LOGIN, REGISTER, RECOVERY }

data class AuthUiState(
    val mode: AuthMode = AuthMode.LOGIN,
    val fullName: String = "",
    val email: String = "",
    val password: String = "",
    val confirmPassword: String = "",
    val isWorking: Boolean = false,
    val message: String? = null,
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val repository: AuthRepository,
    private val sessions: SessionManager,
) : ViewModel() {
    private val mutableState = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = mutableState.asStateFlow()
    val sessionState: StateFlow<SessionState> = sessions.state

    fun setMode(mode: AuthMode) = mutableState.update {
        it.copy(mode = mode, message = null, password = "", confirmPassword = "")
    }

    fun updateFullName(value: String) = mutableState.update { it.copy(fullName = value, message = null) }
    fun updateEmail(value: String) = mutableState.update { it.copy(email = value, message = null) }
    fun updatePassword(value: String) = mutableState.update { it.copy(password = value, message = null) }
    fun updateConfirmation(value: String) = mutableState.update { it.copy(confirmPassword = value, message = null) }

    fun submit() {
        val current = state.value
        val validation = validate(current)
        if (validation != null) {
            mutableState.update { it.copy(message = validation) }
            return
        }
        viewModelScope.launch {
            mutableState.update { it.copy(isWorking = true, message = null) }
            val message = runCatching {
                when (current.mode) {
                    AuthMode.LOGIN -> {
                        repository.login(current.email, current.password)
                        "تم تسجيل الدخول بنجاح."
                    }
                    AuthMode.REGISTER -> repository.register(
                        current.fullName,
                        current.email,
                        current.password,
                        current.confirmPassword,
                    ).let { "إذا كان البريد صالحاً للتسجيل، فستصلك رسالة لتأكيده." }
                    AuthMode.RECOVERY -> {
                        repository.requestRecovery(current.email)
                        "إذا كان البريد مسجلاً، فستصلك تعليمات استعادة الحساب."
                    }
                }
            }.getOrElse { authFailureMessage(it) }
            mutableState.update { it.copy(isWorking = false, message = message) }
        }
    }

    fun signOut() {
        viewModelScope.launch { repository.signOut() }
    }

    private fun validate(value: AuthUiState): String? {
        if (!EMAIL_PATTERN.matches(value.email.trim())) return "أدخل بريداً إلكترونياً صحيحاً."
        return when (value.mode) {
            AuthMode.LOGIN -> if (value.password.isBlank()) "أدخل كلمة المرور." else null
            AuthMode.RECOVERY -> null
            AuthMode.REGISTER -> when {
                value.fullName.isBlank() -> "أدخل الاسم الكامل."
                !PASSWORD_PATTERN.matches(value.password) ->
                    "كلمة المرور تحتاج 8 أحرف على الأقل، وحرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً."
                value.confirmPassword != value.password -> "تأكيد كلمة المرور غير مطابق."
                else -> null
            }
        }
    }

    private fun authFailureMessage(error: Throwable): String = when ((error as? AuthFailure)?.code) {
        "OFFLINE", "NETWORK_ERROR" -> "يلزم الاتصال بالإنترنت لإتمام هذه العملية."
        "INVALID_CREDENTIALS", "UNAUTHENTICATED" -> "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور أو أكد بريدك أولاً."
        "PASSWORD_POLICY_VIOLATION" -> "كلمة المرور لا تحقق الشروط المطلوبة."
        "PASSWORD_CONFIRMATION_MISMATCH" -> "تأكيد كلمة المرور غير مطابق."
        "RATE_LIMITED" -> "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة."
        else -> "حدث خطأ. حاول مرة أخرى."
    }

    private companion object {
        val EMAIL_PATTERN = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
        val PASSWORD_PATTERN = Regex("^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,128}$")
    }
}
