package org.qrl.app

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.qrl.designsystem.QrlTheme
import org.qrl.feature.curriculum.CurriculumActions
import org.qrl.feature.curriculum.CurriculumScreen
import org.qrl.feature.curriculum.CurriculumStage
import org.qrl.feature.curriculum.CurriculumTopic
import org.qrl.feature.curriculum.LessonListItem
import org.qrl.feature.curriculum.StageTopicsActions
import org.qrl.feature.curriculum.StageTopicsScreen
import org.qrl.feature.curriculum.TopicLessons
import org.qrl.feature.curriculum.TopicLessonsScreen
import org.qrl.model.LessonAvailability
import org.qrl.model.UiState
import org.qrl.model.UnavailableReason

@RunWith(AndroidJUnit4::class)
class CurriculumScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    private val stageA = CurriculumStage(
        id = "stage-a",
        titleAr = "أساسيات الحروف",
        position = 0,
        topics = listOf(
            CurriculumTopic(id = "topic-a", titleAr = "الحروف العربية", position = 0, lessonCount = 2),
        ),
    )
    private val stageB = CurriculumStage(
        id = "stage-b",
        titleAr = "أحكام التجويد",
        position = 1,
        topics = listOf(
            CurriculumTopic(id = "topic-b", titleAr = "النون الساكنة", position = 0, lessonCount = 1),
        ),
    )

    private fun setRtlContent(content: @androidx.compose.runtime.Composable () -> Unit) {
        composeRule.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                QrlTheme { content() }
            }
        }
    }

    @Test
    fun US_007_AC1_US_009_AC1_US_009_AC2_US_010_AC1_US_010_AC3_US_064_AC1_curriculumShowsOrderedStagesInRtlWithRiwajah() {
        var selectedStage: String? = null
        setRtlContent {
            CurriculumScreen(
                stages = UiState.Content(listOf(stageA, stageB)),
                actions = CurriculumActions(onStageSelected = { selectedStage = it }),
            )
        }

        composeRule.onNodeWithTag("curriculum-riwayah")
            .assertTextEquals("رواية حفص عن عاصم")
            .assertIsDisplayed()
        composeRule.onNodeWithTag("curriculum-riwayah-note")
            .assertTextContains("الروايات الأخرى خارج نطاق الإصدار الأول", substring = true)
            .assertIsDisplayed()
        composeRule.onNodeWithTag("stage-stage-a").assertIsDisplayed()
        composeRule.onNodeWithTag("stage-stage-b").performScrollTo().assertIsDisplayed()

        val topA = composeRule.onNodeWithTag("stage-stage-a").fetchSemanticsNode().boundsInRoot.top
        val topB = composeRule.onNodeWithTag("stage-stage-b").fetchSemanticsNode().boundsInRoot.top
        assertTrue("Stage A must appear before Stage B", topA < topB)

        val layouts = textLayouts("stage-title-stage-a")
        assertTrue("Arabic title must lay out right-to-left", layouts.isNotEmpty())
        assertEquals(LayoutDirection.Rtl, layouts.first().layoutInput.layoutDirection)

        composeRule.onNodeWithTag("stage-stage-a").performClick()
        composeRule.runOnIdle { assertEquals("stage-a", selectedStage) }
    }

    @Test
    fun US_007_AC2_stageTopicsShowOnlyTopicsOfTheSelectedStage() {
        var selectedTopic: String? = null
        setRtlContent {
            StageTopicsScreen(
                stage = stageA,
                actions = StageTopicsActions(onTopicSelected = { selectedTopic = it }),
            )
        }

        composeRule.onNodeWithTag("stage-topics-stage-title").assertTextEquals("أساسيات الحروف")
        composeRule.onNodeWithTag("topic-topic-a").assertIsDisplayed()
        composeRule.onNodeWithTag("topic-topic-b").assertDoesNotExist()
        composeRule.onNodeWithText("النون الساكنة").assertDoesNotExist()
        composeRule.onNodeWithTag("stage-topics-riwayah").assertTextEquals("رواية حفص عن عاصم")
        composeRule.onNodeWithTag("topic-topic-a").performClick()
        composeRule.runOnIdle { assertEquals("topic-a", selectedTopic) }
    }

    @Test
    fun US_007_AC3_emptyPublishedCatalogShowsExplanatoryEmptyStateNotAnError() {
        var retried = false
        setRtlContent {
            CurriculumScreen(
                stages = UiState.Empty,
                actions = CurriculumActions(onRetry = { retried = true }),
            )
        }

        composeRule.onNodeWithTag("state-empty")
            .assertIsDisplayed()
            .assertTextContains("لا يوجد محتوى منشور متاح الآن", substring = true)
        composeRule.onNodeWithTag("state-error").assertDoesNotExist()
        composeRule.onNodeWithTag("state-retry").assertDoesNotExist()
        assertFalse(retried)
    }

    @Test
    fun US_007_AC4_offlineWithoutDownloadsExplainsConnectionRequirementAndRetries() {
        var retried = false
        setRtlContent {
            CurriculumScreen(
                stages = UiState.Offline,
                actions = CurriculumActions(onRetry = { retried = true }),
            )
        }

        composeRule.onNodeWithTag("state-offline")
            .assertIsDisplayed()
            .assertTextContains("يتطلب عرض المحتوى المنشور اتصالاً بالإنترنت", substring = true)
        composeRule.onNodeWithTag("state-retry").performClick()
        composeRule.runOnIdle { assertTrue(retried) }
    }

    @Test
    fun US_008_AC1_US_008_AC2_US_010_AC1_US_064_AC2_lessonListShowsStatusAndUnavailableCannotOpen() {
        var openedLesson: String? = null
        val lessons = TopicLessons(
            topicId = "topic-a",
            topicTitleAr = "الحروف العربية",
            stageTitleAr = "أساسيات الحروف",
            version = "v1",
            lessons = listOf(
                LessonListItem(
                    id = "lesson-1",
                    titleAr = "الدرس الأول",
                    position = 0,
                    availability = LessonAvailability.Available,
                ),
                LessonListItem(
                    id = "lesson-2",
                    titleAr = "الدرس الثاني",
                    position = 1,
                    availability = LessonAvailability.Unavailable(UnavailableReason.WITHDRAWN),
                ),
            ),
        )
        setRtlContent {
            TopicLessonsScreen(
                state = UiState.Content(lessons),
                onRetry = {},
                onBack = {},
                onOpenLesson = { openedLesson = it },
            )
        }

        composeRule.onNodeWithTag("lessons-riwayah").assertTextEquals("رواية حفص عن عاصم")
        composeRule.onNodeWithTag("lessons-count")
            .assertTextEquals("عدد الدروس: \u20682\u2069")
        composeRule.onNodeWithTag("lesson-title-lesson-1", useUnmergedTree = true).assertTextEquals("الدرس الأول")
        composeRule.onNodeWithTag("lesson-available-lesson-1", useUnmergedTree = true).assertTextEquals("متاح")
        composeRule.onNodeWithTag("lesson-title-lesson-2", useUnmergedTree = true).assertTextEquals("الدرس الثاني")
        composeRule.onNodeWithTag("lesson-unavailable-lesson-2", useUnmergedTree = true)
            .assertTextContains("غير متاح", substring = true)
            .assertTextContains("أُزيل هذا الدرس", substring = true)
        composeRule.onNodeWithTag("lesson-row-lesson-2").assertHasNoClickAction()

        composeRule.onNodeWithTag("lesson-row-lesson-1").performClick()
        composeRule.runOnIdle { assertEquals("lesson-1", openedLesson) }

        composeRule.onNodeWithTag("lesson-row-lesson-2").performTouchInput { click() }
        composeRule.runOnIdle { assertEquals("lesson-1", openedLesson) }
    }

    @Test
    fun US_008_AC2_unavailableLessonShowsReasonWithoutRestrictedContent() {
        var openedLesson: String? = null
        val lessons = TopicLessons(
            topicId = "topic-a",
            topicTitleAr = "الحروف العربية",
            stageTitleAr = "أساسيات الحروف",
            version = "v1",
            lessons = listOf(
                LessonListItem(
                    id = "lesson-2",
                    titleAr = "الدرس الثاني",
                    position = 0,
                    availability = LessonAvailability.Unavailable(
                        UnavailableReason.REQUIRES_CONNECTION,
                    ),
                    objectives = emptyList(),
                ),
            ),
        )
        setRtlContent {
            TopicLessonsScreen(
                state = UiState.Content(lessons),
                onRetry = {},
                onBack = {},
                onOpenLesson = { openedLesson = it },
            )
        }

        composeRule.onNodeWithTag("lesson-unavailable-lesson-2", useUnmergedTree = true)
            .assertIsDisplayed()
            .assertTextContains("يلزم الاتصال", substring = true)
        composeRule.onNodeWithTag("lesson-row-lesson-2")
            .assertHasNoClickAction()
            .performTouchInput { click() }
        composeRule.runOnIdle { assertNull(openedLesson) }
    }

    @Test
    fun US_008_AC4_lessonLoadFailureShowsRetryAndNoStaleLessons() {
        var retried = false
        setRtlContent {
            TopicLessonsScreen(
                state = UiState.Error(),
                onRetry = { retried = true },
                onBack = {},
                onOpenLesson = {},
            )
        }

        composeRule.onNodeWithTag("state-error")
            .assertIsDisplayed()
            .assertTextContains("تعذّر تحميل الدروس", substring = true)
        composeRule.onNodeWithTag("lessons-topic-title").assertDoesNotExist()
        composeRule.onNodeWithTag("lesson-row-lesson-1").assertDoesNotExist()
        composeRule.onNodeWithTag("state-retry").assertHasClickAction().performClick()
        composeRule.runOnIdle { assertTrue(retried) }
    }

    @Test
    fun US_064_AC3_curriculumRemainsLegibleAndUnclippedAtTwiceFontSize() {
        composeRule.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(
                LocalLayoutDirection provides LayoutDirection.Rtl,
                LocalDensity provides Density(density.density, 2f),
            ) {
                QrlTheme {
                    CurriculumScreen(stages = UiState.Content(listOf(stageA, stageB)))
                }
            }
        }

        composeRule.onNodeWithTag("stage-stage-a").assertIsDisplayed()
        composeRule.onNodeWithTag("stage-stage-b").performScrollTo().assertIsDisplayed()
        composeRule.onNodeWithTag("curriculum-riwayah-note").performScrollTo().assertIsDisplayed()
        assertNotClipped("stage-title-stage-a")
        assertNotClipped("curriculum-riwayah")
    }

    @Test
    fun US_064_AC3_lessonListRemainsLegibleAndUnclippedAtTwiceFontSize() {
        val lessons = TopicLessons(
            topicId = "topic-a",
            topicTitleAr = "الحروف العربية",
            stageTitleAr = "أساسيات الحروف",
            version = "v1",
            lessons = listOf(
                LessonListItem(
                    id = "lesson-1",
                    titleAr = "الدرس الأول: مخارج الحروف وصفاتها",
                    position = 0,
                    availability = LessonAvailability.Available,
                ),
                LessonListItem(
                    id = "lesson-2",
                    titleAr = "الدرس الثاني",
                    position = 1,
                    availability = LessonAvailability.Unavailable(UnavailableReason.WITHDRAWN),
                ),
            ),
        )
        composeRule.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(
                LocalLayoutDirection provides LayoutDirection.Rtl,
                LocalDensity provides Density(density.density, 2f),
            ) {
                QrlTheme {
                    TopicLessonsScreen(
                        state = UiState.Content(lessons),
                        onRetry = {},
                        onBack = {},
                        onOpenLesson = {},
                    )
                }
            }
        }

        composeRule.onNodeWithTag("lesson-row-lesson-1").performScrollTo().assertIsDisplayed()
        composeRule.onNodeWithTag("lesson-row-lesson-2").performScrollTo().assertIsDisplayed()
        assertNotClipped("lesson-title-lesson-1")
        assertNotClipped("lesson-unavailable-lesson-2")
    }

    private fun assertNotClipped(tag: String) {
        val layouts = textLayouts(tag)
        assertTrue("$tag has no text layout", layouts.isNotEmpty())
        val layout = layouts.first()
        assertFalse(
            "$tag height is clipped: lines=${layout.lineCount} size=${layout.size} " +
                "paragraph=${layout.multiParagraph.width}x${layout.multiParagraph.height}",
            layout.didOverflowHeight,
        )
        val maxWidth = layout.layoutInput.constraints.maxWidth
        for (line in 0 until layout.lineCount) {
            assertFalse("$tag line $line is ellipsized", layout.isLineEllipsized(line))
            val lineWidth = layout.getLineRight(line) - layout.getLineLeft(line)
            assertTrue(
                "$tag line $line width $lineWidth exceeds $maxWidth",
                lineWidth <= maxWidth + 1f,
            )
        }
    }

    private fun textLayouts(tag: String): List<TextLayoutResult> {
        val results = mutableListOf<TextLayoutResult>()
        val action = composeRule.onNodeWithTag(tag, useUnmergedTree = true)
            .fetchSemanticsNode()
            .config[SemanticsActions.GetTextLayoutResult]
        action.action?.invoke(results)
        return results
    }
}
