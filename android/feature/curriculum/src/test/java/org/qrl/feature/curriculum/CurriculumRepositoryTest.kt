package org.qrl.feature.curriculum

import java.io.IOException
import kotlinx.coroutines.test.runTest
import okhttp3.Headers.Companion.headersOf
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.Response

class CurriculumRepositoryTest {
    @Test
    fun US_008_AC4_cachedBodyIsReturnedOnlyAfterNotModifiedConfirmation() {
        val cache = EtagCache<CatalogCurriculumResponse>()
        val body = CatalogCurriculumResponse(
            version = "v1",
            stages = listOf(CatalogStage(id = "stage-1", titleAr = "المرحلة الأولى")),
        )

        cache.store(body, "\"etag-1\"")
        assertEquals("\"etag-1\"", cache.etag)
        assertSame(body, cache.notModified())

        val emptyCache = EtagCache<CatalogCurriculumResponse>()
        val result = runCatching { emptyCache.notModified() }
        assertTrue(result.exceptionOrNull() is IOException)
    }

    @Test
    fun US_008_AC4_revalidatesWithPreviousEtagAndNeverShowsStaleBodyOnFailure() = runTest {
        val api = FakeCurriculumApi()
        val body = CatalogCurriculumResponse(
            version = "v1",
            stages = listOf(CatalogStage(id = "stage-1", titleAr = "المرحلة الأولى")),
        )
        api.curriculumReplies += Response.success(body, headersOf("ETag", "\"etag-1\""))
        val repository = RemoteCurriculumRepository(api)

        val first = repository.loadCurriculum()
        assertEquals("v1", first.version)
        assertNull(api.curriculumHeaders.first())

        api.curriculumReplies += null
        val failed = runCatching { repository.loadCurriculum() }
        assertTrue(failed.exceptionOrNull() is IOException)
        // The retry sent the cached ETag for revalidation.
        assertEquals("\"etag-1\"", api.curriculumHeaders[1])
    }

    @Test
    fun US_008_AC4_updatedEtagReplacesCachedBody() = runTest {
        val api = FakeCurriculumApi()
        api.curriculumReplies += Response.success(
            CatalogCurriculumResponse(version = "v1", stages = emptyList()),
            headersOf("ETag", "\"etag-1\""),
        )
        api.curriculumReplies += Response.success(
            CatalogCurriculumResponse(version = "v2", stages = emptyList()),
            headersOf("ETag", "\"etag-2\""),
        )
        val repository = RemoteCurriculumRepository(api)

        assertEquals("v1", repository.loadCurriculum().version)
        assertEquals("v2", repository.loadCurriculum().version)
        assertEquals(listOf(null, "\"etag-1\""), api.curriculumHeaders)
    }

    @Test
    fun US_008_AC4_topicLessonsCacheIsSeparatePerTopic() = runTest {
        val api = FakeCurriculumApi()
        api.topicReplies["topic-1"] = ArrayDeque(
            listOf(
                Response.success(
                    topicResponse("topic-1", "الموضوع الأول"),
                    headersOf("ETag", "\"topic-1-etag\""),
                ),
            ),
        )
        api.topicReplies["topic-2"] = ArrayDeque(
            listOf(
                Response.success(
                    topicResponse("topic-2", "الموضوع الثاني"),
                    headersOf("ETag", "\"topic-2-etag\""),
                ),
            ),
        )
        val repository = RemoteCurriculumRepository(api)

        assertEquals("الموضوع الأول", repository.loadTopicLessons("topic-1").topic.titleAr)
        assertEquals("الموضوع الثاني", repository.loadTopicLessons("topic-2").topic.titleAr)
        assertNull(api.topicHeaders["topic-1"]?.first())
        assertNull(api.topicHeaders["topic-2"]?.first())
    }

    private fun topicResponse(topicId: String, titleAr: String) = CatalogTopicLessonsResponse(
        version = "v1",
        topic = CatalogTopic(
            id = topicId,
            titleAr = titleAr,
            stage = CatalogTopicStage(id = "stage-1", titleAr = "المرحلة"),
        ),
        lessons = emptyList(),
    )
}

private class FakeCurriculumApi : CurriculumApi {
    val curriculumReplies = ArrayDeque<Response<CatalogCurriculumResponse>?>()
    val curriculumHeaders = mutableListOf<String?>()
    val topicReplies = mutableMapOf<String, ArrayDeque<Response<CatalogTopicLessonsResponse>>>()
    val topicHeaders = mutableMapOf<String, MutableList<String?>>()

    override suspend fun getCurriculum(
        ifNoneMatch: String?,
    ): Response<CatalogCurriculumResponse> {
        curriculumHeaders += ifNoneMatch
        val next = curriculumReplies.removeFirstOrNull() ?: throw IOException("offline")
        return next
    }

    override suspend fun getTopicLessons(
        topicId: String,
        ifNoneMatch: String?,
    ): Response<CatalogTopicLessonsResponse> {
        topicHeaders.getOrPut(topicId) { mutableListOf() }.add(ifNoneMatch)
        val next = topicReplies[topicId]?.removeFirstOrNull() ?: throw IOException("offline")
        return next
    }
}
