package com.hanjaewon.ideaminer;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

/** 배포된 idea-miner 웹앱을 전체 화면으로 보여 준다. 다른 사이트 링크는 휴대폰 브라우저로 연다. */
public class MainActivity extends Activity {
    static final Uri HOME = Uri.parse("https://idea-miner-alpha.vercel.app/");

    /** 웹뷰는 navigator.clipboard 를 막는 일이 많아 "복사" 버튼이 앱의 클립보드를 쓰게 바꾼다 */
    private static final String USE_APP_CLIPBOARD =
            "if (window.IdeaMinerApp && navigator.clipboard) {"
                    + "navigator.clipboard.writeText = async (t) => IdeaMinerApp.copy(String(t));"
                    + "}";

    private WebView web;
    private SwipeRefreshLayout refresh;
    private View offline;
    private boolean failed;

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        web = findViewById(R.id.web);
        refresh = findViewById(R.id.refresh);
        offline = findViewById(R.id.offline);
        padForSystemBars(findViewById(R.id.root));

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setBackgroundColor(getColor(R.color.background));
        web.addJavascriptInterface(new Bridge(), "IdeaMinerApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient());

        refresh.setColorSchemeResources(R.color.accent);
        refresh.setProgressBackgroundColorSchemeResource(R.color.background);
        refresh.setOnRefreshListener(web::reload);
        findViewById(R.id.retry).setOnClickListener(v -> web.reload());

        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME.toString());
    }

    /** 안드로이드 15부터 앱이 상태 표시줄·아래 막대 뒤까지 그려지므로 그만큼 안쪽으로 민다 */
    private static void padForSystemBars(View root) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            root.setFitsSystemWindows(true);
            return;
        }
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    static boolean isOurs(Uri uri) {
        return "https".equals(uri.getScheme()) && HOME.getHost().equals(uri.getHost());
    }

    private void openOutside(Uri uri) {
        String scheme = uri.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"mailto".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush(); // 앱이 바로 꺼져도 로그인이 남게 한다
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (isOurs(request.getUrl())) return false;
            openOutside(request.getUrl());
            return true;
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            failed = false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            failed = true;
            offline.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            refresh.setRefreshing(false);
            if (failed) return;
            offline.setVisibility(View.GONE);
            view.evaluateJavascript(USE_APP_CLIPBOARD, null);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class)
                    .setPrimaryClip(ClipData.newPlainText("idea-miner", text)));
        }
    }
}
