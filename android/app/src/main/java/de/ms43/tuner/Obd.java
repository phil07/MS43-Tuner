package de.ms43.tuner;

import android.annotation.SuppressLint;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.*;
import java.util.concurrent.*;

/** ELM327 transport: Bluetooth classic (SPP), Bluetooth LE (GATT UART) and WLAN (TCP). */
@SuppressLint("MissingPermission")
public class Obd {
  interface Ev { void send(String type, String json); }
  static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
  static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");

  final Context ctx; final Ev ev; final Main act;
  final ExecutorService ex = Executors.newSingleThreadExecutor();
  final LinkedBlockingQueue<Byte> q = new LinkedBlockingQueue<>();
  final Handler ui = new Handler(Looper.getMainLooper());
  volatile boolean open;
  volatile int gen; // steigt bei jedem Verbinden/Trennen; überholte Versuche erkennen sich daran
  volatile CountDownLatch bleWait;
  volatile UsbCable usb; int dobd = -1; boolean lline; // DS2: K+DCAN-Kabel oder Deep-OBD-Stecker (Firmware-Version)
  BluetoothSocket bs; Socket ts; OutputStream out; Thread rd;
  BluetoothGatt gatt; BluetoothGattCharacteristic wch; boolean wNoResp;
  BluetoothLeScanner sc; ScanCallback scb;

  Obd(Main a, Ev e) { act = a; ctx = a; ev = e; }

  BluetoothAdapter ad() {
    BluetoothManager m = (BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE);
    return m == null ? null : m.getAdapter();
  }

  static String err(Exception e) { String m = e.getMessage(); return m == null ? e.getClass().getSimpleName() : m; }
  void state(String s, String msg) {
    try { ev.send("state", new JSONObject().put("s", s).put("m", msg == null ? "" : msg).toString()); } catch (Exception ignored) {}
  }

  /** angestecktes K+DCAN-Kabel, leer = keins, „?“ = unbekannter Chip */
  @JavascriptInterface public String usbName() { try { return new UsbCable(ctx).describe(); } catch (Exception e) { return ""; } }
  @JavascriptInterface public boolean perm() { return act.hasBtPerm(); }
  @JavascriptInterface public void askPerm() { act.runOnUiThread(act::askBtPerm); }
  @JavascriptInterface public boolean btOn() { BluetoothAdapter a = ad(); return a != null && a.isEnabled(); }
  @JavascriptInterface public boolean isOpen() { return open; }

  @JavascriptInterface public String paired() {
    JSONArray r = new JSONArray();
    try {
      BluetoothAdapter a = ad();
      if (a != null && a.isEnabled()) for (BluetoothDevice d : a.getBondedDevices()) {
        String n = d.getName();
        r.put(new JSONObject().put("n", n == null ? "?" : n).put("a", d.getAddress()).put("t", d.getType()));
      }
    } catch (Exception e) { return "{\"err\":" + JSONObject.quote(err(e)) + "}"; }
    return r.toString();
  }

  @JavascriptInterface public void scan() {
    ui.post(() -> {
      try {
        BluetoothAdapter a = ad();
        if (a == null || !a.isEnabled()) { ev.send("scanend", "{\"err\":\"Bluetooth ist aus\"}"); return; }
        sc = a.getBluetoothLeScanner();
        final Set<String> seen = new HashSet<>();
        scb = new ScanCallback() {
          @Override public void onScanResult(int t, ScanResult r) {
            BluetoothDevice d = r.getDevice();
            if (!seen.add(d.getAddress())) return;
            String n = d.getName();
            if (n == null && r.getScanRecord() != null) n = r.getScanRecord().getDeviceName();
            try { ev.send("scan", new JSONObject().put("n", n == null ? "(ohne Namen)" : n).put("a", d.getAddress()).put("r", r.getRssi()).toString()); } catch (Exception ignored) {}
          }
          @Override public void onScanFailed(int c) { ev.send("scanend", "{\"err\":\"Suche fehlgeschlagen (" + c + ")\"}"); }
        };
        sc.startScan(null, new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scb);
        ui.postDelayed(this::stopScan, 8000);
      } catch (Exception e) { ev.send("scanend", "{\"err\":" + JSONObject.quote(err(e)) + "}"); }
    });
  }
  void stopScan() {
    try { if (sc != null && scb != null) sc.stopScan(scb); } catch (Exception ignored) {}
    if (scb != null) ev.send("scanend", "{}");
    scb = null;
  }

