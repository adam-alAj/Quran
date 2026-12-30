package org.qrl.feature.curriculum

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
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.qrl.designsystem.StateMessages
import org.qrl.designsystem.StatePanel
import org.qrl.designsystem.isolateBidi
import org.qrl.model.UiState

@Composable
fun CurriculumRoute(
    viewModel: CurriculumViewModel = hiltViewModel(),
    onStageSelected: (String) -> Unit,
) {
    val state = viewModel.state.collectAsStateWithLifecycle().value
    CurriculumScreen(
        stages = state.stages,
        actions = CurriculumActions(
            onRetry = viewModel::loadCurriculum,
            onStageSelected = { stageId ->
                viewModel.selectStage(stageId)
                onStageSelected(stageId)
            },
        ),
    )
}

data class CurriculumActions(
    val onRetry: () -> Unit = {},
    val onStageSelected: (String) -> Unit = {},
)

@Composable
fun CurriculumScreen(
    stages: UiState<List<CurriculumStage>>,
    actions: CurriculumActions = CurriculumActions(),
) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp)
                .testTag("curriculum-screen"),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text(
                stringResource(R.string.curriculum_home_title),
                style = MaterialTheme.typography.headlineMedium,
            )
            Text(
                stringResource(R.string.curriculum_home_description),
                style = MaterialTheme.typography.bodyLarge,
            )
            RiwayahLabel(tag = "curriculum-riwayah")
            StatePanel(
                state = stages,
                onRetry = actions.onRetry,
                messages = StateMessages(
                    loading = R.string.curriculum_loading,
                    empty = R.string.curriculum_empty,
                    offline = R.string.curriculum_offline,
                    error = R.string.curriculum_error,
                ),
            ) { stageList ->
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    stageList.forEach { stage ->
                        StageRow(stage = stage) { actions.onStageSelected(stage.id) }
                    }
                }
            }
        }
    }
}

@Composable
private fun StageRow(stage: CurriculumStage, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("stage-${stage.id}"),
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surfaceVariant,
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                stage.titleAr,
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.testTag("stage-title-${stage.id}"),
            )
            Text(
                stringResource(
                    R.string.curriculum_topics_count,
                    isolateBidi(stage.topics.size.toString()),
                ),
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.testTag("stage-topics-count-${stage.id}"),
            )
        }
    }
}

@Composable
fun StageTopicsRoute(
    stageId: String,
    viewModel: CurriculumViewModel = hiltViewModel(),
    onBack: () -> Unit,
    onTopicSelected: (String) -> Unit,
) {
    val state = viewModel.state.collectAsStateWithLifecycle().value
    val stages = state.stages
    val stage = (stages as? UiState.Content)?.value?.firstOrNull { it.id == stageId }
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp)
                .testTag("stage-topics-screen"),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            BackButton(onBack)
            when {
                stage != null -> StageTopicsScreen(
                    stage = stage,
                    actions = StageTopicsActions(
                        onBack = onBack,
                        onTopicSelected = { topicId ->
                            viewModel.loadTopicLessons(topicId)
                            onTopicSelected(topicId)
                        },
                    ),
                    showBackButton = false,
                )
                stages is UiState.Content -> Text(
                    stringResource(R.string.stage_missing),
                    modifier = Modifier.testTag("stage-missing"),
                )
                else -> StatePanel(
                    state = stages,
                    onRetry = viewModel::loadCurriculum,
                    messages = StateMessages(
                        loading = R.string.curriculum_loading,
                        offline = R.string.curriculum_offline,
                        error = R.string.curriculum_error,
                    ),
                )
            }
        }
    }
}

data class StageTopicsActions(
    val onBack: () -> Unit = {},
    val onTopicSelected: (String) -> Unit = {},
)

@Composable
fun StageTopicsScreen(
    stage: CurriculumStage,
    actions: StageTopicsActions = StageTopicsActions(),
    showBackButton: Boolean = true,
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (showBackButton) BackButton(actions.onBack)
        Text(
            stringResource(R.string.stage_topics_title),
            style = MaterialTheme.typography.headlineSmall,
        )
        Text(
            stage.titleAr,
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.testTag("stage-topics-stage-title"),
        )
        RiwayahLabel(tag = "stage-topics-riwayah")
        if (stage.topics.isEmpty()) {
            Text(
                stringResource(R.string.stage_topics_empty),
                modifier = Modifier.testTag("stage-topics-empty"),
            )
        } else {
            stage.topics.forEach { topic ->
                Surface(
                    onClick = { actions.onTopicSelected(topic.id) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("topic-${topic.id}"),
                    shape = MaterialTheme.shapes.medium,
                    color = MaterialTheme.colorScheme.surfaceVariant,
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            topic.titleAr,
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.testTag("topic-title-${topic.id}"),
                        )
                        Text(
                            stringResource(
                                R.string.topic_lessons_count,
                                isolateBidi(topic.lessonCount.toString()),
                            ),
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
            }
        }
    }
}
