package org.qrl.feature.profile

import javax.inject.Inject
import javax.inject.Singleton

interface ProfileRepository {
    suspend fun load(): ProfileData

    suspend fun updateDisplayName(displayName: String?): LearnerProfile

    suspend fun updatePreference(key: String, value: kotlinx.serialization.json.JsonElement): PreferencesResponse
}

data class ProfileData(
    val profile: LearnerProfile,
    val preferences: List<PreferenceSetting>,
)

@Singleton
class RemoteProfileRepository @Inject constructor(
    private val api: ProfileApi,
) : ProfileRepository {
    override suspend fun load(): ProfileData =
        ProfileData(api.getProfile(), api.getPreferences().preferences)

    override suspend fun updateDisplayName(displayName: String?): LearnerProfile =
        api.patchProfile(ProfilePatchRequest(displayName))

    override suspend fun updatePreference(
        key: String,
        value: kotlinx.serialization.json.JsonElement,
    ): PreferencesResponse = api.patchPreferences(PreferencesPatchRequest(mapOf(key to value)))
}
