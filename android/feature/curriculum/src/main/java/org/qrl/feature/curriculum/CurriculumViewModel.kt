package org.qrl.feature.curriculum

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import java.io.IOException
import javax.inject.Inject
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.SerializationException
import org.qrl.model.UiState
import retrofit2.HttpException

data class CurriculumUiState(
    val stages: UiState<List<CurriculumStage>> = UiState.Loading,
    val selectedStageId: String? = null,
    val selectedTopicId: String? = null,
    val lessons: UiState<TopicLessons> = UiState.Loading,
)

@HiltViewModel
class CurriculumViewModel @Inject constructor(
    private val repository: CurriculumRepository,
) : ViewModel() {
    private val mutableState = MutableStateFlow(CurriculumUiState())
    val state: StateFlow<CurriculumUiState> = mutableState.asStateFlow()

    init {
        loadCurriculum()
    }

    fun loadCurriculum() {
        viewModelScope.launch {
            mutableState.update {
                it.copy(
                    stages = UiState.Loading,
                    selectedStageId = null,
                    selectedTopicId = null,
                    lessons = UiState.Loading,
                )
            }
            try {
                val stages = repository.loadCurriculum().toUiStages()
                mutableState.update {
                    it.copy(
                        stages = if (stages.isEmpty()) UiState.Empty else UiState.Content(stages),
                    )
                }
            } catch (error: CancellationException) {
                throw error
            } catch (error: IOException) {
                mutableState.update { it.copy(stages = error.toCatalogState()) }
            } catch (error: HttpException) {
                mutableState.update { it.copy(stages = error.toCatalogState()) }
            } catch (error: SerializationException) {
                mutableState.update { it.copy(stages = error.toCatalogState()) }
            }
        }
    }

    fun selectStage(stageId: String) {
        mutableState.update { current ->
            val stages = current.stages
            val exists = stages is UiState.Content &&
                stages.value.any { stage -> stage.id == stageId }
            if (exists) current.copy(selectedStageId = stageId) else current
        }
    }

    fun loadTopicLessons(topicId: String) {
        viewModelScope.launch {
            mutableState.update {
                it.copy(selectedTopicId = topicId, lessons = UiState.Loading)
            }
            try {
                val lessons = repository.loadTopicLessons(topicId).toUiLessons()
                mutableState.update {
                    it.copy(
                        lessons = if (lessons.lessons.isEmpty()) {
                            UiState.Empty
                        } else {
                            UiState.Content(lessons)
                        },
                    )
                }
            } catch (error: CancellationException) {
                throw error
            } catch (error: IOException) {
                mutableState.update { it.copy(lessons = error.toCatalogState()) }
            } catch (error: HttpException) {
                mutableState.update { it.copy(lessons = error.toCatalogState()) }
            } catch (error: SerializationException) {
                mutableState.update { it.copy(lessons = error.toCatalogState()) }
            }
        }
    }

    fun retryTopicLessons() {
        val topicId = state.value.selectedTopicId ?: return
        loadTopicLessons(topicId)
    }

    private fun Throwable.toCatalogState(): UiState<Nothing> = when {
        this is SerializationException -> UiState.Error()
        isNotFoundFailure() -> UiState.Error()
        isOfflineFailure() -> UiState.Offline
        else -> UiState.Error()
    }
}
