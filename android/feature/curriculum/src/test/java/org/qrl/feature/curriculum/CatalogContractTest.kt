package org.qrl.feature.curriculum

import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.qrl.model.LessonAvailability

class CatalogContractTest {
    private val json = Json { ignoreUnknownKeys = true }

    @Test
    fun curriculumJsonMatchesBackendCatalogContract() {
        val fixture = """
            {
              "version": "catalog-version-1",
              "stages": [
                {
                  "id": "stage-1",
                  "type": "STAGE",
                  "position": 0,
                  "versionId": "stage-version-1",
                  "versionNumber": 1,
                  "titleAr": "المرحلة الأولى",
                  "topics": [
                    {
                      "id": "topic-1",
                      "type": "TOPIC",
                      "position": 3,
                      "versionId": "topic-version-1",
                      "versionNumber": 2,
                      "titleAr": "الموضوع الأول",
                      "lessonCount": 4
                    }
                  ]
                }
              ]
            }
        """.trimIndent()

        val response = json.decodeFromString<CatalogCurriculumResponse>(fixture)
        assertEquals("catalog-version-1", response.version)
        assertEquals(1, response.stages.size)
        val stage = response.stages.first()
        assertEquals("stage-1", stage.id)
        assertEquals("STAGE", stage.type)
        assertEquals(0, stage.position)
        val topic = stage.topics.first()
        assertEquals("topic-1", topic.id)
        assertEquals(3, topic.position)
        assertEquals(4, topic.lessonCount)

        // Order is preserved exactly as the server returned it.
        val ui = response.toUiStages()
        assertEquals(listOf("stage-1"), ui.map { it.id })
        assertEquals(listOf("topic-1"), ui.first().topics.map { it.id })
    }

    @Test
    fun topicLessonsJsonMatchesBackendCatalogContractAndMapsAvailability() {
        val fixture = """
            {
              "version": "lessons-version-1",
              "topic": {
                "id": "topic-1",
                "type": "TOPIC",
                "position": 1,
                "versionId": "topic-version-1",
                "titleAr": "الموضوع الأول",
                "stage": {
                  "id": "stage-1",
                  "versionId": "stage-version-1",
                  "titleAr": "المرحلة الأولى"
                }
              },
              "lessons": [
                {
                  "id": "lesson-1",
                  "type": "LESSON",
                  "position": 2,
                  "versionId": "lesson-version-1",
                  "versionNumber": 1,
                  "titleAr": "الدرس الأول",
                  "objectives": ["هدف تجريبي"]
                }
              ]
            }
        """.trimIndent()

        val response = json.decodeFromString<CatalogTopicLessonsResponse>(fixture)
        val ui = response.toUiLessons()
        assertEquals("topic-1", ui.topicId)
        assertEquals("الموضوع الأول", ui.topicTitleAr)
        assertEquals("المرحلة الأولى", ui.stageTitleAr)
        assertEquals(1, ui.lessons.size)
        val lesson = ui.lessons.first()
        assertEquals("lesson-1", lesson.id)
        assertEquals("الدرس الأول", lesson.titleAr)
        assertEquals(2, lesson.position)
        assertEquals(listOf("هدف تجريبي"), lesson.objectives)
        assertTrue(lesson.availability is LessonAvailability.Available)
    }

    @Test
    fun serverOrderIsPreservedEvenWhenTitlesAreNotAlphabetical() {
        val response = CatalogCurriculumResponse(
            version = "v1",
            stages = listOf(
                CatalogStage(id = "z", titleAr = "ي", position = 0),
                CatalogStage(id = "a", titleAr = "أ", position = 1),
            ),
        )

        assertEquals(listOf("z", "a"), response.toUiStages().map { it.id })
    }
}
