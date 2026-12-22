package de.ms43.tuner;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/** Lädt die APK einer GitHub-Release in den Cache und öffnet den Android-Installationsdialog. */
public class Updater {
  interface Ev { void send(String json); }
  final Activity act; final Ev ev; final AtomicBoolean busy = new AtomicBoolean();
  Updater(Activity a, Ev e) { act = a; ev = e; }

  void send(Object... kv) {
    try { JSONObject o = new JSONObject(); for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); ev.send(o.toString()); }
    catch (Exception ignored) {}
  }

  @JavascriptInterface public void install(final String url, final int version) {
    // Nur Release-Dateien des eigenen Repos
    if (url == null || !url.toLowerCase(java.util.Locale.ROOT).startsWith(("https://github.com/" + BuildConfig.REPO + "/releases/download/").toLowerCase(java.util.Locale.ROOT))) {
      send("s", "error", "m", "Ungültige Update-Adresse"); return;
    }
    if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
      send("s", "perm");
      act.runOnUiThread(() -> {
        try { act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName()))); }
        catch (Exception e) { send("s", "error", "m", "Bitte in den Android-Einstellungen „Unbekannte Apps installieren“ für MS43 Tuner erlauben."); }
      });
      return;
    }
    if (!busy.compareAndSet(false, true)) return;
    new Thread(() -> {
      try { File f = load(url); verify(f, version); open(f); send("s", "ready"); }
      catch (Exception e) { send("s", "error", "m", e.getMessage() == null ? e.toString() : e.getMessage()); }
      finally { busy.set(false); }
    }).start();
  }

  File load(String url) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setConnectTimeout(20000); c.setReadTimeout(60000);
    try {
      int code = c.getResponseCode();
      if (code != 200) throw new Exception("Download fehlgeschlagen (HTTP " + code + ")");
      File dir = new File(act.getCacheDir(), "update");
      if (!dir.isDirectory() && !dir.mkdirs()) throw new Exception("Kein Speicherplatz für das Update");
      File f = new File(dir, "update.apk");
      long total = c.getContentLengthLong(), n = 0, at = 0;
      try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
        byte[] b = new byte[65536]; int k;
        while ((k = in.read(b)) != -1) {
          out.write(b, 0, k); n += k;
          long now = System.currentTimeMillis();
          if (now - at > 150) { at = now; send("s", "progress", "n", n, "t", total); }
        }
      }
      if (total > 0 && n != total) throw new Exception("Download unvollständig – bitte nochmal versuchen");
      return f;
    } finally { c.disconnect(); }
  }

  /** Richtige App, richtige und neuere Version. Die Signatur prüft Android selbst beim Installieren. */
  void verify(File f, int version) throws Exception {
    PackageInfo n = act.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
    if (n == null || !act.getPackageName().equals(n.packageName)) throw new Exception("Die geladene Datei ist keine gültige MS43-Tuner-APK");
    long nv = PackageInfoCompat.getLongVersionCode(n);
    if (nv != version || nv <= BuildConfig.VERSION_CODE) throw new Exception("Version der geladenen Datei passt nicht (" + nv + ")");
  }

  void open(File f) {
    Uri u = FileProvider.getUriForFile(act, act.getPackageName() + ".fileprovider", f);
    act.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
  }
}
