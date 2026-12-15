const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const target = process.argv[2] === "release" ? "release" : "debug";
const gradleTask = target === "release" ? ":app:bundleRelease" : ":app:assembleDebug";
const androidDir = path.resolve(__dirname, "../android");

const env = { ...process.env };
if (process.platform === "win32") {
  const localJdk = path.join(process.env.LOCALAPPDATA || "", "Android", "jdk-21");
  const studioJbr = path.join(
    process.env.ProgramFiles || "C:\\Program Files",
    "Android",
    "Android Studio",
    "jbr"
  );
  if (!env.JAVA_HOME && fs.existsSync(path.join(studioJbr, "bin", "java.exe"))) {
    env.JAVA_HOME = studioJbr;
  } else if (!env.JAVA_HOME && fs.existsSync(path.join(localJdk, "bin", "java.exe"))) {
    env.JAVA_HOME = localJdk;
  }
  const localSdk = path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk");
  if (!env.ANDROID_HOME && fs.existsSync(localSdk)) {
    env.ANDROID_HOME = localSdk;
  }
}

if (!env.JAVA_HOME) {
  const javaCheck = spawnSync("java", ["-version"], { stdio: "ignore" });
  if (javaCheck.error || javaCheck.status !== 0) {
    console.error("[ERROR] JDK 21 또는 Android Studio가 설치되어 있지 않습니다.");
    console.error("Android Studio(https://developer.android.com/studio)를 설치한 뒤 다시 실행해 주세요.");
    process.exit(1);
  }
}

if (target === "release" && !fs.existsSync(path.join(androidDir, "keystore.properties"))) {
  console.warn("[NOTICE] android/keystore.properties 파일이 없어 미서명 AAB로 빌드됩니다.");
  console.warn("Play Store 업로드용 서명 AAB를 만들려면 android/keystore.properties.example을 참고하거나 Android Studio의 Generate Signed App Bundle을 사용하세요.");
}

const result =
  process.platform === "win32"
    ? spawnSync("cmd.exe", ["/d", "/c", `gradlew.bat ${gradleTask}`], {
        cwd: androidDir,
        env,
        stdio: "inherit",
      })
    : spawnSync("sh", ["./gradlew", gradleTask], {
        cwd: androidDir,
        env,
        stdio: "inherit",
      });

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
