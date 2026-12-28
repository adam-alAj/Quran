package org.qrl.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@Composable
fun AuthScreen(viewModel: AuthViewModel = hiltViewModel()) {
    val state = viewModel.state.collectAsStateWithLifecycle().value
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                stringResource(R.string.auth_title),
                style = MaterialTheme.typography.headlineMedium,
            )
            AuthFields(state, viewModel)
            state.message?.let { message -> AuthMessageText(message) }
            AuthSubmitButton(state, viewModel)
            AuthModeButtons(state.mode, viewModel)
        }
    }
}

@Composable
private fun AuthFields(state: AuthUiState, viewModel: AuthViewModel) {
    if (state.mode == AuthMode.REGISTER) {
        OutlinedTextField(
            value = state.fullName,
            onValueChange = viewModel::updateFullName,
            label = { Text(stringResource(R.string.auth_full_name)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().testTag("auth-full-name"),
        )
    }
    OutlinedTextField(
        value = state.email,
        onValueChange = viewModel::updateEmail,
        label = { Text(stringResource(R.string.auth_email)) },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("auth-email"),
    )
    if (state.mode == AuthMode.LOGIN || state.mode == AuthMode.REGISTER) {
        PasswordField(
            value = state.password,
            label = R.string.auth_password,
            testTag = "auth-password",
            onValueChange = viewModel::updatePassword,
        )
    }
    if (state.mode == AuthMode.REGISTER) {
        PasswordField(
            value = state.confirmPassword,
            label = R.string.auth_confirm_password,
            testTag = "auth-password-confirmation",
            onValueChange = viewModel::updateConfirmation,
        )
    }
}

@Composable
private fun PasswordField(
    value: String,
    label: Int,
    testTag: String,
    onValueChange: (String) -> Unit,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(stringResource(label)) },
        visualTransformation = PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag(testTag),
    )
}

@Composable
private fun AuthMessageText(message: AuthMessage) {
    val color = if (message.isError) {
        MaterialTheme.colorScheme.error
    } else {
        MaterialTheme.colorScheme.primary
    }
    Text(
        stringResource(message.resourceId),
        color = color,
        modifier = Modifier.testTag("auth-message"),
    )
}

@Composable
private fun AuthSubmitButton(state: AuthUiState, viewModel: AuthViewModel) {
    Button(
        onClick = viewModel::submit,
        enabled = !state.isWorking,
        modifier = Modifier.fillMaxWidth().testTag("auth-submit"),
    ) {
        if (state.isWorking) {
            CircularProgressIndicator()
        } else {
            Text(stringResource(state.mode.buttonLabel))
        }
    }
}

@Composable
private fun AuthModeButtons(mode: AuthMode, viewModel: AuthViewModel) {
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        AuthMode.entries
            .filter { it != mode }
            .forEach { target ->
                TextButton(
                    onClick = { viewModel.setMode(target) },
                    modifier = Modifier.testTag("auth-mode-${target.name.lowercase()}"),
                ) {
                    Text(stringResource(target.buttonLabel))
                }
            }
    }
}

private val AuthMode.buttonLabel: Int
    get() = when (this) {
        AuthMode.LOGIN -> R.string.auth_sign_in
        AuthMode.REGISTER -> R.string.auth_register
        AuthMode.RECOVERY -> R.string.auth_recover
        AuthMode.VERIFY -> R.string.auth_resend_verification
    }

private val AuthMessage.isError: Boolean
    get() = this !in setOf(
        AuthMessage.LOGIN_SUCCESS,
        AuthMessage.REGISTER_SENT,
        AuthMessage.RECOVERY_SENT,
        AuthMessage.VERIFICATION_SENT,
    )

@Composable
fun AuthenticatedHome(onSignOut: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize()) {
        TextButton(onClick = onSignOut, modifier = Modifier.padding(horizontal = 16.dp)) {
            Text(stringResource(R.string.auth_sign_out))
        }
        Text(stringResource(R.string.auth_signed_in), modifier = Modifier.padding(horizontal = 24.dp))
    }
}
