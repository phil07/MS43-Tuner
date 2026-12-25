<div align="center">

<img src="docs/icon.png" width="112" alt="MS43 Tuner"/>

# MS43 Tuner

### Kennfelder, Patches und Diagnose für den BMW M54 mit Siemens MS43 – offline auf dem Handy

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
3. App öffnen und die eigene BIN wählen. Die Kennfeld-Beschreibung für Software 430069 ist eingebaut, für andere Versionen lässt sich eine XDF laden.

**Updates:** Die App prüft beim Start höchstens einmal pro Stunde, ob es eine neue Version gibt. Von Hand geht es über **⋯ → Nach Updates suchen**. Sie lädt die APK und öffnet die Android-Installation. Gespeicherte Dateien und Änderungen bleiben erhalten.

Die XDF für MS430069 (512 KB) gibt es im [MS4X-Wiki](https://www.ms4x.net/wiki/Definition_Files). Die BIN liest du aus deinem eigenen Steuergerät aus. BIN-Dateien sind nicht Teil dieses Repos.

## Funktionen

| Funktion | Beschreibung |
| --- | --- |
| **Kennfeld-Editor** | Feld, Zeile, Spalte, Bereich oder alles ändern: um einen Wert, um Prozent oder auf einen Festwert. Glätten, Verlauf, Kopieren und Einfügen, Vergleich zum Original, 3D-Diagramm, Warnungen, Rückgängig und Wiederholen |
| **BIN auslesen** | Kennfelder (64 KB) über K+DCAN oder Deep OBD sichern und mit der geöffneten BIN vergleichen, nur lesend |
| **Messfahrten** | Vollgaszüge auswerten, Vorher und Nachher vergleichen, Simulation auf das eigene Auto abgleichen |
| **Begrenzer** | Drehzahl und Tempo, weich und hart, je Getriebe ändern oder ausschalten, mit Warnungen |
| **Vergleich** | Eigene Anpassungen gegen das Original oder eine zweite BIN: Liste aller Unterschiede, Umschalten im Kennfeld, einzeln zurücksetzen oder übernehmen, Tabelle speichern |
| **Community-Patchliste** | MS4X Community Patchlist v2.9.2 eingebaut. Jede Maßnahme hat einen eigenen Schalter, eine Einordnung für den E39 und ihre Einstellwerte |
| **Checksummen** | Alle fünf Checksummen werden beim Speichern korrigiert und nachgeprüft (Software 430069 / 43X001) |
| **Abstimmung** | Zündung für Super Plus 98, Vollgas-Anreicherung und VANOS-Optimierung, einzeln schaltbar unter Patches. Erkennt M54B22, M54B25, M54B30 und den M52TUB28 nach Umbau auf MS43 (ab Werk MS42); die VANOS-Werte sind nur für den M54B30 veröffentlicht und werden für die anderen übertragen |
| **Simulation** | Leistungskurve, Probefahrt und Selbstfahren mit Gas, Bremse und Gängen; Motormodell aus den Tabellen der BIN, als Schätzung |
| **Klopf-Log** | CSV vom Logger auswerten und die Zündung in klopfenden Feldern zurücknehmen |
| **Diagnose** | Fehlercodes über ELM327 (Bluetooth, Bluetooth LE, WLAN) lesen, auf Deutsch erklären und löschen, dazu Live-Daten mit CSV-Aufzeichnung |
| **Automatikgetriebe** | Adaptionen des ZF 5HP19 (GS8.60.4, GS8.60.0) lesen, erklären und zurücksetzen, Fehlerspeicher lesen und löschen, Live-Werte. Über K+DCAN-Kabel oder Deep-OBD-Stecker |
| **MS42** | Kennfelder, Checksummen, Vergleich, Abstimmung und Simulation auch für das MS42 (0110C6) mit M52TUB20, M52TUB25 und M52TUB28. Am Kabel: Fehlerspeicher, Live-Werte, Motor-Check, Lernwerte zurücksetzen, Kennfelder auslesen |
| **Schaltvorgänge messen** | Während der Fahrt Schaltzeit, Hochdrehen, Wandlerschlupf und Schaltpunkte des ZF 5HP19 aufzeichnen und mit der Getriebe-BIN vergleichen |
| **Getriebe in der Fahrt** | Die Automatik schaltet in der Simulation nach deiner Getriebe-BIN, D oder S, mit Vergleich zum Original |
| **Andere Steuergeräte** | GS20, Diesel und ältere Software mit eigener XDF öffnen, ändern und speichern, ohne Checksummen-Korrektur |
| **Demo** | Diagnose ohne Auto ausprobieren, mit ausgedachten Werten |
| **Automatische Erkennung** | Beim Verbinden per BMW-Diagnose erkennt die App Motorsteuerung (MS42, MS43) und Getriebesteuergerät |
| **Getriebe abstimmen** | Schaltpunkte, Schaltzeit und Kupplungsdruck unter Last sowie Wandlerkupplung, Warmlauf und manuelle Gasse in der BIN des GS8.60.4 / GS8.60.0 (ZF 5HP19) ändern, mit fertigen Abstimmungen, Schaltdiagramm, Alltagsvergleich, Abgleich mit der Motor-BIN und Prüfung gegen Pendeln und Überdrehen. Die BIN dafür liest die App selbst aus dem Steuergerät |
| **Cockpit und Kennfeld live** | Sechs große Anzeigen mit Warnfarben, dazu das gerade gefahrene Feld im Kennfeld |
| **Luftmassenmesser-Abgleich** | Korrektur der Kennlinie aus einer Aufzeichnung, mit Prüfung auf Defekte |
| **Übrige Steuergeräte** | Fehlerspeicher von ABS/DSC, Airbag, Kombiinstrument, Klima, Licht und mehr lesen |
| **Motor-Check** | Gemisch-Lernwerte mit Erklärung, Laufruhe je Zylinder, VANOS-Verstellzeiten, Bauteile einzeln ansteuern, Lernwerte zurücksetzen |
| **BMW-Diagnose (DS2)** | Wie INPA: BMW-Fehlerspeicher der Motorsteuerung mit Häufigkeit und Zustand, schnelle Messwerte mit Klopfrücknahme je Zylinder, direkt ins Klopf-Log. Über K+DCAN-Kabel (USB, OTG-Adapter) oder Bluetooth-Stecker mit [Deep-OBD-Firmware](https://github.com/uholeschak/ediabaslib/blob/master/docs/Replacement_firmware_for_ELM327.md) |

## Grenzen

- **Kein Flashen:** Die App speichert eine BIN. Zum Schreiben brauchst du ein eigenes Werkzeug, zum Beispiel den MS4X Flasher. Prüfe die Datei dort vorher noch einmal.
- **Nur 512-KB-BIN mit 430069** für Patches und Checksummen. Ein 64-KB-Teilabbild lässt sich ansehen und ändern, aber nicht korrigieren.
- **ELM327 kann nur genormtes OBD:** Für den BMW-eigenen Fehlerspeicher braucht es K+DCAN-Kabel oder Deep-OBD-Stecker, mit verbundenen Pins 7 und 8.
- **BMW-Diagnose kennt Motorsteuerung (Software 430069) und Automatikgetriebe (GS8.60.4, GS8.60.0).** Bei GS20 mit GM-Getriebe wird nur der Fehlerspeicher gelesen. Mit dem Patch „Mehr Logger-Werte“ kommen die Messwerte schneller, nötig ist er nicht.
- **Noch nicht am Fahrzeug getestet:** Die Diagnose lief bisher nur mit simuliertem Dongle und Steuergerät.
- **Simulation ist kein Prüfstand.** Zu frühe Zündung oder zu mageres Gemisch kann den Motor zerstören.
- **Recht:** Änderungen an Leistung oder Abgasverhalten können die Betriebserlaubnis erlöschen lassen. Benutzung auf eigene Verantwortung.

## Datenschutz

BIN, XDF und Änderungen bleiben auf dem Gerät. Ins Internet geht nur die Update-Prüfung bei GitHub. Sie überträgt keine Fahrzeugdaten.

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

- **Patchliste** (`app/patchlist.xdf`): MS4X Community Patchlist, © MS4x Dev Team, [MS4X-Wiki](https://www.ms4x.net/wiki/TunerPro_MS43_Community_Patchlist). Unverändert beigelegt.
- **Checksummen:** Algorithmus nach [mscoder](https://github.com/sprytnyk/mscoder), MIT-Lizenz, siehe [THIRD_PARTY.md](THIRD_PARTY.md).
- **Kennfeld-Definition** für 430069: MS4x Dev Team, [ms4x-net/ms43](https://github.com/ms4x-net/ms43), GPL-3.0. Original in `defs/`.
- **Fehlercodes:** Zuordnung nach dem [MS4X-Wiki](https://www.ms4x.net/wiki/Diagnostic_Trouble_Code_Translation).

## Lizenz

Copyright © 2026 phil07. Dieses Programm steht unter der [GNU General Public License v3.0](LICENSE) (GPL-3.0-only): Du darfst es nutzen, ändern und weitergeben. Wer es weitergibt, auch verändert, muss den Quellcode unter derselben Lizenz mitliefern. Es gibt keine Gewährleistung.

Ausgenommen sind Fremdanteile mit eigenen Bedingungen, siehe [THIRD_PARTY.md](THIRD_PARTY.md). Das betrifft vor allem die Patchliste `app/patchlist.xdf`: Für sie ist keine Lizenz angegeben, die Rechte liegen beim MS4x Dev Team.

Kein Produkt von BMW, Siemens oder dem MS4x Dev Team.
