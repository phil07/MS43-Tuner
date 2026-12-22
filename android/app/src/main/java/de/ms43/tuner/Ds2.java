package de.ms43.tuner;

import java.util.Arrays;

/**
 * BMW DS2 auf der K-Leitung: Rahmen [Adresse, Länge, Nutzdaten…, XOR]. Reine Rechenlogik ohne Android, damit sie sich am PC testen lässt.
 * Länge zählt alle Bytes, das XOR eines ganzen Rahmens ist 0.
 */
final class Ds2 {
  private Ds2() {}

  static byte[] frame(int addr, byte[] payload) {
    if (payload.length > 252) throw new IllegalArgumentException("DS2: zu lang");
    byte[] f = new byte[payload.length + 3];
    f[0] = (byte) addr; f[1] = (byte) f.length;
    System.arraycopy(payload, 0, f, 2, payload.length);
    byte x = 0; for (int i = 0; i < f.length - 1; i++) x ^= f[i];
    f[f.length - 1] = x;
    return f;
  }

  /** Sammelt Bytes und liefert die Antwort. Das Echo der eigenen Anfrage (ein Draht für beide Richtungen) und Störbytes fallen weg. */
  static final class Reader {
    final byte[] req; byte[] buf = new byte[600]; int n; boolean echo;
    /** echoPossible: false, wenn der Adapter das Echo selbst entfernt */
    Reader(byte[] req, boolean echoPossible) { this.req = req; echo = !echoPossible; }
    byte[] add(int b) {
      if (n == buf.length) drop(1);
      buf[n++] = (byte) b;
      // Echo am Ende des Puffers erkannt: alles davor waren Störungen
      if (!echo && n >= req.length && Arrays.equals(Arrays.copyOfRange(buf, n - req.length, n), req)) { echo = true; n = 0; return null; }
      // Vor dem Echo kommt nichts, was zu dieser Anfrage gehört (höchstens eine verspätete ältere Antwort)
      if (!echo) return null;
      while (n >= 2) {
        int len = buf[1] & 0xff;
        if (buf[0] != req[0] || len < 4) { drop(1); continue; }
        if (n < len) return null;
        byte x = 0; for (int i = 0; i < len; i++) x ^= buf[i];
        if (x != 0) { drop(1); continue; }
        byte[] f = Arrays.copyOf(buf, len);
        drop(len);
        return f;
      }
      return null;
    }
    private void drop(int k) { n -= k; System.arraycopy(buf, k, buf, 0, n); }
  }

  static byte sum(byte[] b, int len) { int s = 0; for (int i = 0; i < len; i++) s += b[i] & 0xff; return (byte) s; }

  /** Abfrage „Typ und Version“ des Deep-OBD-Steckers */
  static byte[] adapterQuery() { byte[] q = {(byte) 0x82, (byte) 0xF1, (byte) 0xF1, (byte) 0xFD, (byte) 0xFD, 0}; q[5] = sum(q, 5); return q; }

  /** Antwort = Echo (6) + 9 Bytes. Liefert die Version oder -1, wenn es kein Deep-OBD-Stecker ist. */
  static int adapterVersion(byte[] r, int n) {
    byte[] q = adapterQuery();
    for (int o = 0; o + 15 <= n; o++) {
      boolean ok = true; for (int i = 0; i < 6 && ok; i++) ok = r[o + i] == q[i];
      if (!ok) continue;
      byte[] a = Arrays.copyOfRange(r, o + 6, o + 15);
      if ((a[0] & 0xff) == 0x85 && sum(a, 8) == a[8]) return (a[6] & 0xff) << 8 | a[7] & 0xff;
    }
    return -1;
  }

  /** Telegramm an den Stecker: Baudrate/2, gerade Parität, Echo unterdrücken; lline: zusätzlich L-Leitung */
  static byte[] adapterTelegram(byte[] data, int baud, int version, boolean lline) {
    int h = baud / 2, t = version < 8 ? 0 : 2, head = t == 0 ? 8 : 10;
    byte[] r = new byte[head + data.length + 1];
    r[1] = (byte) t; r[2] = (byte) (h >> 8); r[3] = (byte) h;
    r[4] = (byte) (0x20 | 0x01 | (lline ? 0x88 : 0));
    if (t != 0) r[7] = 60;
    r[head - 2] = (byte) (data.length >> 8); r[head - 1] = (byte) data.length;
    System.arraycopy(data, 0, r, head, data.length);
    r[r.length - 1] = sum(r, r.length - 1);
    return r;
  }

  /** FTDI stellt jedem USB-Paket zwei Statusbytes voran */
  static int ftdiStrip(byte[] in, int n, int packet, byte[] out) {
    int k = 0;
    for (int at = 0; at < n; at += packet) for (int i = at + 2; i < Math.min(at + packet, n); i++) out[k++] = in[i];
    return k;
  }

  static byte[] hex(String s) {
    byte[] b = new byte[s.length() / 2];
    for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16);
    return b;
  }
  static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02X", x)); return s.toString(); }
}
