package org.qrl.auth

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
abstract class AuthBindingsModule {
    @Binds
    @Singleton
    abstract fun authOperations(repository: AuthRepository): AuthOperations

    @Binds
    @Singleton
    abstract fun sessionStateSource(sessions: SessionManager): SessionStateSource

    @Binds
    @Singleton
    abstract fun authSessionStore(sessions: SessionManager): AuthSessionStore
}
