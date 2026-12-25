package org.qrl.app

import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.unit.LayoutDirection

val QrlLayoutDirectionKey = SemanticsPropertyKey<LayoutDirection>("QrlLayoutDirection")
var SemanticsPropertyReceiver.qrlLayoutDirection by QrlLayoutDirectionKey
