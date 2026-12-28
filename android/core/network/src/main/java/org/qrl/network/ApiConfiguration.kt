package org.qrl.network

data class ApiConfiguration(
    val baseUrl: String,
    private val allowDebugLocalhost: Boolean = false,
) {
    init {
        val isDebugLocalhost = allowDebugLocalhost && (
            baseUrl.startsWith("http://127.0.0.1:") ||
                baseUrl.startsWith("http://localhost:")
            )
        require(
            baseUrl.startsWith("https://") ||
                baseUrl.startsWith("http://10.0.2.2:") ||
                isDebugLocalhost,
        ) {
            "API must use HTTPS outside the Android emulator local-development bridge."
        }
    }
}
