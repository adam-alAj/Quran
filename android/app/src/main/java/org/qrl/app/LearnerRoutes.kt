package org.qrl.app

object LearnerRoutes {
    const val CURRICULUM = "curriculum"
    const val STAGE_TOPICS = "curriculum/stage/{stageId}"
    const val TOPIC_LESSONS = "curriculum/topic/{topicId}"
    const val LESSON = "lesson/{lessonId}"

    fun stageTopics(stageId: String): String = "curriculum/stage/$stageId"

    fun topicLessons(topicId: String): String = "curriculum/topic/$topicId"

    fun lesson(lessonId: String): String = "lesson/$lessonId"
}
