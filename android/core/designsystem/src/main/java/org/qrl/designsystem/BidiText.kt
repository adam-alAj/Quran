package org.qrl.designsystem

private const val FIRST_STRONG_ISOLATE = '\u2068'
private const val POP_DIRECTIONAL_ISOLATE = '\u2069'

/**
 * Isolates a number or Latin fragment inside Arabic text so its direction
 * does not disturb the surrounding right-to-left layout (US-064-AC2).
 */
fun isolateBidi(value: String): String =
    "$FIRST_STRONG_ISOLATE$value$POP_DIRECTIONAL_ISOLATE"
