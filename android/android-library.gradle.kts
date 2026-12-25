plugins {
    alias(libs.plugins.android.library)
}

android {
    namespace = "org.qrl.${project.path.removePrefix(":").replace(':', '.').replace('-', '.') }"
    compileSdk = 37

    defaultConfig {
        minSdk = 26
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
}

dependencies {
    testImplementation(libs.junit)
}
