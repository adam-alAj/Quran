package org.qrl.datastore

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

data class TokenBundle(val accessToken: String, val refreshToken: String)

class EncryptedTokenStore(private val store: DataStore<Preferences>) {
    private val accessKey = stringPreferencesKey("access_token_ciphertext")
    private val refreshKey = stringPreferencesKey("refresh_token_ciphertext")
    private val pendingRevocationKey = stringSetPreferencesKey("pending_session_revocations")

    val tokens: Flow<TokenBundle?> = store.data.map { preferences ->
        val access = preferences[accessKey] ?: return@map null
        val refresh = preferences[refreshKey] ?: return@map null
        TokenBundle(decrypt(access), decrypt(refresh))
    }

    val pendingRevocations: Flow<Set<String>> = store.data.map { preferences ->
        preferences[pendingRevocationKey].orEmpty().map(::decrypt).toSet()
    }

    suspend fun save(tokens: TokenBundle) {
        store.edit { preferences ->
            preferences[accessKey] = encrypt(tokens.accessToken)
            preferences[refreshKey] = encrypt(tokens.refreshToken)
        }
    }

    suspend fun clearTokens() {
        store.edit {
            it.remove(accessKey)
            it.remove(refreshKey)
        }
    }

    suspend fun clear() { store.edit { it.clear() } }

    suspend fun queueRevocation(token: String) {
        store.edit { preferences ->
            val existing = preferences[pendingRevocationKey].orEmpty()
            preferences[pendingRevocationKey] = existing + encrypt(token)
        }
    }

    suspend fun removePendingRevocation(token: String) {
        store.edit { preferences ->
            val remaining = preferences[pendingRevocationKey].orEmpty()
                .filterNot { decrypt(it) == token }
                .toSet()
            if (remaining.isEmpty()) preferences.remove(pendingRevocationKey)
            else preferences[pendingRevocationKey] = remaining
        }
    }

    private fun encrypt(value: String): String {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val encrypted = cipher.iv + cipher.doFinal(value.toByteArray(Charsets.UTF_8))
        return Base64.encodeToString(encrypted, Base64.NO_WRAP)
    }

    private fun decrypt(value: String): String {
        val bytes = Base64.decode(value, Base64.NO_WRAP)
        require(bytes.size > IV_LENGTH_BYTES) { "Invalid encrypted token payload." }
        val iv = bytes.copyOfRange(0, IV_LENGTH_BYTES)
        val encrypted = bytes.copyOfRange(IV_LENGTH_BYTES, bytes.size)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(
            Cipher.DECRYPT_MODE,
            secretKey(),
            GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv),
        )
        return cipher.doFinal(encrypted).toString(Charsets.UTF_8)
    }

    private fun secretKey(): SecretKey {
        val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (keyStore.getKey(KEY_ALIAS, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(AES_KEY_SIZE_BITS)
                .setRandomizedEncryptionRequired(true)
                .build(),
        )
        return generator.generateKey()
    }

    private companion object {
        const val KEY_ALIAS = "qrl.auth.tokens.v1"
        const val IV_LENGTH_BYTES = 12
        const val GCM_TAG_LENGTH_BITS = 128
        const val AES_KEY_SIZE_BITS = 256
    }
}
