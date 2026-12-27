package io.github.a2004a.numlabgamma;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.OutputStream;
import java.util.ArrayDeque;

/** Shows the bundled page and does what a page in a WebView cannot: save and open real files. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int SAVE = 1, PICK = 2;
    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    /** Files that wait for a place. Android shows one dialog at a time. */
    private final ArrayDeque<Out> outbox = new ArrayDeque<>();

    private static final class Out {
        final String name, type; final byte[] data;
        Out(String name, String type, byte[] data) { this.name = name; this.type = type; this.data = data; }
    }

    /** What the page can call. Only the bundled page is ever shown here; every other address opens in the browser. */
    private final class Door {
        @JavascriptInterface public void save(String name, String type, String base64) {
            String n = name.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]+", " ").trim();
            Out o = new Out(n.isEmpty() ? "file" : n, type.isEmpty() ? "application/octet-stream" : type.split(";")[0], Base64.decode(base64, Base64.DEFAULT));
            runOnUiThread(() -> { outbox.add(o); if (outbox.size() == 1) askPlace(); });
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bar));
        setContentView(root);
        // the page stays clear of the status bar, the camera cut-out and the keyboard
        if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener((v, in) -> {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        else root.setFitsSystemWindows(true);
        bars();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        show();
    }

    private void show() {
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.addJavascriptInterface(new Door(), "NLAndroid");
        WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return files.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                if (r.isForMainFrame() && u.getScheme() != null && u.getScheme().matches("https?|mailto")) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* nothing opens it */ }
                return true;
            }
            // if the page ever dies, a fresh one brings the saved tabs back
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { root.removeAllViews(); v.destroy(); show(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() { // it also shows alert(), confirm() and prompt()
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = done;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                if (launch(i, PICK)) return true;
                picker = null;
                return false;
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private boolean launch(Intent i, int code) {
        try { startActivityForResult(i, code); return true; } catch (ActivityNotFoundException e) { tell(R.string.no_files_app); return false; }
    }
    private void tell(int text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

    private void askPlace() {
        Out o = outbox.peek();
        if (o != null && !launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(o.type).putExtra(Intent.EXTRA_TITLE, o.name), SAVE)) outbox.clear();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == SAVE) {
            Out o = outbox.poll();
            if (o != null && u != null) new Thread(() -> {
                boolean ok = false;
                try (OutputStream out = getContentResolver().openOutputStream(u, "wt")) { if (out != null) { out.write(o.data); ok = true; } } catch (Exception e) { /* told below */ }
                int text = ok ? R.string.saved : R.string.not_saved;
                runOnUiThread(() -> tell(text));
            }).start();
            askPlace();
        } else if (code == PICK && picker != null) {
            Uri[] all = u != null ? new Uri[]{u} : null;
            if (result == RESULT_OK && data != null && data.getClipData() != null) {
                all = new Uri[data.getClipData().getItemCount()];
                for (int k = 0; k < all.length; k++) all[k] = data.getClipData().getItemAt(k).getUri();
            }
            picker.onReceiveValue(all);
            picker = null;
        }
    }

    private void back() {
        web.evaluateJavascript("window.nlBack?nlBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    @SuppressWarnings("deprecation") @android.annotation.SuppressLint("GestureBackNavigation") @Override public void onBackPressed() { back(); }

    private void bars() {
        boolean light = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) != Configuration.UI_MODE_NIGHT_YES;
        root.setBackgroundColor(getColor(R.color.bar));
        if (Build.VERSION.SDK_INT >= 30) {
            int both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) c.setSystemBarsAppearance(light ? both : 0, both);
        } else getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
    }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); bars(); }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }
}
