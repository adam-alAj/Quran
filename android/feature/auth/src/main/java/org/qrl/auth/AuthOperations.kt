package org.qrl.auth

interface AuthOperations {
    suspend fun register(
        fullName: String,
        email: String,
        password: String,
        confirmPassword: String,
    ): String

    suspend fun login(email: String, password: String)
    suspend fun requestRecovery(email: String)
    suspend fun requestVerification(email: String)
    suspend fun signOut()
}
