package org.qrl.feature.curriculum

import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.qrl.model.LessonAvailability
import org.qrl.model.UiState
import retrofit2.HttpException
import retrofit2.Response

@OptIn(ExperimentalCoroutinesApi::class)
class CurriculumViewModelTest {
    private val dispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        Dispatchers.setMain(dispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun US_007_AC1_US_009_AC2_stagesKeepServerOrderAndAreNotSortedByTitle() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            curriculum = curriculumResponse(
                stage(id = "stage-2", titleAr = "أحكام التجويد", position = 1),
                stage(id = "stage-1", titleAr = "أساسيات الحروف", position = 0),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()

        val stages = (viewModel.state.value.stages as UiState.Content).value
        assertEquals(listOf("stage-2", "stage-1"), stages.map { it.id })
        assertEquals(listOf(1, 0), stages.map { it.position })
    }

    @Test
    fun US_007_AC3_emptyPublishedCatalogIsAnExplanatoryEmptyStateNotAnError() = runTest(dispatcher) {
        val viewModel = CurriculumViewModel(FakeCurriculumRepository(curriculum = curriculumResponse()))
        advanceUntilIdle()

        assertEquals(UiState.Empty, viewModel.state.value.stages)
    }

    @Test
    fun US_007_AC4_offlineWithNoDownloadedCurriculumIsOfflineState() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(curriculumError = IOException("offline"))
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()

        assertEquals(UiState.Offline, viewModel.state.value.stages)
    }

    @Test
    fun US_007_AC4_serviceUnavailableFromServerIsOfflineState() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            curriculumError = HttpException(
                Response.error<CatalogCurriculumResponse>(
                    503,
                    "".toResponseBody("application/json".toMediaType()),
                ),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()

        assertEquals(UiState.Offline, viewModel.state.value.stages)
    }

    @Test
    fun US_009_AC3_noPublishedApprovedOrderShowsEmptyStateInsteadOfInventedOrder() = runTest(dispatcher) {
        val viewModel = CurriculumViewModel(FakeCurriculumRepository(curriculum = curriculumResponse()))
        advanceUntilIdle()

        val state = viewModel.state.value
        assertEquals(UiState.Empty, state.stages)
        assertTrue(state.stages !is UiState.Content)
    }

    @Test
    fun US_007_AC2_selectingAStageRecordsOnlyThatStage() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            curriculum = curriculumResponse(
                stage(
                    id = "stage-1",
                    titleAr = "أساسيات الحروف",
                    position = 0,
                    topics = listOf(
                        CatalogTopicSummary(id = "topic-1a", titleAr = "الحروف", position = 0, lessonCount = 2),
                    ),
                ),
                stage(
                    id = "stage-2",
                    titleAr = "أحكام التجويد",
                    position = 1,
                    topics = listOf(
                        CatalogTopicSummary(id = "topic-2a", titleAr = "النون الساكنة", position = 0, lessonCount = 1),
                    ),
                ),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()

        viewModel.selectStage("stage-2")
        assertEquals("stage-2", viewModel.state.value.selectedStageId)

        viewModel.selectStage("missing-stage")
        assertEquals("stage-2", viewModel.state.value.selectedStageId)
    }

    @Test
    fun US_007_AC2_stageTopicsContainOnlyTopicsBelongingToThatStage() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            curriculum = curriculumResponse(
                stage(
                    id = "stage-1",
                    titleAr = "أساسيات الحروف",
                    position = 0,
                    topics = listOf(
                        CatalogTopicSummary(id = "topic-1a", titleAr = "الحروف", position = 0, lessonCount = 2),
                    ),
                ),
                stage(
                    id = "stage-2",
                    titleAr = "أحكام التجويد",
                    position = 1,
                    topics = listOf(
                        CatalogTopicSummary(id = "topic-2a", titleAr = "النون الساكنة", position = 0, lessonCount = 1),
                    ),
                ),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()
        val stages = (viewModel.state.value.stages as UiState.Content).value
        val firstStage = stages.first { it.id == "stage-1" }

        assertEquals(listOf("topic-1a"), firstStage.topics.map { it.id })
    }

