package com.daylog.app

import android.annotation.SuppressLint
import android.app.Dialog
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * 데이로그(DayLog) Android WebView 래퍼.
 *
 * GitHub Pages의 PWA(https://kig0402.github.io/daylog/)를 그대로 불러오고,
 * 웹 파일은 전혀 수정하지 않는다(웹만 고치면 APK 재설치 없이 반영).
 * 네이티브가 맡는 것:
 *  - 진짜 안드로이드 지문인식 BiometricPrompt → window.DayLogNative 브리지
 *  - 상태바·내비게이션바 색을 웹 테마(light/dark)에 맞춤
 *  - 뒤로가기(웹 히스토리 → 없으면 앱 종료)
 *  - 파일 선택(<input type="file">: Day One JSON 가져오기·사진 추가)
 *  - 인쇄(window.print() → Android 인쇄/PDF 저장 창)
 *  - 다운로드(blob: 다운로드를 Android 다운로드 폴더에 저장)
 *  - Firebase 로그인 팝업 창
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var rootContainer: FrameLayout
    private var popupDialog: Dialog? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var biometricPrompt: BiometricPrompt? = null

    private data class PendingDownload(val tempFile: File, val fileName: String, val mimeType: String)
    private val pendingDownloads = ConcurrentHashMap<String, PendingDownload>()

    /* ---------- v1.1.1(versionCode 3): Download/DayLog/ 고정 파일명 덮어쓰기 백업 + 무인 PDF ---------- */
    private data class PendingBackup(val tempFile: File, val fileName: String, val mimeType: String)
    private val pendingBackups = ConcurrentHashMap<String, PendingBackup>()
    private val mainHandler: Handler by lazy { Handler(Looper.getMainLooper()) }
    private var backupOverlay: FrameLayout? = null
    private var backupOverlayText: TextView? = null
    private var pdfRenderBusy = false
    private var pdfRenderTimeout: Runnable? = null
    /** 백업 파일이 저장되는 공용 Downloads 하위 폴더(고정 1벌 덮어쓰기) */
    private val backupSubDir = "DayLog"

    private val appUrl = "https://kig0402.github.io/daylog/"
    private val appHost = "kig0402.github.io"
    private val appPathPrefix = "/daylog"
    private val lightBg = Color.parseColor("#F6F7F9")   // styles.css :root --bg
    private val darkBg = Color.parseColor("#0F1115")    // styles.css html[data-theme="dark"] --bg

    /** <input type="file"> 결과(갤러리·문서 선택기)를 WebView로 돌려준다. */
    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        cb?.onReceiveValue(
            WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        )
    }

    /** Android 9 이하에서만: 다운로드 폴더 저장 권한 요청 */
    private val storagePermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        // 첫 프레임은 시스템 다크모드에 맞춰 두고, 페이지가 뜨면 웹 테마(data-theme)로 다시 맞춘다.
        val isSystemNight = isSystemNightMode()
        applySystemBars(isSystemNight)

        rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(if (isSystemNight) darkBg else lightBg)
        }

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(if (isSystemNight) darkBg else lightBg)
        }

        rootContainer.addView(webView)
        setContentView(rootContainer)

        // 상태바·내비게이션바·키보드 영역을 피해 웹뷰에 자연스러운 여백을 준다
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
            val sysBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            v.setPadding(sysBars.left, sysBars.top, sysBars.right, sysBars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        configureWebView()
        setupBackNavigation()

        // Android 10 미만에서만 다운로드 폴더 쓰기 권한을 미리 묻는다(10+는 MediaStore라 권한 불필요)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
            ContextCompat.checkSelfPermission(this, android.Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED
        ) {
            storagePermissionLauncher.launch(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
        }

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(appUrl)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true          // Firebase Auth/Firestore·앱 렌더링
        settings.domStorageEnabled = true          // localStorage(테마·잠금 설정·Firebase 세션)
        settings.databaseEnabled = true            // IndexedDB(일기 캐시·Firebase 세션 유지) — 필수
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = true         // 파일 선택기에서 고른 content:// 사진·JSON을 웹이 읽을 수 있게
        settings.javaScriptCanOpenWindowsAutomatically = true // Firebase signInWithPopup 창

        // Google OAuth는 WebView 기본 UA의 "wv"/"Version/4.0" 표시를 차단한다.
        // 그 표시만 떼어 일반 Chrome UA처럼 보이게 한다(이메일·비밀번호 로그인에는 영향 없음).
        settings.userAgentString = settings.userAgentString
            .replace("; wv)", ")")
            .replace(" Version/4.0", "")

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        // 웹의 window.DayLogNative 브리지 (지문인식 BiometricPrompt 포함)
        webView.addJavascriptInterface(DayLogBridge(), "DayLogNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                if (!request.isForMainFrame) return false
                return handleUrl(uri)
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                val uri = url?.let { Uri.parse(it) } ?: return false
                return handleUrl(uri)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                // 웹 파일을 건드리지 않고 테마 감지·인쇄·blob 다운로드 훅만 주입한다
                injectNativeShims()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val accepts = fileChooserParams?.acceptTypes ?: emptyArray()
                    val wantsImage = accepts.isNotEmpty() && accepts.all { it.startsWith("image/") }
                    // Day One JSON(.json)·사진(image/*) 모두 시스템 선택기로 고른다.
                    // 확장자형 accept(.json)는 일부 선택기가 과도하게 걸러내므로
                    // 사진은 image/*, 문서는 */* 로 열어 확실하게 고를 수 있게 한다.
                    val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (wantsImage) "image/*" else "*/*"
                    }
                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    filePathCallback?.onReceiveValue(null)
                    false
                }
            }

            /** Firebase signInWithPopup(Google 로그인) — 팝업 창을 앱 안의 WebView로 연다 */
            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val popupWebView = WebView(this@MainActivity)
                configurePopupSettings(popupWebView.settings)
                CookieManager.getInstance().setAcceptThirdPartyCookies(popupWebView, true)

                val dialog = Dialog(this@MainActivity, android.R.style.Theme_DeviceDefault_Light_NoActionBar)
                dialog.setContentView(popupWebView)
                dialog.setOnDismissListener {
                    try { popupWebView.destroy() } catch (_: Exception) {}
                    if (popupDialog === dialog) popupDialog = null
                }

                popupWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(v: WebView?, req: WebResourceRequest?): Boolean = false
                    @Deprecated("Deprecated in Java")
                    override fun shouldOverrideUrlLoading(v: WebView?, url: String?): Boolean = false
                }
                popupWebView.webChromeClient = object : WebChromeClient() {
                    override fun onCloseWindow(window: WebView?) {
                        dialog.dismiss()
                    }
                }

                popupDialog = dialog
                dialog.show()
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                transport.webView = popupWebView
                resultMsg.sendToTarget()
                return true
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            handleDownload(url, userAgent, contentDisposition, mimetype)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configurePopupSettings(settings: WebSettings) {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.userAgentString = settings.userAgentString
            .replace("; wv)", ")")
            .replace(" Version/4.0", "")
        settings.javaScriptCanOpenWindowsAutomatically = true
    }

    /** 이 앱의 Pages 경로와 로그인 흐름만 웹뷰 안에서 연다. */
    private fun isInAppUrl(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase().orEmpty()
        if (scheme != "https" && scheme != "http") return false
        val host = uri.host?.lowercase().orEmpty()
        if (host == appHost) {
            val path = uri.path.orEmpty()
            return path == appPathPrefix || path.startsWith("$appPathPrefix/")
        }
        // Firebase 인증 핸들러·Google 로그인 화면은 로그인이 이어져야 하므로 웹뷰에 남긴다
        if (host == "firebaseapp.com" || host.endsWith(".firebaseapp.com")) return true
        if (host == "accounts.google.com" || host == "apis.google.com" || host == "www.googleapis.com") return true
        if (host.endsWith(".googleusercontent.com")) return true
        if (host.endsWith(".google.com") && uri.path.orEmpty().startsWith("/accounts")) return true
        return false
    }

    private fun handleUrl(uri: Uri): Boolean {
        if (isInAppUrl(uri)) return false
        // 앱 밖 http/https 링크와 mailto:·tel:·intent: 등 외부 스킴은 시스템(기본 앱)으로 넘긴다
        val scheme = uri.scheme?.lowercase().orEmpty()
        return try {
            if (scheme == "http" || scheme == "https") {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            } else {
                val intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME).apply {
                    addCategory(Intent.CATEGORY_BROWSABLE)
                }
                startActivity(intent)
            }
            true
        } catch (_: Exception) {
            true
        }
    }

    /**
     * 웹 파일 무수정 주입 스크립트.
     *  1) html[data-theme] 변화 → DayLogNative.setSystemTheme(isDark) (상태바·내비바 색)
     *  2) window.print() → DayLogNative.printPage() (WebView의 window.print는 무동작)
     *  3) blob: + <a download> 클릭 → DayLogNative.startDownloadFile/appendDownloadChunk/finishDownloadFile
     *     (WebView는 blob: 다운로드를 스스로 저장하지 못한다)
     */
    private fun injectNativeShims() {
        val js = """
            (function () {
              try {
                function reportTheme() {
                  var theme = document.documentElement.getAttribute('data-theme');
                  try {
                    if (window.DayLogNative && window.DayLogNative.setSystemTheme) {
                      window.DayLogNative.setSystemTheme(theme === 'dark');
                    }
                  } catch (e) {}
                }
                window.__daylogReportTheme = reportTheme;
                if (!window.__daylogThemeHooked) {
                  window.__daylogThemeHooked = true;
                  if (window.MutationObserver) {
                    new MutationObserver(reportTheme).observe(document.documentElement, {
                      attributes: true,
                      attributeFilter: ['data-theme']
                    });
                  }
                }
                reportTheme();

                if (!window.__daylogPrintHooked) {
                  window.__daylogPrintHooked = true;
                  window.print = function () {
                    try {
                      if (window.DayLogNative && window.DayLogNative.printPage) {
                        window.DayLogNative.printPage();
                      }
                    } catch (e) {}
                  };
                }

                if (!window.__daylogDownloadHooked) {
                  window.__daylogDownloadHooked = true;
                  window.__daylogBlobs = window.__daylogBlobs || {};
                  var origCreate = URL.createObjectURL ? URL.createObjectURL.bind(URL) : null;
                  if (origCreate) {
                    URL.createObjectURL = function (obj) {
                      var u = origCreate(obj);
                      try {
                        if (obj && typeof obj.size === 'number' && typeof obj.slice === 'function') {
                          window.__daylogBlobs[u] = obj;
                        }
                      } catch (e) {}
                      return u;
                    };
                  }
                  var CHUNK = 131072; // base64 문자 단위(약 96KB 원본) — 브리지 호출 크기 제한 회피
                  function saveBlob(blob, name) {
                    var reader = new FileReader();
                    reader.onload = function () {
                      try {
                        var b64 = String(reader.result || '').split(',')[1] || '';
                        var nb = window.DayLogNative;
                        if (!nb || !nb.startDownloadFile) return;
                        var token = nb.startDownloadFile(name || 'daylog-file', blob.type || 'application/octet-stream');
                        if (!token) return;
                        for (var i = 0; i < b64.length; i += CHUNK) {
                          if (!nb.appendDownloadChunk(token, b64.slice(i, i + CHUNK))) {
                            nb.abortDownloadFile(token);
                            return;
                          }
                        }
                        nb.finishDownloadFile(token);
                      } catch (e) {}
                    };
                    reader.readAsDataURL(blob);
                  }
                  var origClick = HTMLAnchorElement.prototype.click;
                  HTMLAnchorElement.prototype.click = function () {
                    try {
                      var href = this.getAttribute('href') || '';
                      var dl = this.getAttribute('download');
                      if (dl !== null && href.indexOf('blob:') === 0 &&
                          window.__daylogBlobs && window.__daylogBlobs[href]) {
                        var blob = window.__daylogBlobs[href];
                        delete window.__daylogBlobs[href];
                        saveBlob(blob, dl);
                        return;
                      }
                    } catch (e) {}
                    return origClick.apply(this, arguments);
                  };
                }
              } catch (e) {}
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val dlg = popupDialog
                if (dlg != null && dlg.isShowing) {
                    dlg.dismiss()
                    return
                }
                if (::webView.isInitialized && webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun isSystemNightMode(): Boolean {
        val mask = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
        return mask == Configuration.UI_MODE_NIGHT_YES
    }

    private fun applySystemBars(isDark: Boolean) {
        val bg = if (isDark) darkBg else lightBg
        @Suppress("DEPRECATION")
        window.statusBarColor = bg
        @Suppress("DEPRECATION")
        window.navigationBarColor = bg
        window.decorView.setBackgroundColor(bg)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
        if (::rootContainer.isInitialized) rootContainer.setBackgroundColor(bg)
        if (::webView.isInitialized) webView.setBackgroundColor(bg)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        // 시스템 다크모드가 바뀌면 웹의 '자동' 테마도 다시 판정하도록 알린다
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.__daylogReportTheme && window.__daylogReportTheme()",
                null
            )
        }
    }

    override fun onPause() {
        super.onPause()
        // Firebase 로그인 쿠키·세션이 앱이 백그라운드로 가도 디스크에 남도록 flush
        CookieManager.getInstance().flush()
    }

    override fun onStop() {
        super.onStop()
        CookieManager.getInstance().flush()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webView.isInitialized) {
            webView.saveState(outState)
        }
    }

    private fun toast(msg: String) {
        runOnUiThread {
            try { Toast.makeText(applicationContext, msg, Toast.LENGTH_SHORT).show() } catch (_: Exception) {}
        }
    }

    /** DownloadListener: data: URL과 일반 http(s) 다운로드 처리 (blob:은 주입 스크립트가 처리) */
    private fun handleDownload(url: String, userAgent: String?, contentDisposition: String?, mimetype: String?) {
        try {
            if (url.startsWith("data:")) {
                val comma = url.indexOf(',')
                if (comma <= 0) return
                val header = url.substring(5, comma)
                val body = url.substring(comma + 1)
                val mime = header.split(';').firstOrNull()?.trim().orEmpty().ifBlank { mimetype ?: "application/octet-stream" }
                val bytes = if (header.contains(";base64")) {
                    Base64.decode(body, Base64.DEFAULT)
                } else {
                    java.net.URLDecoder.decode(body, "UTF-8").toByteArray(Charsets.UTF_8)
                }
                val ext = android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "bin"
                val name = "daylog-" + System.currentTimeMillis() + "." + ext
                if (saveBytesToDownloads(name, mime, bytes)) toast("다운로드 폴더에 저장됨: $name")
                return
            }
            val fileName = URLUtil.guessFileName(url, contentDisposition, mimetype)
            val request = DownloadManager.Request(Uri.parse(url))
                .addRequestHeader("User-Agent", userAgent ?: webView.settings.userAgentString)
                .setMimeType(mimetype)
                .setTitle(fileName)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            val cookie = CookieManager.getInstance().getCookie(url)
            if (!cookie.isNullOrBlank()) request.addRequestHeader("Cookie", cookie)
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            toast("다운로드를 시작했어요: $fileName")
        } catch (_: Exception) {
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } catch (_: Exception) {}
        }
    }

    private fun saveBytesToDownloads(fileName: String, mimeType: String, bytes: ByteArray): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
                val ok = contentResolver.openOutputStream(uri)?.use { it.write(bytes) } != null
                if (ok) {
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    contentResolver.update(uri, values, null, null)
                } else {
                    contentResolver.delete(uri, null, null)
                }
                ok
            } else {
                val dir = legacyDownloadDir()
                if (!dir.exists()) dir.mkdirs()
                File(dir, fileName).writeBytes(bytes)
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    /** Android 9 이하: 권한이 있으면 공용 Downloads, 없으면 앱 전용 Downloads 폴더 */
    private fun legacyDownloadDir(): File {
        return if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED) {
            @Suppress("DEPRECATION")
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        } else {
            getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: cacheDir
        }
    }

    private fun biometricErrorCode(code: Int, errString: CharSequence?): String {
        return when (code) {
            BiometricPrompt.ERROR_USER_CANCELED,
            BiometricPrompt.ERROR_NEGATIVE_BUTTON,
            BiometricPrompt.ERROR_CANCELED -> "user-cancel"
            BiometricPrompt.ERROR_NO_BIOMETRICS -> "no-biometric"
            else -> "error:$code" + (if (!errString.isNullOrBlank()) ":$errString" else "")
        }
    }

    private fun sendBiometricResult(ok: Boolean, err: String) {
        if (!::webView.isInitialized) return
        val js = "window.onDayLogBiometricResult && window.onDayLogBiometricResult(" +
            (if (ok) "true" else "false") + "," + JSONObject.quote(err) + ")"
        webView.post {
            try { webView.evaluateJavascript(js, null) } catch (_: Exception) {}
        }
    }

    inner class DayLogBridge {
        @JavascriptInterface
        fun isNativeApp(): Boolean = true

        @JavascriptInterface
        fun setSystemTheme(isDark: Boolean) {
            runOnUiThread { applySystemBars(isDark) }
        }

        /** BiometricManager.canAuthenticate(BIOMETRIC_STRONG or BIOMETRIC_WEAK) == BIOMETRIC_SUCCESS */
        @JavascriptInterface
        fun isBiometricAvailable(): Boolean {
            return try {
                val allowed = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.BIOMETRIC_WEAK
                BiometricManager.from(this@MainActivity).canAuthenticate(allowed) ==
                    BiometricManager.BIOMETRIC_SUCCESS
            } catch (_: Exception) {
                false
            }
        }

        /**
         * 진짜 안드로이드 BiometricPrompt 호출.
         * 결과는 window.onDayLogBiometricResult(ok, err)로 돌려준다.
         * err: "user-cancel" | "no-biometric" | "error:..."
         */
        @JavascriptInterface
        fun authenticateBiometric(reason: String) {
            runOnUiThread {
                val activity = this@MainActivity
                try {
                    if (activity.isFinishing || activity.isDestroyed) {
                        sendBiometricResult(false, "error:activity-not-ready")
                        return@runOnUiThread
                    }
                    val allowed = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.BIOMETRIC_WEAK
                    val can = BiometricManager.from(activity).canAuthenticate(allowed)
                    if (can != BiometricManager.BIOMETRIC_SUCCESS) {
                        sendBiometricResult(false, "no-biometric")
                        return@runOnUiThread
                    }
                    val prompt = BiometricPrompt(
                        activity,
                        ContextCompat.getMainExecutor(activity),
                        object : BiometricPrompt.AuthenticationCallback() {
                            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                                sendBiometricResult(true, "")
                            }

                            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                                sendBiometricResult(false, biometricErrorCode(errorCode, errString))
                            }

                            override fun onAuthenticationFailed() {
                                // 지문 불일치 — 시스템이 계속 시도하도록 두고 결과는 보내지 않는다
                            }
                        }
                    )
                    val info = BiometricPrompt.PromptInfo.Builder()
                        .setTitle("데이로그 잠금")
                        .setSubtitle(reason.ifBlank { "데이로그 잠금을 풀려면 지문을 확인해 주세요" })
                        .setNegativeButtonText("취소")
                        .setAllowedAuthenticators(allowed)
                        .setConfirmationRequired(false)
                        .build()
                    try { biometricPrompt?.cancelAuthentication() } catch (_: Exception) {}
                    biometricPrompt = prompt
                    prompt.authenticate(info)
                } catch (e: Exception) {
                    sendBiometricResult(false, "error:" + (e.message ?: "unknown"))
                }
            }
        }

        /** window.print() → Android 인쇄/PDF 저장 창 */
        @JavascriptInterface
        fun printPage() {
            runOnUiThread {
                try {
                    val printManager = getSystemService(Context.PRINT_SERVICE) as PrintManager
                    @Suppress("DEPRECATION")
                    val adapter = webView.createPrintDocumentAdapter("데이로그 일기")
                    printManager.print("데이로그 일기", adapter, PrintAttributes.Builder().build())
                } catch (e: Exception) {
                    toast("인쇄 창을 열지 못했어요: " + (e.message ?: ""))
                }
            }
        }

        @JavascriptInterface
        fun startDownloadFile(fileName: String, mimeType: String): String {
            return try {
                val safeName = fileName.trim().ifBlank { "daylog-file" }
                    .replace(Regex("[\\\\/:*?\"<>|]"), "_")
                val safeMime = mimeType.trim().ifBlank { "application/octet-stream" }
                val token = "dl_" + UUID.randomUUID().toString().replace("-", "")
                val tempFile = File(applicationContext.cacheDir, "$token.tmp")
                if (tempFile.exists()) tempFile.delete()
                tempFile.createNewFile()
                pendingDownloads[token] = PendingDownload(tempFile, safeName, safeMime)
                token
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun appendDownloadChunk(token: String, base64Chunk: String): Boolean {
            val item = pendingDownloads[token] ?: return false
            return try {
                val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
                FileOutputStream(item.tempFile, true).use { it.write(bytes) }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun abortDownloadFile(token: String) {
            val item = pendingDownloads.remove(token) ?: return
            try { if (item.tempFile.exists()) item.tempFile.delete() } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun finishDownloadFile(token: String): Boolean {
            val item = pendingDownloads.remove(token) ?: return false
            return try {
                val ok = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, item.fileName)
                        put(MediaStore.Downloads.MIME_TYPE, item.mimeType)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri == null) {
                        false
                    } else {
                        val copied = contentResolver.openOutputStream(uri)?.use { out ->
                            FileInputStream(item.tempFile).use { input ->
                                input.copyTo(out, 64 * 1024)
                            }
                            true
                        } ?: false
                        if (copied) {
                            values.clear()
                            values.put(MediaStore.Downloads.IS_PENDING, 0)
                            contentResolver.update(uri, values, null, null)
                        } else {
                            contentResolver.delete(uri, null, null)
                        }
                        copied
                    }
                } else {
                    val dir = legacyDownloadDir()
                    if (!dir.exists()) dir.mkdirs()
                    val dest = File(dir, item.fileName)
                    FileInputStream(item.tempFile).use { input ->
                        FileOutputStream(dest).use { out ->
                            input.copyTo(out, 64 * 1024)
                        }
                    }
                    true
                }
                if (ok) toast("다운로드 폴더에 저장됨: ${item.fileName}")
                ok
            } catch (_: Exception) {
                false
            } finally {
                try { if (item.tempFile.exists()) item.tempFile.delete() } catch (_: Exception) {}
            }
        }

        /* ============================================================
           v1.1.1(versionCode 3) — 매월 1일 자동 백업: Download/DayLog/ 1벌 덮어쓰기
           · startBackupOverwrite → appendBackupChunk* → finishBackupOverwrite (JSON)
           · savePdfBackupOverwrite (무인 PDF: 인쇄 창 없이 PrintDocumentAdapter 로 조용히 저장)
           완료 시 웹 콜백: window.onDayLogBackupResult(kind, ok, info)
           ============================================================ */
        @JavascriptInterface
        fun startBackupOverwrite(fileName: String, mimeType: String): String {
            return try {
                val safeName = sanitizeBackupFileName(fileName, "daylog-latest-backup.json")
                val safeMime = mimeType.trim().ifBlank { "application/octet-stream" }
                val token = "bk_" + UUID.randomUUID().toString().replace("-", "")
                val tempFile = File(applicationContext.cacheDir, "$token.tmp")
                if (tempFile.exists()) tempFile.delete()
                tempFile.createNewFile()
                pendingBackups[token] = PendingBackup(tempFile, safeName, safeMime)
                token
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun appendBackupChunk(token: String, base64Chunk: String): Boolean {
            val item = pendingBackups[token] ?: return false
            return try {
                val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
                FileOutputStream(item.tempFile, true).use { it.write(bytes) }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun abortBackupOverwrite(token: String) {
            val item = pendingBackups.remove(token) ?: return
            try { if (item.tempFile.exists()) item.tempFile.delete() } catch (_: Exception) {}
        }

        /** 임시 파일을 Download/DayLog/<fileName> 에 기존 사본을 지우고 새로 써서 항상 1벌만 남긴다 */
        @JavascriptInterface
        fun finishBackupOverwrite(token: String): Boolean {
            val item = pendingBackups.remove(token) ?: return false
            val ok = try {
                saveFileToDayLogOverwrite(item.fileName, item.mimeType, item.tempFile)
            } catch (_: Exception) {
                false
            } finally {
                try { if (item.tempFile.exists()) item.tempFile.delete() } catch (_: Exception) {}
            }
            val info = if (ok) "${downloadRelativeLabel()}/${item.fileName}" else "save-failed"
            sendBackupResult("json", ok, info)
            return ok
        }

        /**
         * 무인 PDF 생성 → Download/DayLog/<fileName> 덮어쓰기 저장.
         * 인쇄 대화상자(PrintManager.print) 없이 WebView 의 PrintDocumentAdapter 를 직접 구동한다.
         * (웹은 미리 #pdfPaper 를 @media print 용으로 채워 둔 상태여야 한다)
         */
        @JavascriptInterface
        fun savePdfBackupOverwrite(fileName: String) {
            val safeName = sanitizeBackupFileName(fileName, "daylog-latest-backup.pdf")
            mainHandler.post { renderPdfBackupAndSave(safeName) }
        }
    }

    /* ---------- 백업 파일명/저장 경로 도우미 ---------- */

    private fun sanitizeBackupFileName(fileName: String, fallback: String): String {
        val cleaned = fileName.trim().replace(Regex("[\\\\/:*?\"<>|]"), "_")
        return cleaned.ifBlank { fallback }
    }

    /** "Download/DayLog" 라벨 (API 29+ Downloads 루트 기준) */
    private fun downloadRelativeLabel(): String = "Download/$backupSubDir"

    /**
     * Download/DayLog/<fileName> 덮어쓰기 저장.
     * - Android 10+ (API 29+): MediaStore.Downloads 에서 같은 RELATIVE_PATH·DISPLAY_NAME 항목을 먼저 삭제한 뒤
     *   IS_PENDING 으로 새로 만들어 쓴다 → OS 가 "(1)" 사본을 만들지 않고 항상 최신 1벌만 남는다.
     * - Android 9 이하: 공용 Downloads/DayLog 직접 덮어쓰기(권한 없으면 앱 전용 폴더로 폴백).
     */
    private fun saveFileToDayLogOverwrite(fileName: String, mimeType: String, source: File): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val relPath = Environment.DIRECTORY_DOWNLOADS + "/" + backupSubDir + "/"
                // 1) 같은 이름의 기존 항목(이 앱이 만든 것) 제거 → 덮어쓰기
                try {
                    val sel = MediaStore.Downloads.RELATIVE_PATH + " = ? AND " + MediaStore.Downloads.DISPLAY_NAME + " = ?"
                    contentResolver.delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI, sel, arrayOf(relPath, fileName))
                } catch (_: Exception) {}
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(MediaStore.Downloads.RELATIVE_PATH, relPath)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
                val ok = try {
                    contentResolver.openOutputStream(uri)?.use { out ->
                        FileInputStream(source).use { input -> input.copyTo(out, 64 * 1024) }
                        true
                    } ?: false
                } catch (_: Exception) { false }
                if (ok) {
                    val done = ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }
                    contentResolver.update(uri, done, null, null)
                } else {
                    try { contentResolver.delete(uri, null, null) } catch (_: Exception) {}
                }
                ok
            } else {
                val granted = ContextCompat.checkSelfPermission(this, android.Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
                @Suppress("DEPRECATION")
                val baseDir = if (granted) Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    else (getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: cacheDir)
                val dir = File(baseDir, backupSubDir)
                if (!dir.exists()) dir.mkdirs()
                val dest = File(dir, fileName)
                FileInputStream(source).use { input ->
                    FileOutputStream(dest).use { out -> input.copyTo(out, 64 * 1024) }
                }
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun sendBackupResult(kind: String, ok: Boolean, info: String) {
        if (!::webView.isInitialized) return
        val js = "window.onDayLogBackupResult && window.onDayLogBackupResult(" +
            JSONObject.quote(kind) + "," + (if (ok) "true" else "false") + "," + JSONObject.quote(info) + ")"
        webView.post {
            try { webView.evaluateJavascript(js, null) } catch (_: Exception) {}
        }
    }

    /* ---------- 무인 PDF: WebView 인쇄 어댑터를 인쇄 창 없이 직접 실행 ---------- */

    private fun showBackupOverlay(message: String) {
        try {
            runOnUiThread {
                if (backupOverlay == null) {
                    val night = isSystemNightMode()
                    val overlay = FrameLayout(this).apply {
                        layoutParams = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                        setBackgroundColor(if (night) darkBg else lightBg)
                        isClickable = true
                        isFocusable = true
                    }
                    val box = LinearLayout(this).apply {
                        orientation = LinearLayout.VERTICAL
                        gravity = Gravity.CENTER
                        layoutParams = FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER)
                    }
                    box.addView(ProgressBar(this))
                    val tv = TextView(this).apply {
                        text = message
                        textSize = 15f
                        gravity = Gravity.CENTER
                        setTextColor(if (night) Color.parseColor("#E7EAF0") else Color.parseColor("#18202C"))
                        setPadding(0, 28, 0, 0)
                    }
                    box.addView(tv)
                    overlay.addView(box)
                    rootContainer.addView(overlay)
                    backupOverlay = overlay
                    backupOverlayText = tv
                } else {
                    backupOverlayText?.text = message
                }
            }
        } catch (_: Exception) {}
    }

    private fun dismissBackupOverlay() {
        try {
            runOnUiThread {
                try { backupOverlay?.let { rootContainer.removeView(it) } } catch (_: Exception) {}
                backupOverlay = null
                backupOverlayText = null
            }
        } catch (_: Exception) {}
    }

    /** 메인 WebView 의 PrintDocumentAdapter 로 조용히 PDF 를 만들어 Download/DayLog/ 에 덮어쓴다. */
    private fun renderPdfBackupAndSave(fileName: String) {
        if (pdfRenderBusy) { sendBackupResult("pdf", false, "pdf-busy"); return }
        if (!::webView.isInitialized) { sendBackupResult("pdf", false, "no-webview"); return }
        pdfRenderBusy = true
        showBackupOverlay("PDF 백업 만드는 중…")
        val cacheFile = File(cacheDir, "daylog-backup-pdf-${System.currentTimeMillis()}.pdf")
        val timeout = Runnable { finishPdfRender(cacheFile, null, "timeout") }
        pdfRenderTimeout = timeout
        mainHandler.postDelayed(timeout, 240_000L) // 4분 안전장치
        try {
            val attributes = PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                .setResolution(PrintAttributes.Resolution("daylog", "DayLog PDF", 300, 300))
                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                .build()
            val adapter = webView.createPrintDocumentAdapter("DayLog backup")
            // 플랫폼 콜백 생성자가 숨겨져 있어 android.print 패키지의 브리지가 대신 호출한다
            android.print.DayLogPdfPrintBridge.render(adapter, attributes, cacheFile, object : android.print.DayLogPdfPrintBridge.Listener {
                override fun onFinished(pdfFile: File) {
                    finishPdfRender(cacheFile, fileName, null)
                }

                override fun onFailed(error: String) {
                    finishPdfRender(cacheFile, null, error)
                }
            })
        } catch (e: Throwable) {
            // IllegalAccessError 등 Error 포함 — 앱이 죽지 않고 실패 콜백으로 넘긴다
            finishPdfRender(cacheFile, null, "error:" + (e.message ?: e.javaClass.simpleName))
        }
    }

    private fun finishPdfRender(cacheFile: File, fileName: String?, error: String?) {
        mainHandler.post {
            if (!pdfRenderBusy) {
                try { if (cacheFile.exists()) cacheFile.delete() } catch (_: Exception) {}
                return@post
            }
            pdfRenderBusy = false
            pdfRenderTimeout?.let { mainHandler.removeCallbacks(it) }
            pdfRenderTimeout = null
            var ok = false
            var info = ""
            var bytes = 0L
            try {
                if (error != null) {
                    info = error
                } else if (fileName != null && cacheFile.exists() && cacheFile.length() > 0L) {
                    bytes = cacheFile.length()
                    ok = saveFileToDayLogOverwrite(fileName, "application/pdf", cacheFile)
                    info = if (ok) "${downloadRelativeLabel()}/${fileName} ($bytes bytes)" else "save-failed"
                } else {
                    info = "empty-pdf"
                }
            } catch (e: Exception) {
                info = "error:" + (e.message ?: "unknown")
            } finally {
                try { if (cacheFile.exists()) cacheFile.delete() } catch (_: Exception) {}
            }
            dismissBackupOverlay()
            sendBackupResult("pdf", ok, info)
        }
    }
}
