package org.qrl.app

import org.junit.Assert.assertEquals
import org.junit.Test

class LearnerRoutesTest {
    @Test
    fun US_008_AC3_lessonRouteUsesIdPattern() {
        assertEquals("lesson/{lessonId}", LearnerRoutes.LESSON)
        assertEquals("lesson/lesson-1", LearnerRoutes.lesson("lesson-1"))
    }

    @Test
    fun curriculumRoutesUseStablePatterns() {
        assertEquals("curriculum", LearnerRoutes.CURRICULUM)
        assertEquals("curriculum/stage/stage-1", LearnerRoutes.stageTopics("stage-1"))
        assertEquals("curriculum/topic/topic-1", LearnerRoutes.topicLessons("topic-1"))
    }
}
