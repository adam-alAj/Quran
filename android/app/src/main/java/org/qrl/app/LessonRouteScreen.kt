package org.qrl.app

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp

@Composable
fun LessonRouteScreen(lessonId: String, onBack: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp)
                .testTag("lesson-route-$lessonId"),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            TextButton(onClick = onBack, modifier = Modifier.testTag("lesson-back")) {
                Text(stringResource(R.string.curriculum_back))
            }
            Text(
                stringResource(R.string.lesson_route_title),
                style = MaterialTheme.typography.headlineMedium,
            )
            Text(
                stringResource(org.qrl.feature.curriculum.R.string.curriculum_riwayah_label),
                style = MaterialTheme.typography.labelLarge,
                modifier = Modifier.testTag("lesson-riwayah"),
            )
            Text(
                stringResource(R.string.lesson_route_message),
                style = MaterialTheme.typography.bodyLarge,
            )
        }
    }
}
