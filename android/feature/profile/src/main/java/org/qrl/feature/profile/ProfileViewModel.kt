package org.qrl.feature.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.CancellationException
import java.io.IOException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.SerializationException
import retrofit2.HttpException
import javax.inject.Inject

enum class ProfilePage { PROFILE, SETTINGS }

enum class ProfileError { OFFLINE, GENERAL }

private const val SERVICE_UNAVAILABLE_STATUS = 503

data class ProfileUiState(
    val page: ProfilePage = ProfilePage.PROFILE,
    val isLoading: Boolean = true,
    val isSaving: Boolean = false,
    val profile: LearnerProfile? = null,
    val displayNameDraft: String = "",
    val preferences: List<PreferenceSetting> = emptyList(),
    val error: ProfileError? = null,
    val displayNameSaved: Boolean = false,
    val preferenceSaved: Boolean = false,
)

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val repository: ProfileRepository,
) : ViewModel() {
    private val mutableState = MutableStateFlow(ProfileUiState())
    val state: StateFlow<ProfileUiState> = mutableState.asStateFlow()

    init {
        load()
    }

    fun showProfile() = mutableState.update { it.copy(page = ProfilePage.PROFILE) }

    fun showSettings() = mutableState.update { it.copy(page = ProfilePage.SETTINGS) }

    fun updateDisplayNameDraft(value: String) = mutableState.update {
        it.copy(displayNameDraft = value, displayNameSaved = false, error = null)
    }

    fun saveDisplayName() {
        val displayName = state.value.displayNameDraft.trim().ifEmpty { null }
        viewModelScope.launch {
            mutableState.update { it.copy(isSaving = true, error = null, displayNameSaved = false) }
            try {
                val profile = repository.updateDisplayName(displayName)
                mutableState.update {
                    it.copy(
                        profile = profile,
                        displayNameDraft = profile.displayName.orEmpty(),
                        isSaving = false,
                        displayNameSaved = true,
                    )
                }
            } catch (error: CancellationException) {
                throw error
            } catch (error: IOException) {
                mutableState.update { it.copy(isSaving = false, error = error.toProfileError()) }
            } catch (error: HttpException) {
                mutableState.update { it.copy(isSaving = false, error = error.toProfileError()) }
            } catch (error: SerializationException) {
                mutableState.update {
                    it.copy(isSaving = false, error = error.toProfileError())
                }
            }
        }
    }

    fun selectPreference(key: String, rawValue: String) {
        val setting = state.value.preferences.firstOrNull { it.key == key }
        val value = setting?.preferenceValue(rawValue)
        if (setting != null && value != null && setting.allowedValues.contains(value)) {
            viewModelScope.launch {
                mutableState.update { it.copy(isSaving = true, error = null, preferenceSaved = false) }
                try {
                    val preferences = repository.updatePreference(key, value).preferences
                    mutableState.update {
                        it.copy(preferences = preferences, isSaving = false, preferenceSaved = true)
                    }
                } catch (error: IOException) {
                    mutableState.update { it.copy(isSaving = false, error = error.toProfileError()) }
                } catch (error: HttpException) {
                    mutableState.update { it.copy(isSaving = false, error = error.toProfileError()) }
                } catch (error: SerializationException) {
                    mutableState.update { it.copy(isSaving = false, error = error.toProfileError()) }
                }
            }
        }
    }

    fun load() {
        viewModelScope.launch {
            mutableState.update { it.copy(isLoading = true, error = null) }
            try {
                val data = repository.load()
                mutableState.update {
                    it.copy(
                        isLoading = false,
                        profile = data.profile,
                        displayNameDraft = data.profile.displayName.orEmpty(),
                        preferences = data.preferences,
                    )
                }
            } catch (error: CancellationException) {
                throw error
            } catch (error: IOException) {
                mutableState.update { it.copy(isLoading = false, error = error.toProfileError()) }
            } catch (error: HttpException) {
                mutableState.update { it.copy(isLoading = false, error = error.toProfileError()) }
            } catch (error: SerializationException) {
                mutableState.update { it.copy(isLoading = false, error = error.toProfileError()) }
            }
        }
    }

    private fun Exception.toProfileError(): ProfileError =
        if (this is IOException || (this is HttpException && code() == SERVICE_UNAVAILABLE_STATUS)) {
            ProfileError.OFFLINE
        } else {
            ProfileError.GENERAL
        }

    private fun PreferenceSetting.preferenceValue(rawValue: String): JsonPrimitive? = when (type) {
        "boolean" -> rawValue.toBooleanStrictOrNull()?.let(::JsonPrimitive)
        "number" -> rawValue.toDoubleOrNull()?.let(::JsonPrimitive)
        else -> JsonPrimitive(rawValue)
    }
}
