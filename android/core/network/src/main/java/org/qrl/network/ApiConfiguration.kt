package org.qrl.network

data class ApiConfiguration(val baseUrl: String) {
    init {
        require(baseUrl.startsWith("https://") || baseUrl.startsWith("http://10.0.2.2:")) {
            "API must use HTTPS outside the Android emulator local-development bridge."
        }
    }
}
