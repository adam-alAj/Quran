package org.qrl.app

import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.runBlocking
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SessionPersistenceSeedTest {
    @Test
    fun verifiedBackendSessionIsWrittenToEncryptedTokenStore() = runBlocking {
        SessionRestartTestSupport.seedSession(revokeRefreshToken = false)
    }
}
