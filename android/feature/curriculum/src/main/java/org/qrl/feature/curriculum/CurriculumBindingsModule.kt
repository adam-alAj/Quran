package org.qrl.feature.curriculum

import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton
import retrofit2.Retrofit

@Module
@InstallIn(SingletonComponent::class)
abstract class CurriculumBindingsModule {
    @Binds
    @Singleton
    abstract fun curriculumRepository(repository: RemoteCurriculumRepository): CurriculumRepository

    companion object {
        @Provides
        @Singleton
        fun curriculumApi(retrofit: Retrofit): CurriculumApi = retrofit.create(CurriculumApi::class.java)
    }
}
