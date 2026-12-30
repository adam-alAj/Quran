package org.qrl.feature.curriculum

import org.qrl.model.LessonAvailability

data class CurriculumTopic(
    val id: String,
    val titleAr: String,
    val position: Int,
    val lessonCount: Int,
)

data class CurriculumStage(
    val id: String,
    val titleAr: String,
    val position: Int,
    val topics: List<CurriculumTopic>,
)

data class LessonListItem(
    val id: String,
    val titleAr: String,
    val position: Int,
    val availability: LessonAvailability = LessonAvailability.Available,
    val objectives: List<String> = emptyList(),
)

data class TopicLessons(
    val topicId: String,
    val topicTitleAr: String,
    val stageTitleAr: String,
    val version: String,
    val lessons: List<LessonListItem>,
)

fun CatalogCurriculumResponse.toUiStages(): List<CurriculumStage> =
    stages.map { stage ->
        CurriculumStage(
            id = stage.id,
            titleAr = stage.titleAr,
            position = stage.position,
            topics = stage.topics.map { topic ->
                CurriculumTopic(
                    id = topic.id,
                    titleAr = topic.titleAr,
                    position = topic.position,
                    lessonCount = topic.lessonCount,
                )
            },
        )
    }

fun CatalogTopicLessonsResponse.toUiLessons(): TopicLessons = TopicLessons(
    topicId = topic.id,
    topicTitleAr = topic.titleAr,
    stageTitleAr = topic.stage.titleAr,
    version = version,
    lessons = lessons.map { lesson ->
        LessonListItem(
            id = lesson.id,
            titleAr = lesson.titleAr,
            position = lesson.position,
            // The catalog only serves published, visible lessons, so every
            // returned entry is currently available. Withdrawn or unavailable
            // entries are represented by LessonAvailability.Unavailable.
            availability = LessonAvailability.Available,
            objectives = lesson.objectives,
        )
    },
)
