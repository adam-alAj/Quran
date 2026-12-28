package org.qrl.app

import android.content.Context
import androidx.datastore.preferences.preferencesDataStoreFile
import androidx.room.Room
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import org.qrl.auth.AuthApi
import org.qrl.database.QrlDatabase
import org.qrl.datastore.EncryptedTokenStore
import org.qrl.network.ApiConfiguration
import org.qrl.network.ConnectivityMonitor
import org.qrl.network.DefaultDispatcherProvider
import org.qrl.network.DispatcherProvider
import org.qrl.network.NetworkStatus
import org.qrl.network.createApiClient
import retrofit2.Retrofit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object CoreServicesModule {
    @Provides @Singleton
    fun database(@ApplicationContext context: Context): QrlDatabase =
        Room.databaseBuilder(context, QrlDatabase::class.java, "qrl.db").build()

    @Provides @Singleton
    fun encryptedTokenStore(@ApplicationContext context: Context): EncryptedTokenStore =
        EncryptedTokenStore(PreferenceDataStoreFactory.create { context.preferencesDataStoreFile("qrl_secure.preferences_pb") })

    @Provides @Singleton
    fun apiConfiguration(): ApiConfiguration =
        ApiConfiguration(BuildConfig.API_BASE_URL, allowDebugLocalhost = BuildConfig.DEBUG)

    @Provides @Singleton
    fun retrofit(
        configuration: ApiConfiguration,
        tokenStore: EncryptedTokenStore,
    ): Retrofit = createApiClient(configuration, tokenStore)

    @Provides @Singleton
    fun authApi(retrofit: Retrofit): AuthApi = retrofit.create(AuthApi::class.java)

    @Provides @Singleton
    fun connectivityMonitor(@ApplicationContext context: Context): ConnectivityMonitor = ConnectivityMonitor(context)

    @Provides @Singleton
    fun networkStatus(connectivityMonitor: ConnectivityMonitor): NetworkStatus = connectivityMonitor

    @Provides
    fun dispatcherProvider(): DispatcherProvider = DefaultDispatcherProvider
}
