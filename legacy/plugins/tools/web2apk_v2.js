// DAFZZ BOT — Web to APK local builder (Gradle + Android SDK)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["web2apk_v2", "web2apkv2", "fastapk"],
  category: "tools",
  owner: true,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Build APK WebView secara lokal menggunakan Gradle dan Android SDK.",
  usage: ".web2apk_v2 <https-url>|<nama aplikasi>"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/web2apk_v2", __meta, async function () {
  const fs = require("fs")
  const path = require("path")
  const os = require("os")
  const crypto = require("crypto")
  const { execFile } = require("child_process")
  const { promisify } = require("util")
  const execFileAsync = promisify(execFile)

  function xmlEscape(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
    }[c]))
  }

  function safeName(value) {
    return String(value || "WebApp").replace(/[^a-zA-Z0-9 _-]/g, "").trim().slice(0, 28) || "WebApp"
  }

  async function checkToolchain() {
    const sdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME
    if (!sdk) {
      throw new Error(
        "ANDROID_SDK_ROOT / ANDROID_HOME belum diatur. Build lokal membutuhkan JDK 17, Gradle 8.9+, Android SDK Platform 35, dan Android Build Tools."
      )
    }
    const platformJar = path.join(sdk, "platforms", "android-35", "android.jar")
    if (!fs.existsSync(platformJar)) {
      throw new Error("Android SDK Platform 35 tidak ditemukan: " + platformJar)
    }
    const buildToolsDir = path.join(sdk, "build-tools")
    if (!fs.existsSync(buildToolsDir) || !(await fs.promises.readdir(buildToolsDir)).length) {
      throw new Error("Android Build Tools belum terpasang di " + buildToolsDir)
    }
    try {
      const result = await execFileAsync("gradle", ["--version"], { timeout: 20000, maxBuffer: 1024 * 1024 })
      const gradleVersion = (result.stdout || "").match(/Gradle\s+(\d+)\.(\d+)/)
      if (!gradleVersion || Number(gradleVersion[1]) < 8 || (Number(gradleVersion[1]) === 8 && Number(gradleVersion[2]) < 9)) {
        throw new Error("Gradle 8.9 atau lebih baru diperlukan.")
      }
      const javaVersion = (result.stdout || "").match(/JVM:\s*(\d+)/)
      if (javaVersion && Number(javaVersion[1]) < 17) {
        throw new Error("JDK 17 atau lebih baru diperlukan.")
      }
    } catch (error) {
      if (error.code === "ENOENT") throw new Error("Perintah gradle tidak ditemukan. Pasang Gradle 8.9+ dan JDK 17 terlebih dahulu.")
      throw error
    }
    return sdk
  }

  async function writeProject(dir, url, appName, appId) {
    const javaDir = path.join(dir, "app", "src", "main", "java", "id", "dafzz", "webapp")
    await fs.promises.mkdir(javaDir, { recursive: true })
    await fs.promises.writeFile(path.join(dir, "settings.gradle"), [
      "pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }",
      "dependencyResolutionManagement { repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS); repositories { google(); mavenCentral() } }",
      "rootProject.name = 'DafzzWebApp'",
      "include ':app'",
      ""
    ].join("\n"))
    await fs.promises.writeFile(path.join(dir, "build.gradle"),
      "plugins { id 'com.android.application' version '8.7.3' apply false }\n")
    await fs.promises.writeFile(path.join(dir, "gradle.properties"),
      "org.gradle.jvmargs=-Xmx768m -XX:MaxMetaspaceSize=384m -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\n")
    await fs.promises.writeFile(path.join(dir, "app", "build.gradle"), [
      "plugins { id 'com.android.application' }",
      "android {",
      "  namespace 'id.dafzz.webapp'",
      "  compileSdk 35",
      "  defaultConfig {",
      "    applicationId '" + appId + "'",
      "    minSdk 23",
      "    targetSdk 35",
      "    versionCode 1",
      "    versionName '1.0'",
      "  }",
      "}",
      ""
    ].join("\n"))
    await fs.promises.writeFile(path.join(dir, "app", "src", "main", "AndroidManifest.xml"), [
      "<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\">",
      "  <uses-permission android:name=\"android.permission.INTERNET\" />",
      "  <application android:label=\"" + xmlEscape(appName) + "\" android:theme=\"@android:style/Theme.Material.Light.NoActionBar\" android:usesCleartextTraffic=\"false\">",
      "    <activity android:name=\".MainActivity\" android:exported=\"true\">",
      "      <intent-filter>",
      "        <action android:name=\"android.intent.action.MAIN\" />",
      "        <category android:name=\"android.intent.category.LAUNCHER\" />",
      "      </intent-filter>",
      "    </activity>",
      "  </application>",
      "</manifest>",
      ""
    ].join("\n"))
    const java = [
      "package id.dafzz.webapp;",
      "import android.app.Activity;",
      "import android.os.Bundle;",
      "import android.webkit.WebChromeClient;",
      "import android.webkit.WebSettings;",
      "import android.webkit.WebView;",
      "import android.webkit.WebViewClient;",
      "public class MainActivity extends Activity {",
      "  private WebView webView;",
      "  @Override protected void onCreate(Bundle state) {",
      "    super.onCreate(state);",
      "    webView = new WebView(this);",
      "    WebSettings settings = webView.getSettings();",
      "    settings.setJavaScriptEnabled(true);",
      "    settings.setDomStorageEnabled(true);",
      "    settings.setAllowFileAccess(false);",
      "    settings.setAllowContentAccess(false);",
      "    webView.setWebViewClient(new WebViewClient());",
      "    webView.setWebChromeClient(new WebChromeClient());",
      "    setContentView(webView);",
      "    if (state != null) webView.restoreState(state);",
      "    if (state == null) webView.loadUrl(" + JSON.stringify(url) + ");",
      "  }",
      "  @Override protected void onSaveInstanceState(Bundle state) {",
      "    super.onSaveInstanceState(state);",
      "    if (webView != null) webView.saveState(state);",
      "  }",
      "  @Override public void onBackPressed() {",
      "    if (webView != null && webView.canGoBack()) webView.goBack();",
      "    else super.onBackPressed();",
      "  }",
      "  @Override protected void onDestroy() {",
      "    if (webView != null) { webView.destroy(); webView = null; }",
      "    super.onDestroy();",
      "  }",
      "}",
      ""
    ].join("\n")
    await fs.promises.writeFile(path.join(javaDir, "MainActivity.java"), java)
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text || !text.includes("|")) {
      return m.reply(
        "⌜ WEB TO APK • LOCAL BUILDER ⌟\n\n" +
        "Format: " + usedPrefix + command + " https://example.com|NamaApp\n\n" +
        "Build dijalankan di perangkat/server bot. Membutuhkan JDK 17, Gradle 8.9+, Android SDK Platform 35, dan Build Tools."
      )
    }

    let workspace
    try {
      const [rawUrl, rawName] = text.split("|").map((value) => value.trim())
      const parsedUrl = new URL(rawUrl)
      if (parsedUrl.protocol !== "https:") throw new Error("URL harus menggunakan HTTPS.")
      if (!rawName) throw new Error("Nama aplikasi belum diisi.")
      const appName = safeName(rawName)
      const slugBase = appName.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "webapp"
      const slug = /^[a-z]/.test(slugBase) ? slugBase : "app." + slugBase
      const appId = "id.dafzz.webapp." + slug

      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      await m.reply("◌ Memeriksa JDK, Gradle, dan Android SDK lokal...")
      await checkToolchain()

      workspace = await fs.promises.mkdtemp(path.join(os.tmpdir(), "dafzz-web2apk-"))
      await writeProject(workspace, parsedUrl.href, appName, appId)

      const freeRam = os.freemem()
      if (freeRam < 1100 * 1024 * 1024) {
        throw new Error("RAM bebas kurang dari 1.1 GB. Build Android membutuhkan resource besar; hentikan aplikasi lain atau jalankan build pada mesin yang lebih kuat.")
      }
      await m.reply("◌ Toolchain tersedia. Memulai build APK lokal; proses pertama bisa memerlukan waktu untuk mengunduh komponen Gradle.")
      let buildResult
      try {
        buildResult = await execFileAsync("gradle", ["--no-daemon", "--stacktrace", "assembleDebug"], {
          cwd: workspace,
          env: { ...process.env, ANDROID_SDK_ROOT: process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME },
          timeout: 15 * 60 * 1000,
          maxBuffer: 12 * 1024 * 1024
        })
      } catch (error) {
        const log = String(error.stderr || error.stdout || error.message || "").slice(-1800)
        throw new Error("Gradle gagal membangun APK.\n" + log)
      }

      const apkPath = path.join(workspace, "app", "build", "outputs", "apk", "debug", "app-debug.apk")
      if (!fs.existsSync(apkPath)) throw new Error("Build selesai tetapi file app-debug.apk tidak ditemukan.")
      const jobId = crypto.randomBytes(5).toString("hex")
      const jobDir = path.join(process.cwd(), "database", "web2apk")
      await fs.promises.mkdir(jobDir, { recursive: true })
      const savedApk = path.join(jobDir, jobId + ".apk")
      await fs.promises.copyFile(apkPath, savedApk)

      const jobsFile = path.join(jobDir, "jobs.json")
      let jobs = {}
      try { jobs = JSON.parse(await fs.promises.readFile(jobsFile, "utf8")) } catch {}
      jobs[jobId] = { name: appName, url: parsedUrl.href, fileName: appName.replace(/[^a-zA-Z0-9_-]/g, "_") + ".apk", createdAt: Date.now() }
      const ids = Object.keys(jobs).sort((a, b) => (jobs[b].createdAt || 0) - (jobs[a].createdAt || 0))
      for (const oldId of ids.slice(20)) {
        delete jobs[oldId]
        await fs.promises.unlink(path.join(jobDir, oldId + ".apk")).catch(() => {})
      }
      await fs.promises.writeFile(jobsFile, JSON.stringify(jobs, null, 2))

      await m.reply(
        "⌜ WEB TO APK • BUILD BERHASIL ⌟\n\n" +
        "Nama: " + appName + "\n" +
        "URL: " + parsedUrl.href + "\n" +
        "Build ID: " + jobId + "\n\n" +
        "Unduh APK dengan:\n" + usedPrefix + "apkdownload " + jobId + "\n\n" +
        "Engine: Gradle + Android SDK lokal • tanpa VXAPI"
      )
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
      void buildResult
    } catch (error) {
      console.error("[WEB2APK LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ WEB2APK gagal: " + (error?.message || error))
    } finally {
      if (workspace) await fs.promises.rm(workspace, { recursive: true, force: true }).catch(() => {})
    }
  }

  handler.help = ["web2apk_v2 <https-url>|<nama aplikasi>", "fastapk <https-url>|<nama aplikasi>"]
  handler.tags = ["tools"]
  handler.command = /^(web2apk_v2|web2apkv2|fastapk)$/i
  handler.limit = 1
  return handler
})