    @Test
    fun US_008_AC1_topicLessonsIncludeTitleAndAvailabilityInServerOrder() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            topicLessons = topicLessonsResponse(
                lesson(id = "lesson-2", titleAr = "الدرس الثاني", position = 1),
                lesson(id = "lesson-1", titleAr = "الدرس الأول", position = 0),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()
        viewModel.loadTopicLessons("topic-1")
        advanceUntilIdle()

        val data = (viewModel.state.value.lessons as UiState.Content).value
        assertEquals(listOf("lesson-2", "lesson-1"), data.lessons.map { it.id })
        assertEquals(listOf("الدرس الثاني", "الدرس الأول"), data.lessons.map { it.titleAr })
        assertTrue(data.lessons.all { it.availability is LessonAvailability.Available })
    }

    @Test
    fun US_008_AC4_failedReloadClearsStaleLessonsAndRetryShowsFreshContent() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            topicLessons = topicLessonsResponse(
                lesson(id = "lesson-1", titleAr = "الدرس الأول", position = 0),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()
        viewModel.loadTopicLessons("topic-1")
        advanceUntilIdle()
        assertTrue(viewModel.state.value.lessons is UiState.Content)

        repository.topicLessonsError = IOException("offline")
        viewModel.loadTopicLessons("topic-1")
        advanceUntilIdle()
        val failed = viewModel.state.value.lessons
        assertEquals(UiState.Offline, failed)
        assertTrue(failed !is UiState.Content)

        repository.topicLessonsError = null
        repository.topicLessons = topicLessonsResponse(
            lesson(id = "lesson-2", titleAr = "الدرس المحدّث", position = 0),
        )
        viewModel.retryTopicLessons()
        advanceUntilIdle()
        val retried = (viewModel.state.value.lessons as UiState.Content).value
        assertEquals(listOf("lesson-2"), retried.lessons.map { it.id })
    }

    @Test
    fun US_008_AC1_emptyLessonListIsEmptyState() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(topicLessons = topicLessonsResponse())
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()
        viewModel.loadTopicLessons("topic-1")
        advanceUntilIdle()

        assertEquals(UiState.Empty, viewModel.state.value.lessons)
    }

    @Test
    fun US_008_AC4_missingOrForbiddenTopicIsErrorState() = runTest(dispatcher) {
        val repository = FakeCurriculumRepository(
            topicLessonsError = HttpException(
                Response.error<CatalogCurriculumResponse>(
                    404,
                    "".toResponseBody("application/json".toMediaType()),
                ),
            ),
        )
        val viewModel = CurriculumViewModel(repository)
        advanceUntilIdle()
        viewModel.loadTopicLessons("topic-1")
        advanceUntilIdle()

        assertTrue(viewModel.state.value.lessons is UiState.Error)
        assertNull(viewModel.state.value.lessons as? UiState.Content)
    }

    private class FakeCurriculumRepository(
        var curriculum: CatalogCurriculumResponse = curriculumResponse(),
        var curriculumError: Exception? = null,
        var topicLessons: CatalogTopicLessonsResponse = topicLessonsResponse(),
        var topicLessonsError: Exception? = null,
    ) : CurriculumRepository {
        override suspend fun loadCurriculum(): CatalogCurriculumResponse {
            curriculumError?.let { throw it }
            return curriculum
        }

        override suspend fun loadTopicLessons(topicId: String): CatalogTopicLessonsResponse {
            topicLessonsError?.let { throw it }
            return topicLessons
        }
    }
}

private fun stage(
    id: String,
    titleAr: String,
    position: Int,
    topics: List<CatalogTopicSummary> = emptyList(),
) = CatalogStage(
    id = id,
    position = position,
    versionId = "version-$id",
    titleAr = titleAr,
    topics = topics,
)

private fun curriculumResponse(vararg stages: CatalogStage) =
    CatalogCurriculumResponse(version = "curriculum-version", stages = stages.toList())

private fun lesson(id: String, titleAr: String, position: Int) = CatalogLessonSummary(
    id = id,
    position = position,
    versionId = "version-$id",
    titleAr = titleAr,
)

private fun topicLessonsResponse(vararg lessons: CatalogLessonSummary) =
    CatalogTopicLessonsResponse(
        version = "lessons-version",
        topic = CatalogTopic(
            id = "topic-1",
            titleAr = "الموضوع",
            stage = CatalogTopicStage(id = "stage-1", titleAr = "المرحلة"),
        ),
        lessons = lessons.toList(),
    )
