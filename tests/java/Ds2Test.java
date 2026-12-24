package de.ms43.tuner;

import java.util.Arrays;

/** Läuft ohne Android: javac Ds2.java Ds2Test.java && java de.ms43.tuner.Ds2Test */
public class Ds2Test {
  static void eq(String a, String b, String n) { if (!a.equals(b)) throw new AssertionError(n + ": " + a + " statt " + b); }
  static String feed(Ds2.Reader r, String hex) { StringBuilder s = new StringBuilder(); for (byte b : Ds2.hex(hex)) { byte[] f = r.add(b); if (f != null) s.append(Ds2.hex(f)).append('|'); } return s.toString(); }
  public static void main(String[] x) {
    // bekannte Rahmen aus RomRaider / MS4X-Logger
    eq(Ds2.hex(Ds2.frame(0x12, Ds2.hex("00"))), "12040016", "Kennung");
    eq(Ds2.hex(Ds2.frame(0x12, Ds2.hex("0BB0"))), "12050BB0AC", "Messwerte");
    eq(Ds2.hex(Ds2.frame(0x12, Ds2.hex("9101E84800"))), "12089101E848002A", "125000 Baud");
    eq(Ds2.hex(Ds2.frame(0x12, Ds2.hex("9100258000"))), "120891002580002E", "9600 Baud");
    // Getriebe (0x32): veröffentlichte Rahmen, echte Antwort GS8.60.0 aus einem Fahrzeug-Log
    eq(Ds2.hex(Ds2.frame(0x32, Ds2.hex("43"))), "32044375", "Adaptionen zurücksetzen");
    eq(Ds2.hex(Ds2.frame(0x32, Ds2.hex("0604FF91A001"))), "32090604FF91A001F6", "RAM lesen");
    byte[] g = Ds2.frame(0x32, Ds2.hex("0B03")); eq(Ds2.hex(g), "32050B033F", "Status");
    String st = "321CA0716F4F6022826BAF313131316CB6FF8AFF002C0960A4006903"; eq(feed(new Ds2.Reader(g, true), "1204A0B6" + "32050B033F" + st), st + "|", "Status-Antwort");
    byte[] q = Ds2.frame(0x12, Ds2.hex("00"));
    String ok = "1204A0B6";
    eq(feed(new Ds2.Reader(q, true), "12040016" + ok), ok + "|", "Echo weg");
    eq(feed(new Ds2.Reader(q, true), "00FF12" + "12040016" + "55" + ok), ok + "|", "Störbytes");
    eq(feed(new Ds2.Reader(q, true), "12040016" + "1204A0B7" + ok), ok + "|", "falsche Prüfsumme");
    eq(feed(new Ds2.Reader(q, true), "1205A001B7".replace("B7", "B6") + "12040016" + ok), ok + "|", "verspätete Antwort");
    eq(feed(new Ds2.Reader(q, false), ok), ok + "|", "Adapter ohne Echo");
    eq(feed(new Ds2.Reader(q, true), "12040016" + "1204"), "", "unvollständig");
    // Stecker: Echo + Antwort Typ 2, Version 0x000F
    eq(Ds2.hex(Ds2.adapterQuery()), "82F1F1FDFD5E", "Abfrage");
    byte[] a = Ds2.hex("85F1F1FD0002000F00"); a[8] = Ds2.sum(a, 8);
    byte[] r = Ds2.hex("AA" + "82F1F1FDFD5E" + Ds2.hex(a));
    eq("" + Ds2.adapterVersion(r, r.length), "15", "Version"); eq("" + Ds2.adapterVersion(r, r.length - 1), "-1", "zu kurz");
    eq("" + Ds2.adapterVersion("?\r>ELM327 v1.5\r>...".getBytes(), 19), "-1", "ELM327");
    // Telegramm: 9600/2 = 0x12C0, Flags 0x21, neue und alte Firmware
    byte[] t = Ds2.adapterTelegram(q, 9600, 15, false); eq(Ds2.hex(Arrays.copyOf(t, 14)), "000212C02100003C0004" + "12040016", "Telegramm neu");
    if (Ds2.sum(t, t.length - 1) != t[t.length - 1]) throw new AssertionError("Prüfsumme");
    eq(Ds2.hex(Arrays.copyOf(Ds2.adapterTelegram(q, 9600, 7, true), 12)), "000012C0A9000004" + "12040016", "Telegramm alt mit L-Leitung");
    byte[] in = new byte[70], out = new byte[70]; for (int i = 0; i < 70; i++) in[i] = (byte) i;
    int n = Ds2.ftdiStrip(in, 70, 64, out); eq(n + "," + out[0] + "," + out[61] + "," + out[62], "66,2,63,66", "FTDI-Statusbytes");
    System.out.println("Ds2 ok");
  }
}
