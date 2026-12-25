pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "qrl-android"
include(":app")
include(":core:model", ":core:network", ":core:database", ":core:datastore", ":core:designsystem", ":core:audio")
include(":feature:auth", ":feature:profile", ":feature:curriculum", ":feature:lesson", ":feature:downloads", ":feature:progress", ":feature:favorites", ":feature:dictionary", ":feature:ads")

listOf(
    ":core:model", ":core:network", ":core:database", ":core:datastore", ":core:audio",
    ":feature:auth", ":feature:profile", ":feature:curriculum", ":feature:lesson",
    ":feature:downloads", ":feature:progress", ":feature:favorites", ":feature:dictionary", ":feature:ads",
).forEach { project(it).buildFileName = "../../android-library.gradle.kts" }
