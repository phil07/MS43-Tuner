package de.ms43.tuner;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONObject;
import java.util.ArrayList;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;
import java.io.OutputStream;

public class Main extends Activity {
  static final int PICK = 1, SAVE = 2;
  WebView w; ValueCallback<Uri[]> cb; byte[] pend; Obd obd;

  String[] btPerms() {
    ArrayList<String> l = new ArrayList<>();
    if (Build.VERSION.SDK_INT >= 31) { l.add(Manifest.permission.BLUETOOTH_CONNECT); l.add(Manifest.permission.BLUETOOTH_SCAN); }
    else l.add(Manifest.permission.ACCESS_FINE_LOCATION);
    return l.toArray(new String[0]);
  }
  boolean hasBtPerm() {
    if (Build.VERSION.SDK_INT < 23) return true;
    for (String p : btPerms()) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
    return true;
  }
  void askBtPerm() { if (Build.VERSION.SDK_INT >= 23) requestPermissions(btPerms(), 7); }
  @Override public void onRequestPermissionsResult(int rq, String[] p, int[] g) { js("perm", "{\"ok\":" + hasBtPerm() + "}"); }
  void js(final String type, final String json) {
    runOnUiThread(() -> { if (w != null) w.evaluateJavascript("window.OBD&&OBD.ev(" + JSONObject.quote(type) + "," + json + ")", null); });
  }
  /** Ergebnis des Speicherns an die Oberfläche melden */
  void saved(boolean ok, String err) {
    if (w != null) w.evaluateJavascript("window.svDone&&svDone(" + ok + "," + (err == null ? "null" : JSONObject.quote(err)) + ")", null);
  }
  @Override protected void onDestroy() {
    if (obd != null) { obd.close(); obd.ex.shutdown(); }
    if (w != null) { ((android.view.ViewGroup) w.getParent()).removeView(w); w.destroy(); w = null; }
    super.onDestroy();
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    w = new WebView(this);
    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    android.widget.FrameLayout root = new android.widget.FrameLayout(this);
    root.setBackgroundColor(0xFF0E0F11);
    root.addView(w);
    setContentView(root);
    if (Build.VERSION.SDK_INT >= 35) root.setOnApplyWindowInsetsListener((v, in) -> {
      android.graphics.Insets i = in.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
      v.setPadding(i.left, i.top, i.right, i.bottom);
      return android.view.WindowInsets.CONSUMED;
    });
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    final WebViewAssetLoader L = new WebViewAssetLoader.Builder()
        .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        return L.shouldInterceptRequest(r.getUrl());
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("appassets.androidplatform.net".equals(u.getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
        return true;
      }
    });
    w.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
        if (cb != null) cb.onReceiveValue(null);
        cb = c;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        try { startActivityForResult(Intent.createChooser(i, "Datei wählen"), PICK); }
        catch (Exception e) { cb = null; c.onReceiveValue(null); }
        return true;
      }
    });
    w.addJavascriptInterface(new Object() {
      @JavascriptInterface public void save(final String name, String b64, final String mime) {
        pend = Base64.decode(b64, Base64.DEFAULT);
        runOnUiThread(() -> {
          Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
          i.addCategory(Intent.CATEGORY_OPENABLE);
          i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
          i.putExtra(Intent.EXTRA_TITLE, name);
          try { startActivityForResult(i, SAVE); }
          catch (Exception e) { pend = null; saved(false, "Keine Dateien-App gefunden"); }
        });
      }
    }, "MS43A");
    obd = new Obd(this, this::js);
    w.addJavascriptInterface(obd, "MS43OBD");
    w.addJavascriptInterface(new Updater(this, j -> runOnUiThread(() -> { if (w != null) w.evaluateJavascript("window.UPD&&UPD.ev(" + j + ")", null); })), "MS43UP");
    if (b != null) w.restoreState(b);
    else w.loadUrl("https://appassets.androidplatform.net/assets/index.html");
  }

  @Override protected void onActivityResult(int rq, int rs, Intent d) {
    Uri u = (rs == RESULT_OK && d != null) ? d.getData() : null;
    if (rq == PICK) {
      if (cb != null) cb.onReceiveValue(u == null ? null : new Uri[]{u});
      cb = null;
    } else if (rq == SAVE) {
      byte[] b = pend; pend = null;
      if (u == null) saved(false, null);
      else if (b == null) saved(false, "unterbrochen, bitte nochmal speichern");
      else try {
        try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(b); }
        if (!same(u, b)) saved(false, "Die Datei ist unvollständig. Bitte nochmal speichern.");
        else saved(true, null);
      } catch (Exception e) { saved(false, String.valueOf(e.getMessage())); }
    }
  }
  /** Geschriebene Datei zurücklesen. Kann der Speicherort nicht gelesen werden (z. B. Cloud), gilt das Schreiben als Erfolg. */
  boolean same(Uri u, byte[] b) {
    try (java.io.InputStream in = getContentResolver().openInputStream(u)) {
      java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(b.length);
      byte[] t = new byte[65536]; int k;
      while ((k = in.read(t)) != -1) o.write(t, 0, k);
      return java.util.Arrays.equals(o.toByteArray(), b);
    } catch (Exception e) { return true; }
  }

  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); w.saveState(o); }
  @Override public void onBackPressed() {
    w.evaluateJavascript("!!(window.appBack&&appBack())", r -> { if (!"true".equals(r)) Main.super.onBackPressed(); });
  }
}
