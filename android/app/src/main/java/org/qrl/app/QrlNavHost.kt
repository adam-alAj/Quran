package org.qrl.app

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTag
import androidx.compose.ui.platform.testTag
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.qrl.auth.AuthScreen
import org.qrl.auth.AuthViewModel
import org.qrl.auth.SessionState
import org.qrl.feature.curriculum.CurriculumHomeScreen
import org.qrl.feature.profile.ProfileRoute

private enum class LearnerDestination { CURRICULUM, PROFILE }

@Composable
fun QrlNavHost() {
    val authViewModel: AuthViewModel = hiltViewModel()
    val session = authViewModel.sessionState.collectAsStateWithLifecycle().value
    val layoutDirection = LocalLayoutDirection.current
    Box(
        modifier = Modifier.fillMaxSize().semantics {
            qrlLayoutDirection = layoutDirection
            testTag = "qrl-root"
        },
    ) {
        when (session) {
            SessionState.SignedIn -> {
                var destination by remember { mutableStateOf(LearnerDestination.CURRICULUM) }
                Column(modifier = Modifier.fillMaxSize().testTag("authenticated-home")) {
                    androidx.compose.foundation.layout.Row {
                        TextButton(
                            onClick = { destination = LearnerDestination.CURRICULUM },
                            modifier = Modifier.testTag("home-curriculum-entry"),
                        ) {
                            Text(stringResource(org.qrl.app.R.string.home_curriculum_entry))
                        }
                        TextButton(
                            onClick = { destination = LearnerDestination.PROFILE },
                            modifier = Modifier.testTag("home-profile-entry"),
                        ) {
                            Text(stringResource(org.qrl.app.R.string.home_profile_entry))
                        }
                        TextButton(onClick = authViewModel::signOut, modifier = Modifier.testTag("auth-sign-out")) {
                            Text(stringResource(org.qrl.auth.R.string.auth_sign_out))
                        }
                    }
                    when (destination) {
                        LearnerDestination.CURRICULUM -> CurriculumHomeScreen()
                        LearnerDestination.PROFILE -> ProfileRoute()
                    }
                }
            }
            SessionState.Loading, SessionState.SignedOut -> AuthScreen(authViewModel)
        }
    }
}
