package android.print

import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import java.io.File

/**
 * 데이로그(DayLog) 무인 PDF 내보내기 브리지.
 *
 * PrintDocumentAdapter.LayoutResultCallback / WriteResultCallback 은 생성자가 숨겨져(package-private)
 * 있어 다른 패키지의 코드에서 만들 수 없다. WebView 인쇄 대화상자(PrintManager.print) 없이
 * webView.createPrintDocumentAdapter(...) 를 조용히 구동하려면 두 콜백 인스턴스가 필요하므로,
 * 플랫폼과 같은 android.print 패키지에 이 도우미를 둔다.
 * (앱 코드는 PrintManager/PrintDocumentAdapter 만 직접 쓰고, 인쇄 어댑터 호출은 이 클래스가 맡는다.)
 */
object DayLogPdfPrintBridge {

    interface Listener {
        fun onFinished(pdfFile: File)
        fun onFailed(error: String)
    }

    /**
     * [adapter] 로 [attributes] 레이아웃 → [outFile] 로 PDF 쓰기를 진행한다.
     * 결과는 [listener] 로 통지된다(인쇄 어댑터 콜백 스레드).
     */
    @JvmStatic
    fun render(
        adapter: PrintDocumentAdapter,
        attributes: PrintAttributes,
        outFile: File,
        listener: Listener
    ) {
        val cancellation = CancellationSignal()
        try {
            adapter.onLayout(
                null,
                attributes,
                cancellation,
                object : PrintDocumentAdapter.LayoutResultCallback() {
                    override fun onLayoutFinished(info: PrintDocumentInfo?, changed: Boolean) {
                        var pfd: ParcelFileDescriptor? = null
                        try {
                            pfd = ParcelFileDescriptor.open(
                                outFile,
                                ParcelFileDescriptor.MODE_CREATE or
                                    ParcelFileDescriptor.MODE_READ_WRITE or
                                    ParcelFileDescriptor.MODE_TRUNCATE
                            )
                            val dest = pfd
                            adapter.onWrite(
                                arrayOf(PageRange.ALL_PAGES),
                                dest,
                                cancellation,
                                object : PrintDocumentAdapter.WriteResultCallback() {
                                    override fun onWriteFinished(pages: Array<out PageRange>?) {
                                        try { dest.close() } catch (_: Exception) {}
                                        listener.onFinished(outFile)
                                    }

                                    override fun onWriteFailed(error: CharSequence?) {
                                        try { dest.close() } catch (_: Exception) {}
                                        listener.onFailed("write-failed:" + (error ?: ""))
                                    }

                                    override fun onWriteCancelled() {
                                        try { dest.close() } catch (_: Exception) {}
                                        listener.onFailed("cancelled")
                                    }
                                }
                            )
                        } catch (e: Exception) {
                            try { pfd?.close() } catch (_: Exception) {}
                            listener.onFailed("write-error:" + (e.message ?: "unknown"))
                        }
                    }

                    override fun onLayoutFailed(error: CharSequence?) {
                        listener.onFailed("layout-failed:" + (error ?: ""))
                    }

                    override fun onLayoutCancelled() {
                        listener.onFailed("layout-cancelled")
                    }
                },
                null
            )
        } catch (e: Exception) {
            listener.onFailed("error:" + (e.message ?: "unknown"))
        }
    }
}
