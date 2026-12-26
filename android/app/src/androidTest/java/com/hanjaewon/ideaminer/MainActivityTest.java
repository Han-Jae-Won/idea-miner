package com.hanjaewon.ideaminer;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.Uri;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.webkit.WebView;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;
import org.junit.runner.RunWith;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/** 배포된 사이트에 실제로 접속해 확인한다. 비밀번호가 없으므로 로그인 화면까지만 본다. */
@RunWith(AndroidJUnit4.class)
public class MainActivityTest {
    @Test
    public void onlyOurSiteStaysInTheApp() {
        assertTrue(MainActivity.isOurs(Uri.parse("https://idea-miner-alpha.vercel.app/trends")));
        assertFalse(MainActivity.isOurs(Uri.parse("http://idea-miner-alpha.vercel.app/")));
        assertFalse(MainActivity.isOurs(Uri.parse("https://okky.kr/articles/1")));
        assertFalse(MainActivity.isOurs(Uri.parse("https://idea-miner-alpha.vercel.app.evil.com/")));
    }

    @Test
    public void showsLoginCopiesTextAndOpensLinksOutside() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            waitFor(scenario, "!!document.querySelector('input[type=password]')");
            waitFor(scenario, "String(navigator.clipboard.writeText).includes('IdeaMinerApp')");

            js(scenario, "navigator.clipboard.writeText('복사 확인').then(() => { window.copied = true; })");
            waitFor(scenario, "window.copied === true");
            String copied = waitForClipboard(scenario, "복사 확인");
            assertEquals("복사 확인", copied);

            IntentFilter okky = new IntentFilter(Intent.ACTION_VIEW);
            okky.addDataScheme("https");
            okky.addDataAuthority("okky.kr", null);
            okky.addCategory(Intent.CATEGORY_BROWSABLE);
            Instrumentation inst = InstrumentationRegistry.getInstrumentation();
            Instrumentation.ActivityMonitor monitor = inst.addMonitor(okky,
                    new Instrumentation.ActivityResult(Activity.RESULT_OK, null), true);
            // 스크립트로 누른 새 창 링크는 팝업으로 막힐 수 있어, 화면을 덮는 링크를 만들어 손가락처럼 누른다
            js(scenario, "(() => { const a = document.createElement('a'); a.href = 'https://okky.kr/articles/1';"
                    + " a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'okky';"
                    + " a.style.cssText = 'position:fixed;inset:0;z-index:999'; document.body.append(a);"
                    + " requestAnimationFrame(() => requestAnimationFrame(() => { window.linkReady = true; })); })()");
            waitFor(scenario, "window.linkReady === true");
            for (int attempt = 0; attempt < 3 && monitor.getHits() == 0; attempt++) {
                tapCenter(inst, scenario);
                for (int i = 0; i < 20 && monitor.getHits() == 0; i++) Thread.sleep(200);
            }
            assertEquals(1, monitor.getHits());
            assertEquals("\"idea-miner-alpha.vercel.app\"", js(scenario, "location.hostname"));
        }
    }

    private static String waitForClipboard(ActivityScenario<MainActivity> scenario, String expected) throws Exception {
        String last = null;
        for (int i = 0; i < 50; i++) {
            String[] holder = new String[1];
            scenario.onActivity(a -> {
                ClipboardManager cm = a.getSystemService(ClipboardManager.class);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence text = cm.getPrimaryClip().getItemAt(0).getText();
                    holder[0] = text == null ? null : text.toString();
                }
            });
            last = holder[0];
            if (expected.equals(last)) return last;
            Thread.sleep(150);
        }
        return last;
    }

    private static void tapCenter(Instrumentation inst, ActivityScenario<MainActivity> scenario) {
        int[] at = new int[2];
        scenario.onActivity(a -> {
            WebView web = a.findViewById(R.id.web);
            web.getLocationOnScreen(at);
            at[0] += web.getWidth() / 2;
            at[1] += web.getHeight() / 2;
        });
        long now = SystemClock.uptimeMillis();
        inst.sendPointerSync(MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, at[0], at[1], 0));
        inst.sendPointerSync(MotionEvent.obtain(now, now + 60, MotionEvent.ACTION_UP, at[0], at[1], 0));
    }

    private static String js(ActivityScenario<MainActivity> scenario, String code) throws Exception {
        CompletableFuture<String> result = new CompletableFuture<>();
        scenario.onActivity(a -> a.<WebView>findViewById(R.id.web).evaluateJavascript(code, result::complete));
        return result.get(10, TimeUnit.SECONDS);
    }

    private static void waitFor(ActivityScenario<MainActivity> scenario, String condition) throws Exception {
        for (int i = 0; i < 120; i++) {
            if ("true".equals(js(scenario, condition))) return;
            Thread.sleep(500);
        }
        throw new AssertionError("60초 안에 되지 않음: " + condition);
    }
}
