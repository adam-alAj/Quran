package org.qrl.feature.curriculum

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.qrl.designsystem.StateMessages
import org.qrl.designsystem.StatePanel
import org.qrl.designsystem.isolateBidi
import org.qrl.model.LessonAvailability
import org.qrl.model.UiState
import org.qrl.model.UnavailableReason

@Composable
fun TopicLessonsRoute(
    topicId: String,
    viewModel: CurriculumViewModel = hiltViewModel(),
    onBack: () -> Unit,
    onOpenLesson: (String) -> Unit,
) {
    LaunchedEffect(topicId) {
        viewModel.loadTopicLessons(topicId)
    }
    val state = viewModel.state.collectAsStateWithLifecycle().value
    TopicLessonsScreen(
        state = state.lessons,
        onRetry = { viewModel.loadTopicLessons(topicId) },
        onBack = onBack,
        onOpenLesson = onOpenLesson,
    )
}

@Composable
fun TopicLessonsScreen(
    state: UiState<TopicLessons>,
    onRetry: () -> Unit,
    onBack: () -> Unit,
    onOpenLesson: (String) -> Unit,
) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp)
                .testTag("topic-lessons-screen"),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            BackButton(onBack)
            Text(
                stringResource(R.string.topic_lessons_title),
                style = MaterialTheme.typography.headlineMedium,
            )
            RiwayahLabel(tag = "lessons-riwayah")
            if (state is UiState.Content) {
                Text(
                    state.value.topicTitleAr,
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.testTag("lessons-topic-title"),
                )
                Text(
                    state.value.stageTitleAr,
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    stringResource(
                        R.string.topic_lessons_count,
                        isolateBidi(state.value.lessons.size.toString()),
                    ),
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.testTag("lessons-count"),
                )
            }
            StatePanel(
                state = state,
                onRetry = onRetry,
                messages = StateMessages(
                    loading = R.string.topic_lessons_loading,
                    empty = R.string.topic_lessons_empty,
                    offline = R.string.topic_lessons_offline,
                    error = R.string.topic_lessons_error,
                ),
            ) { data ->
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    data.lessons.forEach { lesson ->
                        LessonRow(lesson = lesson, onOpenLesson = onOpenLesson)
                    }
                }
            }
        }
    }
}

@Composable
private fun LessonRow(lesson: LessonListItem, onOpenLesson: (String) -> Unit) {
    val available = lesson.availability is LessonAvailability.Available
    val rowModifier = if (available) {
        Modifier.clickable { onOpenLesson(lesson.id) }
    } else {
        Modifier
    }
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .then(rowModifier)
            .testTag("lesson-row-${lesson.id}"),
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surfaceVariant,
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                lesson.titleAr,
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.testTag("lesson-title-${lesson.id}"),
            )
            when (val availability = lesson.availability) {
                LessonAvailability.Available -> Text(
                    stringResource(R.string.lesson_available),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.testTag("lesson-available-${lesson.id}"),
                )
                is LessonAvailability.Unavailable -> Text(
                    unavailableReasonText(availability.reason),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.error,
                    modifier = Modifier.testTag("lesson-unavailable-${lesson.id}"),
                )
            }
        }
    }
}

@Composable
private fun unavailableReasonText(reason: UnavailableReason): String = when (reason) {
    UnavailableReason.WITHDRAWN -> stringResource(R.string.lesson_unavailable_withdrawn)
    UnavailableReason.UNAVAILABLE -> stringResource(R.string.lesson_unavailable_general)
    UnavailableReason.REQUIRES_CONNECTION -> stringResource(R.string.lesson_unavailable_offline)
}
