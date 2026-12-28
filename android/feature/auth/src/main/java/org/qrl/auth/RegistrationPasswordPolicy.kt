package org.qrl.auth

private const val MIN_PASSWORD_LENGTH = 8
private const val MAX_PASSWORD_LENGTH = 128

object RegistrationPasswordPolicy {
    fun isValid(password: String): Boolean =
        password.length in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH &&
            password.any { it in 'A'..'Z' } &&
            password.any { it in 'a'..'z' } &&
            password.any { it in '0'..'9' } &&
            password.any { it !in 'A'..'Z' && it !in 'a'..'z' && it !in '0'..'9' }

    fun confirmationMatches(password: String, confirmation: String): Boolean = password == confirmation
}
