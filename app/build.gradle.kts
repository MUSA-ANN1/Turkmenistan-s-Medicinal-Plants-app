import java.util.Properties
import java.io.FileInputStream

plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.medicine.kitaphana"
    buildToolsVersion = "36.0.0"
    compileSdk { version = release(37) { minorApiLevel = 0 } }

    defaultConfig {
        applicationId = "com.medicine.kitaphana"
        minSdk = 24
        targetSdk = 37
        versionCode = 15
        versionName = "3.5.9"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        val localProps = Properties()
        val localPropertiesFile = rootProject.file("local.properties")
        if (localPropertiesFile.exists()) {
            localProps.load(FileInputStream(localPropertiesFile))
        }

        buildConfigField("String", "QAMAR_API_KEY", "\"${localProps["QAMAR_API_KEY"] ?: ""}\"")
        buildConfigField("String", "GEMINI_API_KEY", "\"${localProps["GEMINI_API_KEY"] ?: ""}\"")
        buildConfigField("String", "GEMINI_API_KEY_BACK_UP", "\"${localProps["GEMINI_API_KEY_BACK_UP"] ?: ""}\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            ndk {
                debugSymbolLevel = "FULL"
            }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }

    packaging {
        jniLibs {
            useLegacyPackaging = true
        }
    }

    configurations.all {
        resolutionStrategy {
            force("org.jetbrains:annotations:23.0.0")
        }
        exclude(group = "org.jetbrains", module = "annotations-java5")
    }
}

dependencies {
    implementation(libs.material)

    implementation(libs.generativeai)
    implementation(libs.guava)

    /*implementation(libs.tensorflow.lite)
    //implementation(libs.tensorflow.lite.support)
    implementation("androidx.camera:camera-core:1.3.1")
    implementation("androidx.camera:camera-camera2:1.3.1")
    implementation("androidx.camera:camera-lifecycle:1.3.1")
    implementation("androidx.camera:camera-view:1.3.1")*/

    implementation("androidx.work:work-runtime:2.9.0")

    implementation("io.noties.markwon:core:4.6.2")
    implementation("io.noties.markwon:ext-tables:4.6.2")
    implementation("io.noties.markwon:syntax-highlight:4.6.2")
    implementation("io.noties.markwon:ext-strikethrough:4.6.2")
    implementation("io.noties.markwon:linkify:4.6.2")
    implementation(libs.google.material)
    annotationProcessor("io.noties.markwon:syntax-highlight:4.6.2")
    annotationProcessor("io.noties:prism4j-bundler:2.0.0")

    implementation(libs.appcompat)
    implementation(libs.material)
    implementation(libs.activity.v182)
    implementation(libs.constraintlayout)
    testImplementation(libs.junit)
    androidTestImplementation(libs.ext.junit)
    androidTestImplementation(libs.espresso.core)
}