  /** type: bt | ble | wifi (ELM327), usb (K+DCAN-Kabel), dobd (Bluetooth-Stecker mit Deep-OBD-Firmware) */
  @JavascriptInterface public void connect(final String type, final String addr, final int port) {
    close();
    final int g = gen;
    state("connecting", null);
    ex.execute(() -> {
      if (g != gen) return;
      try {
        q.clear(); dobd = -1; lline = false;
        if ("usb".equals(type)) cUsb(g);
        else if ("dobd".equals(type)) { cBt(addr, g); cDobd(); }
        else if ("wifi".equals(type)) cWifi(addr, port);
        else if ("ble".equals(type)) cBle(addr);
        else cBt(addr, g);
        if (g != gen) { closeQuiet(); return; }
        open = true;
        state("open", null);
      } catch (Exception e) { closeQuiet(); if (g == gen) state("closed", err(e)); }
    });
  }

  void startReader(final InputStream in) {
    final int g = gen;
    rd = new Thread(() -> {
      byte[] b = new byte[512];
      try { int n; while ((n = in.read(b)) > 0) for (int i = 0; i < n; i++) q.offer(b[i]); }
      catch (Exception ignored) {}
      if (open && g == gen) { closeQuiet(); state("closed", "Verbindung verloren"); }
    });
    rd.setDaemon(true); rd.start();
  }

  void cUsb(final int g) throws Exception {
    final UsbCable u = new UsbCable(ctx);
    try { u.open(); } catch (Exception e) { u.close(); throw e; }
    if (g != gen) { u.close(); return; }
    usb = u;
    rd = new Thread(() -> {
      byte[] b = new byte[u.bufSize()]; int n;
      while (usb == u && (n = u.read(b)) >= 0) for (int i = 0; i < n; i++) q.offer(b[i]);
      if (usb == u && open && g == gen) { closeQuiet(); state("closed", "Kabel getrennt"); }
    });
    rd.setDaemon(true); rd.start();
  }

  /** Stecker nach Typ und Version fragen. Ein normaler ELM327 antwortet darauf nicht passend. */
  void cDobd() throws Exception {
    for (int t = 0; t < 3; t++) {
      q.clear(); out.write(Ds2.adapterQuery()); out.flush();
      byte[] r = new byte[64]; int n = 0; long end = System.currentTimeMillis() + 1200;
      while (n < r.length && System.currentTimeMillis() < end) {
        Byte b = q.poll(50, TimeUnit.MILLISECONDS);
        if (b == null) continue;
        r[n++] = b;
        if ((dobd = Ds2.adapterVersion(r, n)) >= 0) return;
      }
    }
    throw new Exception("Dieser Stecker hat keine Deep-OBD-Firmware. Ein normaler ELM327 kann das BMW-Protokoll nicht, bitte unter „OBD-Dongle“ verbinden.");
  }

  /** Eine DS2-Anfrage an die DME (Nutzdaten hex). Antwort-Ereignis „res“ mit dem ganzen Rahmen in hex. */
  @JavascriptInterface public void ds2(final int id, final String payload, final int baud, final int timeoutMs) { ds2a(id, 0x12, payload, baud, timeoutMs); }

