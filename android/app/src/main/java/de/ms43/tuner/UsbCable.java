package de.ms43.tuner;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.*;
import android.os.Build;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** K+DCAN-Kabel am Handy (USB-Host): FTDI FT232R oder CH340, 8 Datenbits, gerade Parität. */
class UsbCable {
  static final int NONE = 0, FTDI = 1, CH340 = 2;
  final Context ctx; final UsbManager um;
  UsbDevice dev; UsbDeviceConnection c; UsbInterface itf; UsbEndpoint in, out; int chip, baud;

  UsbCable(Context x) { ctx = x; um = (UsbManager) x.getSystemService(Context.USB_SERVICE); }

  static int chipOf(UsbDevice d) {
    if (d.getVendorId() == 0x0403) return FTDI;
    if (d.getVendorId() == 0x1A86 && (d.getProductId() == 0x7523 || d.getProductId() == 0x5523)) return CH340;
    return NONE;
  }
  UsbDevice find() { if (um != null) for (UsbDevice d : um.getDeviceList().values()) if (chipOf(d) != NONE) return d; return null; }
  /** Beschreibung für die Oberfläche; leer = nichts angesteckt */
  String describe() {
    if (um == null) return "";
    UsbDevice d = find();
    if (d != null) return chipOf(d) == FTDI ? "K+DCAN-Kabel (FTDI)" : "K+DCAN-Kabel (CH340)";
    for (UsbDevice o : um.getDeviceList().values()) return String.format("?%04X:%04X", o.getVendorId(), o.getProductId());
    return "";
  }

  void open() throws Exception {
    dev = find();
    if (dev == null) throw new Exception("Kein K+DCAN-Kabel gefunden. OTG-Adapter und Kabel prüfen.");
    if (!um.hasPermission(dev)) askPermission();
    chip = chipOf(dev);
    for (int i = 0; i < dev.getInterfaceCount() && out == null; i++) {
      UsbInterface t = dev.getInterface(i); UsbEndpoint a = null, b = null;
      for (int e = 0; e < t.getEndpointCount(); e++) {
        UsbEndpoint p = t.getEndpoint(e);
        if (p.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue;
        if (p.getDirection() == UsbConstants.USB_DIR_IN) { if (a == null) a = p; } else if (b == null) b = p;
      }
      if (a != null && b != null) { itf = t; in = a; out = b; }
    }
    if (out == null) throw new Exception("Das Kabel hat keinen seriellen Anschluss");
    c = um.openDevice(dev);
    if (c == null || !c.claimInterface(itf, true)) throw new Exception("Das Kabel lässt sich nicht öffnen");
    if (chip == FTDI) {
      ctl(0x40, 0, 0, 0);          // zurücksetzen
      ctl(0x40, 1, 0x0300, 0);     // DTR und RTS aus
      ctl(0x40, 2, 0, 0);          // keine Flusskontrolle
      ctl(0x40, 9, 2, 0);          // Wartezeit 2 ms: Antworten kommen sofort
    } else {
      ctl(0x40, 0xA1, 0, 0); ctl(0x40, 0xA4, 0xFFFF, 0);
    }
    setBaud(9600);
  }

  private void askPermission() throws Exception {
    final String act = ctx.getPackageName() + ".USB";
    final CountDownLatch l = new CountDownLatch(1);
    BroadcastReceiver r = new BroadcastReceiver() { @Override public void onReceive(Context x, Intent i) { l.countDown(); } };
    if (Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(r, new IntentFilter(act), Context.RECEIVER_NOT_EXPORTED);
    else ctx.registerReceiver(r, new IntentFilter(act));
    try {
      int f = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
      um.requestPermission(dev, PendingIntent.getBroadcast(ctx, 0, new Intent(act).setPackage(ctx.getPackageName()), f));
      l.await(60, TimeUnit.SECONDS);
    } finally { ctx.unregisterReceiver(r); }
    if (!um.hasPermission(dev)) throw new Exception("Ohne die USB-Erlaubnis geht es nicht. Bitte nochmal verbinden und erlauben.");
  }

  private void ctl(int type, int req, int val, int idx) throws Exception {
    if (c.controlTransfer(type, req, val, idx, null, 0, 500) < 0) throw new Exception("Das Kabel nimmt eine Einstellung nicht an");
  }

  /** nur 9600 (Standard) und 125000 (schnelles Loggen) */
  void setBaud(int b) throws Exception {
    if (b == baud) return;
    if (b != 9600 && b != 125000) throw new Exception("Baudrate " + b + " nicht vorgesehen");
    if (chip == FTDI) { ctl(0x40, 3, b == 9600 ? 0x4138 : 0x0018, 0); ctl(0x40, 4, 0x0208, 0); }
    else { ctl(0x40, 0x9A, 0x1312, b == 9600 ? 0xB282 : 0xD083); ctl(0x40, 0x9A, 0x2518, 0x00DB); }
    baud = b;
  }

  void write(byte[] b) throws Exception {
    for (int at = 0; at < b.length; ) {
      byte[] p = java.util.Arrays.copyOfRange(b, at, Math.min(b.length, at + out.getMaxPacketSize()));
      int n = c.bulkTransfer(out, p, p.length, 500);
      if (n <= 0) throw new Exception("Kabel antwortet nicht mehr");
      at += n;
    }
  }

  /** Bytes in dst; 0 = gerade nichts, -1 = Kabel abgezogen */
  int read(byte[] dst) {
    byte[] t = new byte[dst.length];
    int n = c.bulkTransfer(in, t, t.length, 100);
    if (n < 0) return um.getDeviceList().containsKey(dev.getDeviceName()) ? 0 : -1;
    if (chip == FTDI) return Ds2.ftdiStrip(t, n, in.getMaxPacketSize(), dst);
    System.arraycopy(t, 0, dst, 0, n); return n;
  }
  int bufSize() { return in.getMaxPacketSize() * 4; }
  void close() { try { if (c != null) { c.releaseInterface(itf); c.close(); } } catch (Exception ignored) {} }
}
