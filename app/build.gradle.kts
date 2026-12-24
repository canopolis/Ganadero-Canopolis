plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val build = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "com.canopolis.ganadero"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.canopolis.ganadero"
        minSdk = 29
        targetSdk = 34
        versionCode = build
        versionName = "1.0.$build"
    }
    // La llave no está en el repositorio (es público): llega por los secretos de GitHub.
    val llave = System.getenv("LLAVE_ARCHIVO")?.takeIf { it.isNotEmpty() && file(it).exists() }
    signingConfigs {
        if (llave != null) create("fija") {
            storeFile = file(llave)
            storePassword = System.getenv("LLAVE_CLAVE")
            keyAlias = "ganadero"
            keyPassword = System.getenv("LLAVE_CLAVE")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (llave != null) "fija" else "debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.core:core:1.13.1")
}
