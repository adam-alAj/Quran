package org.qrl.feature.curriculum

import kotlinx.serialization.Serializable
import retrofit2.Response
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Path

@Serializable
data class CatalogTopicSummary(
    val id: String,
    val type: String = "TOPIC",
    val position: Int = 0,
    val versionId: String? = null,
    val versionNumber: Int? = null,
    val titleAr: String,
    val lessonCount: Int = 0,
)

@Serializable
data class CatalogStage(
    val id: String,
    val type: String = "STAGE",
    val position: Int = 0,
    val versionId: String? = null,
    val versionNumber: Int? = null,
    val titleAr: String,
    val topics: List<CatalogTopicSummary> = emptyList(),
)

@Serializable
data class CatalogCurriculumResponse(
    val version: String,
    val stages: List<CatalogStage> = emptyList(),
)

@Serializable
data class CatalogTopicStage(
    val id: String,
    val versionId: String? = null,
    val titleAr: String,
)

@Serializable
data class CatalogTopic(
    val id: String,
    val type: String = "TOPIC",
    val position: Int = 0,
    val versionId: String? = null,
    val titleAr: String,
    val stage: CatalogTopicStage,
)

@Serializable
data class CatalogLessonSummary(
    val id: String,
    val type: String = "LESSON",
    val position: Int = 0,
    val versionId: String? = null,
    val versionNumber: Int? = null,
    val titleAr: String,
    val objectives: List<String> = emptyList(),
)

@Serializable
data class CatalogTopicLessonsResponse(
    val version: String,
    val topic: CatalogTopic,
    val lessons: List<CatalogLessonSummary> = emptyList(),
)

interface CurriculumApi {
    @GET("catalog/curriculum")
    suspend fun getCurriculum(
        @Header("If-None-Match") ifNoneMatch: String? = null,
    ): Response<CatalogCurriculumResponse>

    @GET("catalog/topics/{topicId}/lessons")
    suspend fun getTopicLessons(
        @Path("topicId") topicId: String,
        @Header("If-None-Match") ifNoneMatch: String? = null,
    ): Response<CatalogTopicLessonsResponse>
}
