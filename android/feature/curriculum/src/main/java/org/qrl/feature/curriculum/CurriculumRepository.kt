package org.qrl.feature.curriculum

import java.io.IOException
import javax.inject.Inject
import javax.inject.Singleton
import retrofit2.HttpException
import retrofit2.Response

interface CurriculumRepository {
    suspend fun loadCurriculum(): CatalogCurriculumResponse

    suspend fun loadTopicLessons(topicId: String): CatalogTopicLessonsResponse
}

/**
 * Holds one response for ETag revalidation. A cached body is returned only
 * after the server confirms it with 304 Not Modified; network failures never
 * display cached metadata as current (US-008-AC4).
 */
internal class EtagCache<T> {
    private var cachedBody: T? = null
    var etag: String? = null
        private set

    fun store(body: T, newEtag: String?): T {
        cachedBody = body
        etag = newEtag
        return body
    }

    fun notModified(): T =
        cachedBody ?: throw IOException("The server returned 304 without a cached body.")
}

@Singleton
class RemoteCurriculumRepository @Inject constructor(
    private val api: CurriculumApi,
) : CurriculumRepository {
    private val curriculumCache = EtagCache<CatalogCurriculumResponse>()
    private val topicCache = mutableMapOf<String, EtagCache<CatalogTopicLessonsResponse>>()

    override suspend fun loadCurriculum(): CatalogCurriculumResponse {
        val cache = curriculumCache
        val response = api.getCurriculum(cache.etag)
        return resolve(response, cache)
    }

    override suspend fun loadTopicLessons(topicId: String): CatalogTopicLessonsResponse {
        val cache = topicCache.getOrPut(topicId) { EtagCache() }
        val response = api.getTopicLessons(topicId, cache.etag)
        return resolve(response, cache)
    }

    private fun <T> resolve(response: Response<T>, cache: EtagCache<T>): T {
        if (response.code() == NOT_MODIFIED) return cache.notModified()
        if (response.isSuccessful) {
            val body = response.body()
                ?: throw IOException("The catalog response had no body.")
            return cache.store(body, response.headers()["ETag"])
        }
        throw HttpException(response)
    }

    private companion object {
        const val NOT_MODIFIED = 304
    }
}

fun Throwable.isOfflineFailure(): Boolean =
    this is IOException || (this is HttpException && code() == SERVICE_UNAVAILABLE)

private const val SERVICE_UNAVAILABLE = 503

fun Throwable.isNotFoundFailure(): Boolean = this is HttpException && code() == NOT_FOUND

private const val NOT_FOUND = 404
