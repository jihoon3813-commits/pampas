const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const capConfigPath = path.join(root, "capacitor.config.json");
const manifestPath = path.join(root, "android/app/src/main/AndroidManifest.xml");
const apkPath = path.join(root, "android/app/build/outputs/apk/debug/app-debug.apk");
const dlCopyPath = path.join(os.homedir(), "Downloads", "HDONE-live-debug.apk");

function getLanIp() {
  if (process.argv[2]) return process.argv[2];
  const nets = os.networkInterfaces();
  for (const [name, list] of Object.entries(nets)) {
    if (/loopback|vethernet|wsl|hyper-v|bluetooth/i.test(name)) continue;
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal && !net.address.startsWith("169.254.")) {
        return net.address;
      }
    }
  }
  throw new Error("활성화된 Wi-Fi/LAN IPv4 주소를 찾을 수 없습니다.");
}

function run(cmd, args) {
  const res =
    process.platform === "win32"
      ? spawnSync("cmd.exe", ["/d", "/c", `${cmd} ${args.join(" ")}`], {
          cwd: root,
          stdio: "inherit",
        })
      : spawnSync(cmd, args, { cwd: root, stdio: "inherit" });
  if (res.error) throw res.error;
  if (res.status !== 0) process.exit(res.status || 1);
}

const ip = getLanIp();
const port = process.argv[3] || "5175";
const liveUrl = `http://${ip}:${port}`;
console.log(`[Live Reload] Target Dev Server: ${liveUrl}`);

const origCapConfig = fs.readFileSync(capConfigPath, "utf8");
const origManifest = fs.readFileSync(manifestPath, "utf8");

try {
  // 1. Temporarily configure Capacitor for Live Reload
  const capObj = JSON.parse(origCapConfig);
  capObj.server = {
    url: liveUrl,
    cleartext: true,
    androidScheme: "http",
  };
  capObj.android = {
    ...(capObj.android || {}),
    allowMixedContent: true,
    webContentsDebuggingEnabled: true,
  };
  fs.writeFileSync(capConfigPath, JSON.stringify(capObj, null, 2) + "\n", "utf8");

  // 2. Temporarily allow cleartext HTTP traffic in AndroidManifest for local dev server
  const devManifest = origManifest.replace(
    'android:usesCleartextTraffic="false"',
    'android:usesCleartextTraffic="true"'
  );
  fs.writeFileSync(manifestPath, devManifest, "utf8");

  // 3. Ensure dist exists, sync Capacitor, and build Debug APK
  if (!fs.existsSync(path.join(root, "dist"))) {
    run("npm", ["run", "build:dev"]);
  }
  run("npx", ["cap", "sync", "android"]);
  run("node", ["scripts/build-android.cjs", "debug"]);

  if (fs.existsSync(apkPath)) {
    fs.copyFileSync(apkPath, dlCopyPath);
    console.log(`[OK] Live Reload APK copied to: ${dlCopyPath}`);
  }
} finally {
  // 4. Always restore clean production-safe config files
  fs.writeFileSync(capConfigPath, origCapConfig, "utf8");
  fs.writeFileSync(manifestPath, origManifest, "utf8");
  console.log("[OK] Restored clean capacitor.config.json and AndroidManifest.xml");
}
