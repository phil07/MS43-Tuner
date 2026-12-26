<div align="center">

<img src="docs/icon.png" width="112" alt="MS43 Tuner"/>

# MS43 Tuner

### Kennfelder, Patches und Diagnose für BMW-Sechszylinder mit Siemens MS41, MS42 und MS43 – offline auf dem Handy

<a href="https://github.com/phil07/MS43-Tuner/releases/latest"><img src="https://img.shields.io/github/v/release/phil07/MS43-Tuner?style=for-the-badge&label=APK%20laden&color=2ea44f" alt="Neueste APK"/></a>
<img src="https://img.shields.io/badge/Android-ab%207.0-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android ab 7.0"/>
<a href="https://github.com/phil07/MS43-Tuner/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/phil07/MS43-Tuner/test.yml?branch=main&style=for-the-badge&label=Tests" alt="Tests"/></a>

[Installation](#installation) · [Funktionen](#funktionen) · [Grenzen](#grenzen) · [Entwicklung](#entwicklung)

<img src="docs/screenshots/start.jpg" width="150" alt="Status und Hinweise"/>
<img src="docs/screenshots/patches.jpg" width="150" alt="Patch-Schalter"/>
<img src="docs/screenshots/kennfeld.jpg" width="150" alt="Kennfeld-Editor"/>
<img src="docs/screenshots/simulation.jpg" width="150" alt="Leistungskurve und Probefahrt"/>
<img src="docs/screenshots/diagnose.jpg" width="150" alt="Fehlercodes mit Erklärung (Beispieldaten)"/>

</div>

## Installation

1. Auf dem Handy die [neueste APK](https://github.com/phil07/MS43-Tuner/releases/latest) laden und antippen.
2. Android fragt nach „Unbekannte Apps installieren“. Einmal erlauben.
3. App öffnen und die eigene BIN wählen. Die App erkennt Steuergerät und Software und nimmt die passende eingebaute Kennfeld-Beschreibung. Für alles andere lässt sich eine XDF laden.

**Updates:** Die App prüft beim Start höchstens einmal pro Stunde, ob es eine neue Version gibt. Von Hand geht es über **⋯ → Nach Updates suchen**. Sie lädt die APK und öffnet die Android-Installation. Gespeicherte Dateien und Änderungen bleiben erhalten.

Die BIN liest du aus deinem eigenen Steuergerät aus. BIN-Dateien sind nicht Teil dieses Repos und der APK. Zum Ansehen und Vergleichen kann die App Original-BINs direkt aus den GitHub-Repos von MS4X laden.

## Funktionen

| Funktion | Beschreibung |
| --- | --- |
| **Kennfeld-Editor** | Feld, Zeile, Spalte, Bereich oder alles ändern: um einen Wert, um Prozent oder auf einen Festwert. Glätten, Verlauf, Kopieren und Einfügen, Vergleich zum Original, 3D-Diagramm, Warnungen, Rückgängig und Wiederholen |
| **BIN auslesen** | Kennfelder (64 KB) über K+DCAN oder Deep OBD sichern und mit der geöffneten BIN vergleichen, nur lesend |
| **Messfahrten** | Vollgaszüge auswerten, Vorher und Nachher vergleichen, Simulation auf das eigene Auto abgleichen |
| **Begrenzer** | Drehzahl und Tempo, weich und hart, je Getriebe ändern oder ausschalten, mit Warnungen |
| **Vergleich** | Eigene Anpassungen gegen das Original oder eine zweite BIN: Liste aller Unterschiede, Umschalten im Kennfeld, einzeln zurücksetzen oder übernehmen, Tabelle speichern |
| **Community-Patchliste** | MS4X Community Patchlist v2.9.2 (MS43) und v1.7.1 (MS42) eingebaut, die App nimmt die passende. Jede Maßnahme hat einen eigenen Schalter, eine Einordnung für den E39 und ihre Einstellwerte |
| **Eingebaute Kennfeld-Beschreibungen** | MS43 (430037, 430055, 430056, 430064, 430066, 430069), MS43X (43X001, 43X002), MS42 (0110C6, 0110AD) und MS41 (1429861). Die App wählt nach der Software in der BIN und zeigt an, ob sie passt |
| **BINs von MS4X** | 42 BINs für MS42, MS43 und MS43X nach Motor und Auto auswählen, öffnen oder mit der eigenen vergleichen. Geladen wird direkt von MS4X, geprüft mit SHA-256 |
| **Checksummen** | Werden beim Speichern korrigiert und nachgeprüft: 430069, MS43X und 0110C6 fest, andere MS43-, MS42- und MS41-Stände nur, wenn die Rechenregeln an der geladenen Original-BIN aufgehen |
| **Abstimmung** | Zündung für Super Plus 98, Vollgas-Anreicherung und VANOS-Optimierung, einzeln schaltbar unter Motor → Patches. Erkennt M54B22, M54B25, M54B30 und den M52TUB28 nach Umbau auf MS43 (ab Werk MS42); die VANOS-Werte sind nur für den M54B30 veröffentlicht und werden für die anderen übertragen |
| **Simulation** | Leistungskurve, Probefahrt und Selbstfahren mit Gas, Bremse und Gängen; Motormodell aus den Tabellen der BIN, als Schätzung |
| **Klopf-Log** | CSV vom Logger auswerten und die Zündung in klopfenden Feldern zurücknehmen |
| **Diagnose** | Fehlercodes über ELM327 (Bluetooth, Bluetooth LE, WLAN) lesen, auf Deutsch erklären und löschen, dazu Live-Daten mit CSV-Aufzeichnung |
| **Automatikgetriebe** | Adaptionen des ZF 5HP19 (GS8.60.4, GS8.60.0) lesen, erklären und zurücksetzen, Fehlerspeicher lesen und löschen, Live-Werte. Über K+DCAN-Kabel oder Deep-OBD-Stecker |
| **MS42** | Kennfelder, Checksummen, Vergleich, Abstimmung und Simulation auch für das MS42 (0110C6) mit M52TUB20, M52TUB25 und M52TUB28. Am Kabel: Fehlerspeicher, Live-Werte, Motor-Check, Lernwerte zurücksetzen, Kennfelder auslesen |
| **Schaltvorgänge messen** | Während der Fahrt Schaltzeit, Hochdrehen, Wandlerschlupf und Schaltpunkte des ZF 5HP19 aufzeichnen und mit der Getriebe-BIN vergleichen |
| **Getriebe in der Fahrt** | Die Automatik schaltet in der Simulation nach deiner Getriebe-BIN, D oder S, mit Vergleich zum Original |
| **Andere Steuergeräte** | GS20, Diesel und weitere Software mit eigener XDF öffnen, ändern und speichern, ohne Checksummen-Korrektur |
| **Demo** | Diagnose ohne Auto ausprobieren, mit ausgedachten Werten |
| **Automatische Erkennung** | Beim Verbinden per BMW-Diagnose erkennt die App Motorsteuerung (MS42, MS43) und Getriebesteuergerät |
| **Getriebe abstimmen** | Schaltpunkte, Schaltzeit und Kupplungsdruck unter Last sowie Wandlerkupplung, Warmlauf und manuelle Gasse in der BIN des GS8.60.4 / GS8.60.0 (ZF 5HP19) ändern, mit fertigen Abstimmungen, Schaltgrafik, Alltagsvergleich, Abgleich mit der Motor-BIN und Prüfung gegen Pendeln und Überdrehen. Die BIN dafür liest die App selbst aus dem Steuergerät |
| **Cockpit und Kennfeld live** | Sechs große Anzeigen mit Warnfarben, dazu das gerade gefahrene Feld im Kennfeld |
| **Luftmassenmesser-Abgleich** | Korrektur der Kennlinie aus einer Aufzeichnung, mit Prüfung auf Defekte |
| **Übrige Steuergeräte** | Fehlerspeicher von ABS/DSC, Airbag, Kombiinstrument, Klima, Licht und mehr lesen |
| **Motor-Check** | Gemisch-Lernwerte mit Erklärung, Laufruhe je Zylinder, VANOS-Verstellzeiten, Bauteile einzeln ansteuern, Lernwerte zurücksetzen |
| **BMW-Diagnose (DS2)** | Wie INPA: BMW-Fehlerspeicher der Motorsteuerung mit Häufigkeit und Zustand, schnelle Messwerte mit Klopfrücknahme je Zylinder, direkt ins Klopf-Log. Über K+DCAN-Kabel (USB, OTG-Adapter) oder Bluetooth-Stecker mit [Deep-OBD-Firmware](https://github.com/uholeschak/ediabaslib/blob/master/docs/Replacement_firmware_for_ELM327.md) |

## Grenzen

- **Kein Flashen:** Die App speichert eine BIN. Zum Schreiben brauchst du ein eigenes Werkzeug, zum Beispiel den MS4X Flasher. Prüfe die Datei dort vorher noch einmal.
- **Patches nur für 512-KB-BINs** mit 430069 (MS43) oder 0110C6 (MS42).
- **MS41 und MS43X:** Kennfelder, Vergleich und Checksummen, aber keine Simulation und keine fertigen Abstimmungen. MS41 und 0110AD sind noch nicht an einer echten BIN geprüft. Diagnose am Kabel gibt es für das MS41 nicht.
- **ELM327 kann nur genormtes OBD:** Für den BMW-eigenen Fehlerspeicher braucht es K+DCAN-Kabel oder Deep-OBD-Stecker, mit verbundenen Pins 7 und 8.
- **BMW-Diagnose kennt Motorsteuerung (Software 430069) und Automatikgetriebe (GS8.60.4, GS8.60.0).** Bei GS20 mit GM-Getriebe wird nur der Fehlerspeicher gelesen. Mit dem Patch „Mehr Logger-Werte“ kommen die Messwerte schneller, nötig ist er nicht.
- **Noch nicht am Fahrzeug getestet:** Die Diagnose lief bisher nur mit simuliertem Dongle und Steuergerät.
- **Simulation ist kein Prüfstand.** Zu frühe Zündung oder zu mageres Gemisch kann den Motor zerstören.
- **Recht:** Änderungen an Leistung oder Abgasverhalten können die Betriebserlaubnis erlöschen lassen. Benutzung auf eigene Verantwortung.

## Datenschutz

BIN, XDF und Änderungen bleiben auf dem Gerät. Ins Internet gehen nur die Update-Prüfung und, wenn du es antippst, das Laden einer BIN von MS4X, beides bei GitHub. Fahrzeugdaten werden dabei nicht übertragen.

## Entwicklung

```bash
npm ci
npm test                  # Browser-Tests (Chrome oder Chromium nötig)
npx http-server app       # App im Browser ansehen
cd android && ./gradlew assembleDebug
```

| Ordner | Inhalt |
| --- | --- |
| `app/` | Die App: HTML, CSS und JavaScript ohne Framework. `version.js` ist die einzige Quelle der Version |
| `android/` | Android-Hülle: WebView, Bluetooth/WLAN für den Dongle, Updater |
| `tests/`, `scripts/` | Tests und Versionsprüfung |
| `.github/workflows/` | Tests und automatisches Release |

Jede Änderung an der App auf `main` mit erhöhter Version ergibt automatisch eine neue, signierte APK. Ablauf und Einrichtung: [docs/RELEASE.md](docs/RELEASE.md).

## Quellen

- **Patchliste** (`app/patchlist.xdf`): MS4X Community Patchlist, © MS4x Dev Team, [MS4X-Wiki](https://www.ms4x.net/wiki/TunerPro_MS43_Community_Patchlist). Unverändert beigelegt, ebenso die MS42-Liste `app/patchlist42.xdf`.
- **Checksummen:** Algorithmus nach [mscoder](https://github.com/sprytnyk/mscoder), MIT-Lizenz, siehe [THIRD_PARTY.md](THIRD_PARTY.md).
- **Kennfeld-Definition** für 430069: MS4x Dev Team, [ms4x-net/ms43](https://github.com/ms4x-net/ms43), GPL-3.0. Original in `defs/`.
- **Fehlercodes:** Zuordnung nach dem [MS4X-Wiki](https://www.ms4x.net/wiki/Diagnostic_Trouble_Code_Translation).

## Lizenz

Copyright © 2026 phil07. Dieses Programm steht unter der [GNU General Public License v3.0](LICENSE) (GPL-3.0-only): Du darfst es nutzen, ändern und weitergeben. Wer es weitergibt, auch verändert, muss den Quellcode unter derselben Lizenz mitliefern. Es gibt keine Gewährleistung.

Ausgenommen sind Fremdanteile mit eigenen Bedingungen, siehe [THIRD_PARTY.md](THIRD_PARTY.md). Das betrifft vor allem die Patchliste `app/patchlist.xdf`: Für sie ist keine Lizenz angegeben, die Rechte liegen beim MS4x Dev Team.

Kein Produkt von BMW, Siemens oder dem MS4x Dev Team.
