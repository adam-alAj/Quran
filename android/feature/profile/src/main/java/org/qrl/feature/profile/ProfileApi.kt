package org.qrl.feature.profile

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH

@Serializable
data class LearnerProfile(
    val email: String,
    val displayName: String?,
)

@Serializable
data class ProfilePatchRequest(
    val displayName: String?,
)

@Serializable
data class PreferenceSetting(
    val key: String,
    val label: String,
    val type: String,
    val allowedValues: List<JsonElement> = emptyList(),
    val defaultValue: JsonElement? = null,
    val value: JsonElement? = null,
)

@Serializable
data class PreferencesResponse(
    val preferences: List<PreferenceSetting>,
)

@Serializable
data class PreferencesPatchRequest(
    val preferences: Map<String, JsonElement>,
)

interface ProfileApi {
    @GET("me/profile")
    suspend fun getProfile(): LearnerProfile

    @PATCH("me/profile")
    suspend fun patchProfile(@Body request: ProfilePatchRequest): LearnerProfile

    @GET("me/preferences")
    suspend fun getPreferences(): PreferencesResponse

    @PATCH("me/preferences")
    suspend fun patchPreferences(
        @Body request: PreferencesPatchRequest,
    ): PreferencesResponse
}
