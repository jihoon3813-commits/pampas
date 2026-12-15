const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const mode = process.argv.includes("--prod") ? "production" : "development";

const read = (rel) =>
  fs.readFileSync(path.join(root, rel), "utf8").replace(/^\uFEFF/, "");

// 1. Capacitor & Gradle Package ID Check
const config = JSON.parse(read("capacitor.config.json"));
assert.equal(config.appId, "com.hdone.membership", "appId mismatch");
assert(!config.server?.url, "Do not override packaged webDir with a remote server.url");

const gradle = read("android/app/build.gradle");
assert(gradle.includes('applicationId "com.hdone.membership"'), "Gradle applicationId mismatch");

// 2. Firebase google-services.json Check
const gsPath = path.join(root, "android/app/google-services.json");
assert(fs.existsSync(gsPath), "Missing android/app/google-services.json");
const gs = JSON.parse(read("android/app/google-services.json"));
assert(!gs.private_key && !gs.type, "Only Android client google-services.json is allowed");
assert.equal(gs.project_info?.project_id, "hdone-membership", "Firebase project_id mismatch");
assert.equal(String(gs.project_info?.project_number), "351196494673", "Firebase sender ID mismatch");
const clientEntry = (gs.client || []).find(
  (c) => c.client_info?.android_client_info?.package_name === "com.hdone.membership"
);
assert(clientEntry, "Firebase client entry for com.hdone.membership not found");
assert(clientEntry.api_key?.some((k) => k.current_key), "Firebase API key missing");

// 3. Icons & Splash Resources Check
const requiredRes = [
  "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
  "android/app/src/main/res/drawable/splash.png",
];
for (const rel of requiredRes) {
  assert(fs.existsSync(path.join(root, rel)), `Missing Android asset: ${rel}`);
}

// 4. Built dist/ DB Isolation Check
const distDir = path.join(root, "dist");
if (fs.existsSync(distDir)) {
  const files = fs.readdirSync(distDir, { recursive: true });
  let foundDevUrl = false;
  let foundProdUrl = false;
  for (const rel of files) {
    if (!/\.(html|js)$/.test(rel) || rel.includes("admin")) continue;
    const text = fs.readFileSync(path.join(distDir, rel), "utf8");
    if (text.includes("modest-gnat-340.convex.site")) foundDevUrl = true;
    if (text.includes("unique-panda-155.convex.site") && !rel.includes("account-deletion")) {
      foundProdUrl = true;
    }
    assert(!text.includes("PRIVATE KEY"), `Sensitive key leaked in ${rel}`);
  }
  if (mode === "development") {
    assert(foundDevUrl, "Development build must target dev Convex DB (modest-gnat-340)");
    assert(!foundProdUrl, "Development build must NOT contain prod Convex URL (unique-panda-155) in main app");
  } else {
    assert(foundProdUrl, "Production build must target prod Convex DB (unique-panda-155)");
  }
}

console.log(
  `[OK] HDONE Android check passed (mode=${mode}, appId=${config.appId}, firebase=${gs.project_info.project_id})`
);
