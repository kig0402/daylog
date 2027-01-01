# DayLog WebView 래퍼 — JavaScript 브리지 인터페이스는 난독화 대상에서 제외
-keepclassmembers class com.daylog.app.MainActivity$DayLogBridge {
    @android.webkit.JavascriptInterface <methods>;
}
