package org.qrl.designsystem

import androidx.annotation.StringRes

data class StateMessages(
    @StringRes val loading: Int? = null,
    @StringRes val empty: Int? = null,
    @StringRes val offline: Int? = null,
    @StringRes val error: Int? = null,
)