  /** Wie ds2, an ein anderes Steuergerät (0x32 = Automatikgetriebe) */
  @JavascriptInterface public void ds2a(final int id, final int addr, final String payload, final int baud, final int timeoutMs) {
    ex.execute(() -> {
      JSONObject r = new JSONObject();
      try {
        r.put("id", id);
        if (!open) throw new Exception("nicht verbunden");
        byte[] req = Ds2.frame(addr, Ds2.hex(payload)), a = null;
        UsbCable u = usb;
        if (u != null) { u.setBaud(baud); q.clear(); u.write(req); }
        else if (dobd >= 0) { q.clear(); out.write(Ds2.adapterTelegram(req, 9600, dobd, lline)); out.flush(); }
        else throw new Exception("kein BMW-Anschluss");
        Ds2.Reader rdr = new Ds2.Reader(req, u != null);
        long end = System.currentTimeMillis() + timeoutMs;
        while (a == null && open && System.currentTimeMillis() < end) {
          Byte b = q.poll(20, TimeUnit.MILLISECONDS);
          if (b != null) a = rdr.add(b);
        }
        if (a == null) {
          // Leitung ausklingen lassen: eine verspätete Antwort darf nicht zur nächsten Anfrage gezählt werden
          long stop = System.currentTimeMillis() + 800;
          while (open && System.currentTimeMillis() < stop && q.poll(120, TimeUnit.MILLISECONDS) != null) { }
          throw new Exception(open ? "Zeitüberschreitung" : "getrennt");
        }
        r.put("t", Ds2.hex(a));
      } catch (Exception e) { try { r.put("e", err(e)); } catch (Exception ignored) {} }
      ev.send("res", r.toString());
    });
  }
  /** Stecker: zusätzlich die L-Leitung ansteuern (ältere Verkabelung) */
  @JavascriptInterface public void useLline(boolean on) { lline = on; }

  void cBt(String addr, int g) throws Exception {
    BluetoothAdapter a = ad();
    if (a == null || !a.isEnabled()) throw new Exception("Bluetooth ist aus");
    try { if (scb != null) stopScan(); a.cancelDiscovery(); } catch (Exception ignored) {}
    BluetoothDevice d = a.getRemoteDevice(addr);
    try { bs = d.createRfcommSocketToServiceRecord(SPP); bs.connect(); }
    catch (Exception e1) {
      try { if (bs != null) bs.close(); } catch (Exception ignored) {}
      if (g != gen) throw e1;
      try { bs = d.createInsecureRfcommSocketToServiceRecord(SPP); bs.connect(); }
      catch (Exception e2) {
        try { if (bs != null) bs.close(); } catch (Exception ignored) {}
        if (g != gen) throw e2;
        bs = (BluetoothSocket) d.getClass().getMethod("createRfcommSocket", int.class).invoke(d, 1);
        bs.connect();
      }
    }
    out = bs.getOutputStream();
    startReader(bs.getInputStream());
  }

