package org.qrl.designsystem

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import org.qrl.model.UiState

@Composable
fun <T> StatePanel(
    state: UiState<T>,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable (T) -> Unit = {},
) {
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        when (state) {
            UiState.Loading -> {
                CircularProgressIndicator()
                Text(stringResource(R.string.state_loading), style = MaterialTheme.typography.bodyLarge)
            }
            UiState.Empty -> Text(stringResource(R.string.state_empty), style = MaterialTheme.typography.bodyLarge)
            UiState.Offline -> {
                Text(stringResource(R.string.state_offline), style = MaterialTheme.typography.bodyLarge)
                Button(onClick = onRetry) { Text(stringResource(R.string.state_retry)) }
            }
            is UiState.Error -> {
                Text(state.message ?: stringResource(R.string.state_error), style = MaterialTheme.typography.bodyLarge)
                Button(onClick = onRetry) { Text(stringResource(R.string.state_retry)) }
            }
            is UiState.Content -> content(state.value)
        }
    }
}
