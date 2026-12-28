package org.qrl.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@Composable
fun AuthScreen(viewModel: AuthViewModel = hiltViewModel()) {
    val state = viewModel.state.collectAsStateWithLifecycle().value
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(stringResource(R.string.auth_title), style = MaterialTheme.typography.headlineMedium)
            if (state.mode == AuthMode.REGISTER) {
                OutlinedTextField(
                    value = state.fullName,
                    onValueChange = viewModel::updateFullName,
                    label = { Text(stringResource(R.string.auth_full_name)) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            OutlinedTextField(
                value = state.email,
                onValueChange = viewModel::updateEmail,
                label = { Text(stringResource(R.string.auth_email)) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            if (state.mode != AuthMode.RECOVERY) {
                OutlinedTextField(
                    value = state.password,
                    onValueChange = viewModel::updatePassword,
                    label = { Text(stringResource(R.string.auth_password)) },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            if (state.mode == AuthMode.REGISTER) {
                OutlinedTextField(
                    value = state.confirmPassword,
                    onValueChange = viewModel::updateConfirmation,
                    label = { Text(stringResource(R.string.auth_confirm_password)) },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            state.message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            Button(onClick = viewModel::submit, enabled = !state.isWorking, modifier = Modifier.fillMaxWidth()) {
                if (state.isWorking) CircularProgressIndicator()
                else Text(
                    when (state.mode) {
                        AuthMode.LOGIN -> stringResource(R.string.auth_sign_in)
                        AuthMode.REGISTER -> stringResource(R.string.auth_register)
                        AuthMode.RECOVERY -> stringResource(R.string.auth_recover)
                    },
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                if (state.mode != AuthMode.LOGIN) {
                    TextButton(onClick = { viewModel.setMode(AuthMode.LOGIN) }) {
                        Text(stringResource(R.string.auth_sign_in))
                    }
                }
                if (state.mode != AuthMode.REGISTER) {
                    TextButton(onClick = { viewModel.setMode(AuthMode.REGISTER) }) {
                        Text(stringResource(R.string.auth_register))
                    }
                }
                if (state.mode != AuthMode.RECOVERY) {
                    TextButton(onClick = { viewModel.setMode(AuthMode.RECOVERY) }) {
                        Text(stringResource(R.string.auth_recover))
                    }
                }
            }
        }
    }
}

@Composable
fun AuthenticatedHome(onSignOut: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize()) {
        TextButton(onClick = onSignOut, modifier = Modifier.padding(horizontal = 16.dp)) {
            Text(stringResource(R.string.auth_sign_out))
        }
        Text(stringResource(R.string.auth_signed_in), modifier = Modifier.padding(horizontal = 24.dp))
    }
}
