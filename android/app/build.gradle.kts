plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.daylog.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.daylog.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 3
        versionName = "1.1.1"
    }

    // 고정(릴리스) 서명 키 — GitHub Actions Secrets가 환경변수로 주입한다.
    // DAYLOG_KEYSTORE_PATH, DAYLOG_KEYSTORE_PASSWORD, DAYLOG_KEY_ALIAS, DAYLOG_KEY_PASSWORD
    val releaseKeystorePath: String? = System.getenv("DAYLOG_KEYSTORE_PATH")
    signingConfigs {
        if (!releaseKeystorePath.isNullOrBlank()) {
            create("release") {
                storeFile = file(releaseKeystorePath)
                storeType = "JKS"
                storePassword = System.getenv("DAYLOG_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("DAYLOG_KEY_ALIAS")
                keyPassword = System.getenv("DAYLOG_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (!releaseKeystorePath.isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    // 진짜 안드로이드 지문인식 BiometricPrompt (DayLogNative 브리지)
    implementation("androidx.biometric:biometric:1.1.0")
}
