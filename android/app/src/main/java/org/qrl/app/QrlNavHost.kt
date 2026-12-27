package org.qrl.app

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTag
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import org.qrl.feature.curriculum.CurriculumHomeScreen

@Composable
fun QrlNavHost() {
    val navController = rememberNavController()
    val layoutDirection = LocalLayoutDirection.current
    Box(
        modifier = Modifier.fillMaxSize().semantics {
            qrlLayoutDirection = layoutDirection
            testTag = "qrl-root"
        },
    ) {
        NavHost(navController = navController, startDestination = "home") {
            composable("home") { CurriculumHomeScreen() }
        }
    }
}