  void cWifi(String host, int port) throws Exception {
    Socket s = new Socket();
    ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
    // Dongle-WLAN hat kein Internet: Socket explizit ans WLAN binden, sonst geht er über Mobilfunk.
    try {
      for (Network n : cm.getAllNetworks()) {
        NetworkCapabilities c = cm.getNetworkCapabilities(n);
        if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) { n.bindSocket(s); break; }
      }
    } catch (Exception ignored) {}
    s.connect(new InetSocketAddress(host, port), 6000);
    s.setTcpNoDelay(true);
    ts = s; out = s.getOutputStream();
    startReader(s.getInputStream());
  }

  void cBle(String addr) throws Exception {
    BluetoothAdapter a = ad();
    if (a == null || !a.isEnabled()) throw new Exception("Bluetooth ist aus");
    if (scb != null) ui.post(this::stopScan);
    final CountDownLatch ok = new CountDownLatch(1);
    bleWait = ok;
    final String[] fail = {null};
    BluetoothDevice d = a.getRemoteDevice(addr);
    BluetoothGattCallback cb = new BluetoothGattCallback() {
      @Override public void onConnectionStateChange(BluetoothGatt g, int st, int ns) {
        if (ns == BluetoothProfile.STATE_CONNECTED) { if (!g.requestMtu(185)) g.discoverServices(); }
        else if (ns == BluetoothProfile.STATE_DISCONNECTED) {
          if (ok.getCount() > 0) { fail[0] = "BLE-Verbindung fehlgeschlagen (" + st + ")"; ok.countDown(); }
          else if (open) { closeQuiet(); state("closed", "Verbindung verloren"); }
        }
      }
      @Override public void onMtuChanged(BluetoothGatt g, int mtu, int st) { g.discoverServices(); }
      @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
        BluetoothGattCharacteristic nc = null, wc = null;
        for (BluetoothGattService sv : g.getServices()) {
          String u = sv.getUuid().toString().toLowerCase(Locale.ROOT);
          if (u.startsWith("00001800") || u.startsWith("00001801") || u.startsWith("0000180a") || u.startsWith("0000180f")) continue;
          BluetoothGattCharacteristic n1 = null, w1 = null;
          for (BluetoothGattCharacteristic c : sv.getCharacteristics()) {
            int p = c.getProperties();
            if (n1 == null && (p & (BluetoothGattCharacteristic.PROPERTY_NOTIFY | BluetoothGattCharacteristic.PROPERTY_INDICATE)) != 0) n1 = c;
            if (w1 == null && (p & (BluetoothGattCharacteristic.PROPERTY_WRITE | BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE)) != 0) w1 = c;
          }
          if (n1 != null && w1 != null) { nc = n1; wc = w1; break; }
        }
        if (nc == null) { fail[0] = "Kein OBD-Datenkanal auf dem BLE-Gerät gefunden"; ok.countDown(); return; }
        wch = wc;
        wNoResp = (wc.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0;
        g.setCharacteristicNotification(nc, true);
        BluetoothGattDescriptor ds = nc.getDescriptor(CCCD);
        if (ds != null) {
          boolean ind = (nc.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) == 0;
          ds.setValue(ind ? BluetoothGattDescriptor.ENABLE_INDICATION_VALUE : BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
          g.writeDescriptor(ds);
        } else ok.countDown();
      }
      @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) { ok.countDown(); }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
        byte[] v = c.getValue(); if (v != null) for (byte b : v) q.offer(b);
      }
    };
    gatt = Build.VERSION.SDK_INT >= 23 ? d.connectGatt(ctx, false, cb, BluetoothDevice.TRANSPORT_LE) : d.connectGatt(ctx, false, cb);
    if (!ok.await(15, TimeUnit.SECONDS)) throw new Exception("BLE: Zeitüberschreitung");
    if (fail[0] != null) throw new Exception(fail[0]);
  }

  void write(byte[] b) throws Exception {
    if (gatt != null) {
      for (int i = 0; i < b.length; i += 20) {
        byte[] part = Arrays.copyOfRange(b, i, Math.min(b.length, i + 20));
        wch.setWriteType(wNoResp ? BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE : BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
        wch.setValue(part);
        boolean ok = false;
        for (int t = 0; t < 20 && !ok; t++) { ok = gatt.writeCharacteristic(wch); if (!ok) Thread.sleep(15); }
        if (!ok) throw new Exception("BLE-Schreiben fehlgeschlagen");
      }
    } else if (out != null) { out.write(b); out.flush(); }
    else throw new Exception("nicht verbunden");
  }

  /** Sends one ELM327 command, answers with event "res" {id, t (text up to the '>' prompt), e (error)}. */
  @JavascriptInterface public void cmd(final int id, final String c, final int timeoutMs) {
    ex.execute(() -> {
      JSONObject r = new JSONObject();
      try {
        r.put("id", id);
        if (!open) throw new Exception("nicht verbunden");
        q.clear();
        write((c + "\r").getBytes("US-ASCII"));
        StringBuilder sb = new StringBuilder();
        long end = System.currentTimeMillis() + Math.max(300, timeoutMs);
        boolean got = false;
        while (open && System.currentTimeMillis() < end) {
          Byte b = q.poll(50, TimeUnit.MILLISECONDS);
          if (b == null) continue;
          if (b == '>') { got = true; break; }
          if (b != 0) sb.append((char) (b & 0xff));
        }
        r.put("t", sb.toString());
        if (!got) r.put("e", open ? "Zeitüberschreitung" : "getrennt");
      } catch (Exception e) { try { r.put("e", err(e)); } catch (Exception ignored) {} }
      ev.send("res", r.toString());
    });
  }

  @JavascriptInterface public void close() {
    gen++;
    open = false;
    CountDownLatch l = bleWait; if (l != null) l.countDown();
    closeQuiet();
  }
  void closeQuiet() {
    open = false;
    try { if (bs != null) bs.close(); } catch (Exception ignored) {}
    try { if (ts != null) ts.close(); } catch (Exception ignored) {}
    try { if (gatt != null) { gatt.disconnect(); gatt.close(); } } catch (Exception ignored) {}
    UsbCable u = usb; usb = null; if (u != null) u.close();
    bs = null; ts = null; gatt = null; out = null; wch = null;
  }
}
