package org.qrl.app

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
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
            SessionState.SignedIn -> Column(modifier = Modifier.fillMaxSize().testTag("authenticated-home")) {
                TextButton(onClick = authViewModel::signOut, modifier = Modifier.testTag("auth-sign-out")) {
                    Text(stringResource(org.qrl.auth.R.string.auth_sign_out))
                }
                CurriculumHomeScreen()
            }
            SessionState.Loading, SessionState.SignedOut -> AuthScreen(authViewModel)
        }
    }
}
