package org.qrl.model

enum class UnavailableReason {
    WITHDRAWN,
    UNAVAILABLE,
    REQUIRES_CONNECTION,
}

sealed interface LessonAvailability {
    data object Available : LessonAvailability

    data class Unavailable(val reason: UnavailableReason) : LessonAvailability
}

fun LessonAvailability.isAvailable(): Boolean = this is LessonAvailability.Available
