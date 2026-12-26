# Fremdanteile

## mscoder

Der Checksummen-Algorithmus in `app/index.html` folgt [mscoder](https://github.com/sprytnyk/mscoder).

```
MIT License

Copyright (c) 2026 sprytnyk.dev

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## MS4X Community Patchlist

`app/patchlist.xdf` stammt unverändert vom MS4x Dev Team (<https://www.ms4x.net/wiki/TunerPro_MS43_Community_Patchlist>). Eine Lizenz ist dort nicht angegeben, die Rechte liegen beim MS4x Dev Team. Dasselbe gilt für `app/patchlist42.xdf` (<https://www.ms4x.net/wiki/TunerPro_MS42_Community_Patchlist>).

## VANOS-Tabelle (MS4X-Wiki)

Die Zahlenwerte der VANOS-Optimierung in `app/tune.js` stammen aus dem Abschnitt „VANOS Tweak“ von DoCr im
[MS4X-Wiki](https://www.ms4x.net/wiki/Siemens_MS43). Die App begrenzt sie auf den Verstellbereich aus der BIN.

## BMW-Diagnose (DS2)

Eigene Umsetzung in `app/ds2.js`, `Ds2.java` und `UsbCable.java`, ohne übernommenen Quellcode. Die Fakten zum Protokoll stammen aus:
[RomRaider](https://github.com/RomRaider/RomRaider) und [ds2](https://github.com/handmade0octopus/ds2) (Rahmen, Speicher lesen),
[MS43 Tuner von raph559](https://github.com/raph559/MS43_TUNER) (Lage des Fehlerspeichers, USB-Kabel),
[MS4X](https://www.ms4x.net) (Messwertpaket 0B B0) und [ediabaslib](https://github.com/uholeschak/ediabaslib) (Telegramme des Deep-OBD-Steckers).

Befehle, Bytes und Umrechnungen für `app/dme.js` und die Fehlerdaten in `app/egs.js`: [Dokumentation der BMW-Diagnosedateien](https://github.com/emdzej/ediabasx-docs-sgbd) von emdzej,
am Programmcode der Software 430069 nachgeprüft. Schwellen der Gemisch-Lernwerte: BMW-Schulungsunterlage „Adaptation Values“ und die Grenzen in der BIN. Alle Texte sind eigene.

## Automatikgetriebe (EGS)

Eigene Umsetzung in `app/egs.js`, ohne übernommenen Quellcode und ohne übernommene Texte. Die Fakten stammen aus:
[GS860x Adaption Tool](https://github.com/DanielF1978/GS860x-Adaption-Tool) von @Daniel_F. (Lage, Aufteilung und Grenzen der Adaptionen, Speicher-Kennungen, Löschbefehl; am Fahrzeug getestet) und
[gs860-5hp19](https://github.com/therudywolf/gs860-5hp19) von rudywolf (Befehlstabelle mit Fehlerspeicher lesen/löschen, Statuspaket 0B 03, Beispielrahmen im Test; für `app/schalt.js` die Bedeutung der Bytes im Statuspaket; für `app/getriebe.js` außerdem Aufbau und Bedeutung der Schalt- und Wandlertabellen, Checksummen und Prüfregeln). Das GS860x Adaption Tool steht unter PolyForm Noncommercial 1.0.0,
sein Code ist deshalb nicht enthalten. Aufbau und Nummern des Fehlerspeichers: veröffentlichte INPA-Ausdrucke und BMW-Reparaturanleitung.

## Kennfeld-Definition für 430069 (MS4X, GPL-3.0)

`defs/Siemens_MS43_MS430069_ENG_512K_v1.16.xdf` stammt unverändert vom MS4x Dev Team, <https://github.com/ms4x-net/ms43>, und steht unter der
GNU General Public License v3.0 ([Lizenztext](defs/LICENSE.txt)). `app/ms4x/MS430069.json` ist daraus mit `scripts/build-defs.mjs` erzeugt
(Namen, Adressen, Größen, Umrechnungen) und steht unter derselben Lizenz. Ebenso `defs/Siemens_MS42_0110C6_ENG_512K_v1.3.xdf` aus <https://github.com/ms4x-net/ms42> mit `app/ms4x/MS420110C6.json`; dort sind Einheiten und Ausrichtung der Kennlinien an die MS43-Liste angeglichen. Der Lizenztext liegt auch in der APK.

Ebenfalls vom MS4x Dev Team, GPL-3.0, unverändert (nur gepackt) in `defs/`:
- `Siemens_MS43_MS430037/55/56/64/66_ENG_512K_v1.16.xdf.gz` aus <https://github.com/ms4x-net/ms43>
- `Siemens_MS43_MS43X001_512K.xdf.gz` und `Siemens_MS43_MS43X002_512K.xdf.gz` aus <https://github.com/ms4x-net/MS43X-Custom-Firmware>
- `Siemens_MS41_1429861_ENG_256K_v1.0.xdf.gz` aus <https://github.com/ms4x-net/ms41>

`defs/MS42_01100AD_ENG_512KB.xdf.gz` stammt aus dem [MS4X-Wiki](https://www.ms4x.net/wiki/Definition_Files). Eine Lizenz ist dort nicht angegeben, die Rechte liegen beim MS4x Dev Team.
Die zugehörigen Listen in `app/ms4x/` erzeugt `scripts/build-defs.mjs`, beim MS41 und MS42 mit angeglichenen Einheiten.

## BINs von MS4X

Nicht enthalten. `app/fw.js` nennt nur Adresse und SHA-256 der Dateien, die App lädt sie auf Wunsch direkt aus den Repos von MS4X.

## Checksummen des MS41

Bereiche und Startwerte in `app/index.html` nach `checksum.py` aus dem [BimmerStein ECU Tool](https://github.com/CAATZ/BimmerStein-ECU-Tool) (GPL-3.0), eigene Umsetzung.
