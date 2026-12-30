package org.qrl.feature.profile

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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.serialization.json.JsonPrimitive
import org.qrl.designsystem.isolateBidi

@Composable
fun ProfileRoute(viewModel: ProfileViewModel = hiltViewModel()) {
    val state = viewModel.state.collectAsStateWithLifecycle().value
    ProfileContentScreen(
        state = state,
        actions = ProfileActions(
            onShowProfile = viewModel::showProfile,
            onShowSettings = viewModel::showSettings,
            onDisplayNameChange = viewModel::updateDisplayNameDraft,
            onSaveDisplayName = viewModel::saveDisplayName,
            onPreferenceChange = viewModel::selectPreference,
            onRetry = viewModel::load,
        ),
    )
}

data class ProfileActions(
    val onShowProfile: () -> Unit = {},
    val onShowSettings: () -> Unit = {},
    val onDisplayNameChange: (String) -> Unit = {},
    val onSaveDisplayName: () -> Unit = {},
    val onPreferenceChange: (String, String) -> Unit = { _, _ -> },
    val onRetry: () -> Unit = {},
)

@Composable
fun ProfileContentScreen(
    state: ProfileUiState,
    actions: ProfileActions = ProfileActions(),
) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp)
                .testTag("profile-screen"),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text(
                stringResource(R.string.profile_title),
                style = MaterialTheme.typography.headlineMedium,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TextButton(onClick = actions.onShowProfile, modifier = Modifier.testTag("profile-tab")) {
                    Text(stringResource(R.string.profile_tab))
                }
                TextButton(
                    onClick = actions.onShowSettings,
                    modifier = Modifier.testTag("profile-settings-tab"),
                ) {
                    Text(stringResource(R.string.profile_settings_tab))
                }
            }
            if (state.isLoading) {
                CircularProgressIndicator(modifier = Modifier.testTag("profile-loading"))
            } else if (state.error != null) {
                val message = if (state.error == ProfileError.OFFLINE) {
                    R.string.profile_offline
                } else {
                    R.string.profile_error
                }
                Text(stringResource(message), modifier = Modifier.testTag("profile-error"))
                TextButton(onClick = actions.onRetry, modifier = Modifier.testTag("profile-retry")) {
                    Text(stringResource(R.string.profile_retry))
                }
            } else if (state.page == ProfilePage.PROFILE) {
                ProfileFields(
                    state = state,
                    onDisplayNameChange = actions.onDisplayNameChange,
                    onSaveDisplayName = actions.onSaveDisplayName,
                )
            } else {
                PreferencesContent(
                    preferences = state.preferences,
                    isSaving = state.isSaving,
                    saved = state.preferenceSaved,
                    onPreferenceChange = actions.onPreferenceChange,
                )
            }
        }
    }
}

@Composable
private fun ProfileFields(
    state: ProfileUiState,
    onDisplayNameChange: (String) -> Unit,
    onSaveDisplayName: () -> Unit,
) {
    val profile = state.profile ?: return
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(stringResource(R.string.profile_email), style = MaterialTheme.typography.labelLarge)
        Text(isolateBidi(profile.email), modifier = Modifier.testTag("profile-email"))
        OutlinedTextField(
            value = state.displayNameDraft,
            onValueChange = onDisplayNameChange,
            label = { Text(stringResource(R.string.profile_display_name)) },
            supportingText = if (profile.displayName == null && state.displayNameDraft.isEmpty()) {
                {
                    Text(
                        stringResource(R.string.profile_display_name_empty),
                        modifier = Modifier.testTag("profile-display-name-empty"),
                    )
                }
            } else {
                null
            },
            singleLine = true,
            enabled = !state.isSaving,
            modifier = Modifier.fillMaxWidth().testTag("profile-display-name"),
        )
        Button(
            onClick = onSaveDisplayName,
            enabled = !state.isSaving,
            modifier = Modifier.fillMaxWidth().testTag("profile-save"),
        ) {
            if (state.isSaving) {
                CircularProgressIndicator()
            } else {
                Text(stringResource(R.string.profile_save))
            }
        }
        if (state.displayNameSaved) {
            Text(stringResource(R.string.profile_saved), modifier = Modifier.testTag("profile-saved"))
        }
    }
}

@Composable
private fun PreferencesContent(
    preferences: List<PreferenceSetting>,
    isSaving: Boolean,
    saved: Boolean,
    onPreferenceChange: (String, String) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(
            stringResource(R.string.profile_settings_title),
            style = MaterialTheme.typography.titleLarge,
        )
        if (preferences.isEmpty()) {
            Text(
                stringResource(R.string.profile_preferences_empty),
                modifier = Modifier.testTag("profile-preferences-empty"),
            )
        } else {
            preferences.forEach { preference ->
                PreferenceSettingRow(preference, isSaving, onPreferenceChange)
            }
        }
        if (saved) {
            Text(
                stringResource(R.string.profile_preference_saved),
                modifier = Modifier.testTag("profile-preference-saved"),
            )
        }
    }
}

@Composable
private fun PreferenceSettingRow(
    preference: PreferenceSetting,
    isSaving: Boolean,
    onPreferenceChange: (String, String) -> Unit,
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Text(preference.label, style = MaterialTheme.typography.titleMedium)
        Text(preference.key, style = MaterialTheme.typography.labelMedium)
        if (preference.type == "enum" || preference.allowedValues.isNotEmpty()) {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                preference.allowedValues.forEach { allowed ->
                    val value = (allowed as? JsonPrimitive)?.content ?: return@forEach
                    TextButton(
                        onClick = { onPreferenceChange(preference.key, value) },
                        enabled = !isSaving,
                        modifier = Modifier.testTag("preference-${preference.key}-$value"),
                    ) {
                        Text(value)
                    }
                }
            }
        } else {
            Text(preference.value?.toString().orEmpty())
        }
    }
}
