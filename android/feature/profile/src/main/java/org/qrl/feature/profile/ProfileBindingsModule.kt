package org.qrl.feature.profile

import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import retrofit2.Retrofit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
abstract class ProfileBindingsModule {
    @Binds
    @Singleton
    abstract fun profileRepository(repository: RemoteProfileRepository): ProfileRepository

    companion object {
        @Provides
        @Singleton
        fun profileApi(retrofit: Retrofit): ProfileApi = retrofit.create(ProfileApi::class.java)
    }
}
