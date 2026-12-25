package org.qrl.model

sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data object Empty : UiState<Nothing>
    data object Offline : UiState<Nothing>
    data class Error(val message: String? = null) : UiState<Nothing>
    data class Content<T>(val value: T) : UiState<T>
}
