plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.android.legacy.kapt)
}

android {
    namespace = "org.qrl.database"
    compileSdk = 37
    defaultConfig { minSdk = 26 }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
}

kapt {
    correctErrorTypes = true
    arguments { arg("room.schemaLocation", "$projectDir/schemas") }
}

dependencies {
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    kapt(libs.androidx.room.compiler)
    constraints { kapt(libs.kotlin.metadata.jvm) }
}
