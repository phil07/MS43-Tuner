# Änderungen

Der Abschnitt der aktuellen Version wird als Text der GitHub-Release und im Update-Hinweis der App angezeigt.

## v47
- Das Menü richtet sich nach dem offenen Steuergerät: Im Getriebe gibt es jetzt „Getriebe-Änderungen verwerfen“, andere BIN laden und schließen
- Auf Start, Fahrt und Diagnose zeigt das Menü Motor und Getriebe getrennt mit Überschrift
- Menü schließt sich nach jeder Auswahl
- Lange Dateinamen laufen beim Getriebe nicht mehr aus der Karte

## v46
- Motor und Getriebe sind jetzt eigene Bereiche in der Leiste unten: Motor blau, Getriebe violett
- Die Kopfzeile nennt immer das Steuergerät, das du gerade bearbeitest, mit seiner Software
- Kennfelder und Patches liegen zusammen unter Motor. Dort gibt es auch gleich „Motor-BIN speichern“
- Das Getriebe ist aufgeteilt in Schalten, Wandler, Druck und Mehr
- Rückgängig und Wiederholen gehen jetzt auch beim Getriebe und wirken immer nur auf das offene Steuergerät

## v45
- Startseite zeigt jetzt Motor- und Getriebesteuergerät getrennt: Datei, Steuergerät, Checksummen und Änderungen
- Getriebe-BIN direkt auf der Startseite öffnen und speichern
- Eine Getriebe-BIN wird auch über den normalen BIN-Knopf erkannt und an der richtigen Stelle geöffnet

## v44
- MS42-Patchliste auf Version 1.7.1 aktualisiert. MS4X hat darin die Klopf-Anzeige über die Motorleuchte korrigiert
- Wer diesen Schalter mit v43 am MS42 eingeschaltet hat: aus- und wieder einschalten und die BIN neu speichern

## v43
- Behoben: Nach einer erkannten BIN konnte die alte Kennfeld-Beschreibung bei einer unbekannten BIN aktiv bleiben. Jetzt wird sie entfernt und die App fragt nach der passenden
- Auf der Startseite steht, welches Steuergerät erkannt wurde und ob die Kennfeld-Beschreibung passt
- Neu: MS41 (Software 1429861) mit Kennfeldern und Checksummen, als ganze BIN oder 24 KB. Noch nicht an einer echten BIN geprüft
- Neu: MS43X (43X001, 43X002) sowie ältere MS43 (430037, 430055, 430056, 430064, 430066) und MS42 (0110AD) mit eingebauter Kennfeld-Beschreibung
- Neu: Patchliste für das MS42 mit 18 Schaltern. Die App nimmt immer die Liste, die zur BIN gehört
- Neu: 42 BINs von MS4X nach Motor und Auto auswählen, öffnen oder mit deiner vergleichen. Sie werden erst beim Antippen geladen
- Checksummen älterer Stände werden korrigiert, wenn die Rechenregeln an deiner Original-BIN aufgehen

## v42
- Getriebe: neue, einfachere Grafik. Balken zeigen, bei welcher Drehzahl oder welchem Tempo geschaltet wird, darunter das Original. Das Gas wählst du von „Wenig“ bis „Kick-down“
- Die Balken bewegen sich schon beim Ziehen der Regler „Hochschalten“ und „Zurückschalten“ mit

## v41
- Behoben: Beim Bewegen der Getriebe-Regler sprang die Anzeige kurz. Der Regler bleibt jetzt an seiner Stelle
- Getriebe: Alltagsvergleich rechnet in kleinen Schritten, die App hängt dabei nicht mehr
- Behoben: Nach dem Stoppen der Live-Daten am K+DCAN-Kabel konnte die nächste Aktion kurz verzögert starten

## v40
- Neu unter Diagnose → Automatikgetriebe: Schaltvorgänge während der Fahrt messen. Gelesen wird nur, verändert nichts
- Auswertung: Schaltzeit je Gangwechsel, Hochdrehen beim Schalten, Schlupf der Wandlerkupplung und Schaltpunkte, daneben die Werte aus deiner Getriebe-BIN
- Die letzten 8 Messungen bleiben auf dem Handy. So siehst du vorher und nachher, etwa nach einer neuen Abstimmung oder einem Ölwechsel. Export als CSV
- In der Demo auch ohne Auto ausprobierbar. Noch nicht am echten Auto geprüft

## v39
- Getriebe: fertige Abstimmungen „Komfort“, „Direkt“ und „Sport“ mit einem Tipp. Vollgas und S bleiben dabei wie ab Werk
- Getriebe: Schaltdiagramm mit Tempo und Gas, Original gestrichelt, deine Werte durchgezogen
- Getriebe: „Was bringt das im Alltag?“ vergleicht Drehzahl, Wandler, Schaltungen, geschätzten Verbrauch sowie 0–100 und 0–160 mit dem Original
- Getriebe: „Passt das zum Motor?“ prüft die Schaltpunkte bei Kick-down gegen Drehmoment und Begrenzer deiner Motor-BIN und macht bei Bedarf einen Vorschlag
- Getriebe: Unter „Zurück“ steht jetzt, bei welchem Tempo das Getriebe beim Bremsen und Ausrollen zurückschaltet
- Getriebe: Warmlauf ruhiger stellen (höchstens zur Hälfte) und in der manuellen Gasse früher automatisch hochschalten
- Alles gerechnet und an Original-BINs geprüft, noch nicht am echten Auto getestet

## v38
- Getriebe an einer Original-BIN des E39 530i geprüft (GS8.60.4, Software 20C0). Die Wandler-Tabelle wird jetzt auch bei BMW-Software erkannt und ist abstimmbar
- Ab Werk schließt der Wandler in S nach der Drehzahl und nicht nach der Tabelle. Die App zeigt das an, und die Fahrt rechnet damit

## v37
- Fahrt: Ist eine Getriebe-BIN geöffnet, schaltet die Automatik in „Probefahrt“ und „Selbst fahren“ nach deren Schaltpunkten, Wandler-Werten und Schaltzeiten, wahlweise in D oder S
- Bei Vollgas zeigt die Probefahrt die Zeit von 0 auf 100 mit deiner Abstimmung und mit dem Original-Getriebe

## v36
- Andere Steuergeräte mit eigener XDF: zum Beispiel GS20 (XDF von MS4X, 828 Kennfelder) oder Diesel mit 512-KB-BIN lassen sich ansehen, vergleichen, ändern und speichern
- Bei unbekannter Software korrigiert die App keine Checksumme. Das steht groß im Hinweis und im Dateinamen

## v35
- MS42: Live-Werte mit Aufzeichnung und Cockpit, Motor-Check mit Gemisch-Lernwerten und Zurücksetzen der Lernwerte. Alles am Programmcode von 0110C6 hergeleitet, noch nicht am Auto getestet
- Bauteiltest, VANOS-Test und Laufruhe gibt es beim MS42 noch nicht

## v34
- Getriebe: mit einer zweiten BIN vergleichen, zum Beispiel der Alpina-Software. Schaltpunkte, Wandler und Schaltzeit lassen sich einzeln übernehmen und werden an die Grenzen deines Motors angepasst
- Getriebe: Kupplungsdruck beim Hochschalten ab etwa 230 Nm um bis zu 10 % anheben. Absenken geht bewusst nicht
- Diagnose ohne Auto ausprobieren: Demo mit ausgedachten Werten für Fehler, Motor-Check, Live-Werte, Bauteile und Getriebe

## v33
- Getriebe abstimmen: neue „Schaltzeit unter Last“ für 2→3, 3→4 und 4→5, begrenzt auf etwa Alpina-Niveau. Bei wenig Gas bleibt alles wie ab Werk
- Getriebe-Erkennung an zwei echten Alpina-BINs geprüft (GS8.60.4 und GS8.60.0). Die Wandler-Tabelle der GS8.60.4 wird jetzt auch dort erkannt
- Behoben: Der Regler „Wandler schließen“ hatte seit v29 keine Wirkung
- Getriebe: Kennfelder direkt aus dem Steuergerät auslesen (GS8.60.4 und GS8.60.0), als Sicherung speichern oder gleich zum Abstimmen öffnen. Es wird nur gelesen, die Checksumme bestätigt das Ergebnis

## v32
- Die App erkennt beim Verbinden per BMW-Diagnose selbst, welche Motorsteuerung (MS42 oder MS43) und welches Getriebesteuergerät eingebaut ist, und zeigt nur, was dort geht
- MS42: BMW-Fehlerspeicher lesen und löschen, alle 147 Codes mit Klartext und Hinweisen auf Deutsch
- MS42: Kennfelder direkt aus dem Steuergerät auslesen (32 KB) und in der App öffnen
- Live-Werte, Motor-Check und Bauteiltest gehen beim MS42 noch nicht

## v31
- Getriebe mit GS20 (GM-Automatik): Der Fehlerspeicher wird jetzt gelesen und erklärt. Adaptionen und Löschen gehen dort weiterhin nicht

## v30
- Neu: MS42 (Software 0110C6) für die Motoren M52TUB20, M52TUB25 und M52TUB28, zum Beispiel 520i, 523i und 528i von 1998 bis 2000
- Kennfelder sind eingebaut, der Motor wird erkannt, die Checksummen werden beim Speichern korrigiert. Geprüft mit 16 Original-BINs von MS4X
- Fahrt, Leistung und Selbst fahren rechnen auch mit dem MS42. Bei 520i und 523i sind Achse und Gewicht angenähert
- Nicht für das MS42: Community-Patches, Begrenzer und die BMW-Diagnose der Motorsteuerung

## v29
- Neu unter Patches: Automatikgetriebe abstimmen. Schaltpunkte und Wandlerkupplung in der BIN des Getriebesteuergeräts ändern, für ZF 5HP19 mit GS8.60.4 oder GS8.60.0
- Hochschalten und Zurückschalten früher oder später stellen, getrennt für D und S. Jeder Schaltpunkt lässt sich auch einzeln ändern, in Schritten von etwa 1,2 km/h
- Wandler früher oder später schließen
- Die App verhindert Pendeln, Überdrehen und zu niedrige Drehzahlen und korrigiert die Checksumme. Schaltdrücke bleiben unangetastet
- Noch nicht am echten Auto getestet

## v28
- Neu: Cockpit. Sechs große Anzeigen, frei wählbar, mit Warnfarben für Öl, Kühlmittel, Klopfen und Batterie. Unter Diagnose → Live-Daten → Cockpit
- Neu: Kennfeld live. Laufen Live-Daten, zeigt der Editor bei Kennfeldern mit Drehzahl und Last das Feld, in dem der Motor gerade arbeitet
- Neu: Luftmassenmesser-Abgleich unter Fahrt. Wertet eine Aufzeichnung aus und passt die Kennlinie an. Bei Hinweisen auf einen Defekt rät die App davon ab
- Neu: Übrige Steuergeräte auslesen, zum Beispiel ABS/DSC, Airbag, Kombiinstrument, Klima und Licht

## v27
- Live-Daten über BMW-Diagnose gehen jetzt auch ohne Patch, mit der Original-Software: Drehzahl, Last, Zündwinkel je Zylinder, VANOS, Lambda, Temperaturen, Luftdruck und mehr
- Neu: Motor-Check. Liest die Gemisch-Lernwerte und erklärt sie, zum Beispiel Verdacht auf Falschluft, Luftmassenmesser oder Benzindruck
- Neu: Laufruhe je Zylinder mit gezählten Aussetzern
- Neu: Bauteile testen, zum Beispiel Benzinpumpe, Lüfter, DISA, Einspritzventile und VANOS-Ventile
- Neu: VANOS-Test. Misst die Verstellzeiten von Einlass und Auslass und vergleicht mit der letzten Messung
- Fehlerspeicher der Motorsteuerung über BMW-Diagnose löschen, Lernwerte einzeln zurücksetzen (Gemisch, Leerlauf, Drosselklappe, Klopfregelung)
- Getriebe: Fehler genauer, jetzt mit Fehlerart und den Bedingungen beim Auftreten (Öltemperatur, letzte Schaltung, Drehzahl)
- Noch nicht am echten Auto getestet

## v26
- Getriebe: Fehlerspeicher löschen. Nur mit Rückfrage und stehendem Motor, danach wird nachgelesen, ob er wirklich leer ist
- Die alten Fehler bleiben in der App unter „Getriebe: frühere Auslesungen“
- Fehlerspeicher und Adaptionen stehen jetzt in eigenen Abschnitten

## v25
- Getriebe: Jede Auslesung bleibt in der App, auch der Stand vor dem Zurücksetzen. Ansehen geht ohne Verbindung unter Diagnose → „Getriebe: frühere Auslesungen“
- Getriebe: Die App zeigt, welche Werte sich seit der letzten Auslesung geändert haben. So siehst du, was das Getriebe neu lernt
- Zurückgesetzt wird erst, wenn die alten Werte sicher abgelegt sind

## v24
- Neu unter Diagnose: Automatikgetriebe auslesen, mit K+DCAN-Kabel oder Deep-OBD-Stecker. Für ZF 5HP19 mit Steuergerät GS8.60.4 oder GS8.60.0
- Adaptionen lesen: Schaltdruck, Fülldruck, Überschneidung, Gang einlegen und Wandlerkupplung mit Erklärung. Werte am Anschlag werden rot markiert
- Adaptionen zurücksetzen: nur mit Rückfrage, stehendem Motor und erkannter Software. Das Ergebnis wird nachgelesen, die alten Werte kannst du speichern
- Fehlerspeicher des Getriebes mit Bedeutung und Kilometerstand, dazu Live-Werte wie Gang, Wandlerschlupf und Notlauf
- Noch nicht am echten Auto getestet

## v23
- Selbst fahren: Mit Super 95 steht jetzt „Super 95: Zündung … später“ statt „Klopfregelung nimmt Zündung zurück“. Das ist auch mit der Original-BIN normal und keine Warnung mehr. Gewarnt wird nur, wenn mehr Zündung aus einer Abstimmung mit Super 95 verpufft

## v22
- Neu unter Diagnose: Kennfelder aus dem Steuergerät auslesen und als BIN sichern (64 KB), mit K+DCAN-Kabel oder Deep-OBD-Stecker. Es wird nur gelesen
- Die ausgelesene BIN wird mit Checksummen geprüft und mit der geöffneten BIN verglichen. So siehst du auch, ob ein Flash richtig angekommen ist

## v21
- Neu unter Fahrt: „Messfahrten“. Vollgaszüge aus einer Aufzeichnung auswerten, Vorher und Nachher vergleichen, mit ehrlicher Angabe der Messgenauigkeit
- Drehmoment aus der Beschleunigung und gemessene Luftfüllung, umgerechnet auf 20 °C und 1013 hPa. Gang wird automatisch erkannt
- Abgleich: Leistung, Selbst fahren und Probefahrt rechnen auf Wunsch mit deinem Motor und deinem Gewicht
- Diagnose: Aufnahme direkt mit „Als Messfahrt auswerten“ übernehmen, Zeitstempel auf die Millisekunde

## v20
- Selbst fahren: + und − reagieren jetzt auch, während ein Finger auf dem Gas liegt
- Selbst fahren im Querformat: Drehzahlmesser und Pedale nebeneinander
- Genauer: Der beste Zündwinkel kommt jetzt aus BMWs eigenem Kennfeld statt aus einer Annahme. Die Serie liegt bei hoher Last schon fast genau darauf, mehr Zündung bringt deshalb rechnerisch nichts
- Gegenprobe mit BMW-Werten für 0–1000 m: 530i 27,4 s (Werk 27,2), 525i 29,0 s (Werk 28,9)
- Geänderte Achsen werden im Editor angezeigt und in „Fahrt“ berücksichtigt
- Leistungskurve läuft bei wenig Drehmoment nicht mehr aus dem Bild

## v19
- Neu unter Fahrt: „Selbst fahren“ mit Gas, Bremse und Gängen in Echtzeit. Begrenzer je Gang, Schubabschaltung, Gaspedal-Kennlinie und Launch Control kommen aus der BIN
- Aktives Kennfeld live: zeigt, welche Felder von Zündung und VANOS du gerade fährst und welche du geändert hast
- Neues Motormodell aus BMWs eigenen Tabellen in der BIN (Füllung, Moment, Reibung, Zündwirkungsgrad), abgeglichen auf die Werkskurven. VANOS-Änderungen werden jetzt mitgerechnet
- Leistung: Mehr Zündung bringt laut diesen Tabellen deutlich weniger, als die App bisher angezeigt hat. Auch der Verlust mit Super 95 fällt kleiner aus

## v18
- Fahrt: Stark gesenkte Drehzahlbegrenzer werden richtig gerechnet. Vorher wurden Werte unter 4000 U/min ignoriert, und bei 4000 bis 5500 U/min blieb das Schaltgetriebe bei Vollgas in den unteren Gängen hängen
- Fahrt: Ohne Drehzahlbegrenzer wird bei Vollgas geschaltet, sobald der nächste Gang mehr Kraft bringt, statt bis 8000 U/min zu drehen
- Fahrt: Tempobegrenzer auf 60 km/h wird berücksichtigt

## v17
- Warnung am Schalter und auf der Startseite, wenn ein Patch eine Abstimmung oder ein geändertes Kennfeld wirkungslos macht
- „Weniger Kennfelder“ legt auch „Mehr Zündung“ still, nicht nur die VANOS-Optimierung. Das zeigt die App jetzt an
- Startseite: Warnungen stehen jetzt immer ganz oben
- Rückfrage, bevor ein Patch beim Ein- oder Ausschalten eigene Werte überschreibt, mit Anzahl und Kennfeld

## v16
- Fahrt: Felgengröße (15 bis 19 Zoll) und Sprit (Super 95, Super Plus 98, 102 Oktan) wählbar
- Fahrt: Höchsttempo und 0–100 stimmen jetzt mit den Werksangaben überein. Vorher war die Achsübersetzung beim Schaltgetriebe falsch und der Vollgaslauf zu kurz
- Vollgas startet bei 0 km/h und läuft bis zum Höchsttempo, mit Werksangabe zum Vergleich
- Neu unter Patches: Begrenzer für Drehzahl und Tempo ändern oder ausschalten, weich und hart, mit Warnungen
- Passendes E39-Modell je Motor (520i, 525i, 528i, 530i), Tempo- und Drehzahlbegrenzer aus der BIN

## v15
- Erster Start viel einfacher: Die Kennfeld-Beschreibung für Software 430069 ist eingebaut (MS4X v1.16), es braucht nur noch die eigene BIN
- Startseite zeigt Motor, Software und Checksummen und führt direkt weiter
- Eigene XDF weiterhin möglich, zurück zur eingebauten über das Menü
- Änderungen erscheinen etwa dreimal so schnell, unsichtbare Bereiche werden erst beim Öffnen gezeichnet
- Eingelesene XDFs bleiben über App-Updates erhalten

## v14
Zweite Fehlersuche:
- Behoben: Mit einer 64-KB-Definition (…_64K.xdf) waren alle Adressen falsch. Jetzt passen 64-KB- und 512-KB-Dateien in jeder Kombination
- Eine XDF für eine andere Software-Version wird abgelehnt statt falsche Werte zu zeigen
- Warnung, wenn eine „Extended Load“-XDF zu einer normalen BIN geladen ist
- Nur teilweise aktive Patches werden als Warnung angezeigt
- BMW-Diagnose: verspätete Antworten werden sicher verworfen

## v13
- Neu: BMW-Diagnose wie bei INPA über K+DCAN-Kabel (mit OTG-Adapter) oder Bluetooth-Stecker mit Deep-OBD-Firmware
- BMW-Fehlerspeicher der Motorsteuerung mit BMW-Code, Fehlerart, Häufigkeit und Zustand (liegt an, sporadisch, gespeichert)
- Schnelle Live-Daten mit Zündwinkel und Klopfrücknahme je Zylinder, VANOS, Lambdareglern und mehr (braucht den Patch „Mehr Logger-Werte“)
- Aufnahmen mit einem Tipp im Klopf-Log auswerten
- Noch nicht am Auto getestet

## v12
- Diagnose: Alle 249 Fehlercodes, die das MS43 melden kann, haben jetzt einen deutschen Text (25 fehlten, darunter DISA und Drosselklappe)
- Fehlercodes werden immer mit dem richtigen Buchstaben angezeigt, Texte zur Sekundärluft genauer
- Live-Daten deutlich schneller: Drehzahl, Luftmasse, Last, Zündung und Drosselklappe in jeder Runde, träge Werte reihum
- Neu: Spannung der Lambdasonden, Zustand der Lambdaregelung und Aktualisierungen pro Sekunde
- Diagnosebericht als Textdatei speichern

## v11
Fehlersuche in der ganzen App:
- Diagnose: Antwortet das Auto nicht, steht dort nicht mehr „Keine gespeicherten Fehler“
- Live-Daten: Stopp oder Verbindungsabbruch speichert eine laufende Aufnahme, veraltete Werte bleiben nicht mehr stehen
- Klopf-Log: Ein zweiter Druck zieht die Zündung nicht mehr doppelt zurück
- BIN mit 64 KB lässt sich speichern, Checksummen werden korrigiert
- „Gespeichert“ erscheint erst, wenn die Datei wirklich geschrieben und geprüft ist
- Verbindungsaufbau lässt sich zuverlässig abbrechen
- Dateien werden nicht mehr in das Android-Cloud-Backup übernommen
- Dieselbe Datei lässt sich nach einem Abbruch erneut wählen

## v10
- Behoben: Mit aktiven Patches stand auf der Startseite noch „Original – nichts geändert“
- Die Startseite nennt jetzt die Zahl der geänderten Kennfelder und Patches
- Behoben: „Alte Launch Control entfernen“ galt nach dem Einschalten von „Mehr Logger-Werte“ fälschlich als aktiv und konnte den Logger-Code überschreiben
- Patches, die dieselbe Stelle ändern, schließen sich jetzt gegenseitig aus (Luftmassenmesser 2048 und 4096 kg/h)
- Kennfelder und Einstellungen unter den Patches als aufgeräumte Liste, nichts ragt mehr über den Rand
- Behoben: Farbreste über der Kopfzeile beim Scrollen in Kennfeldern
- M52TUB28 wird als Umbau auf MS43 bezeichnet, da er ab Werk ein MS42 hat

## v9
- Alle MS43-Motoren: M54B22, M54B25, M54B30 und M52TUB28 werden an der BIN erkannt
- VANOS-Optimierung für alle vier Motoren, auf die Serienwerte des jeweiligen Motors übertragen (außer beim M54B30 nicht erprobt)
- Schwelle für hohe Last, Warnungen und Leistungskurve richten sich nach dem Motor
- Neue Warnung bei VANOS-Winkeln, die die Nockenwelle nicht erreicht

## v8
- Neu: VANOS-Optimierung für den M54B30 nach dem MS4X-Wiki (DoCr), als Schalter unter Patches
- Der Vorschlag für den M54B30 ist jetzt aufgeteilt und einzeln schaltbar unter Patches: Zündung für Super Plus 98 und Vollgas etwas fetter
- Startseite aufgeräumt

## v7
- Neuer Vergleich: alle geänderten Kennfelder auf einen Blick, gegen das Original oder eine zweite BIN
- Im Kennfeld zwischen Jetzt, Original, Differenz und Prozent umschalten, auch im 3D-Diagramm und mit gleicher Farbskala
- Einzelne Kennfelder zurücksetzen oder aus der zweiten BIN übernehmen
- Vergleich als Tabelle (CSV) speichern

## v6
Neuer Kennfeld-Editor nach dem Vorbild von TunerPro:
- Werte um einen festen Betrag, um Prozent oder auf einen Festwert ändern
- Auswahl: Feld, Zeile, Spalte, freier Bereich oder ganzes Kennfeld
- Werkzeuge: Glätten, Verlauf zwischen Eckwerten, Kopieren und Einfügen, Auswahl auf Original
- Ansichten: Werte, Änderung und Änderung in Prozent
- Diagramm: Linie mit Original oder drehbare 3D-Fläche
- Zeilen- und Spaltenköpfe bleiben beim Scrollen sichtbar
- Behoben: Einige Konstanten zeigten Rohwerte, weil ihre Formel in der XDF nicht erkannt wurde

## v5
- Neue, ruhige Gestaltung: eine Akzentfarbe, einheitliche Symbole, weniger Rahmen
- Kennfelder als übersichtliche Liste, mit Farblegende (blau = niedrig, rot = hoch) und Markierung für erhöhte und verringerte Werte
- Neues App-Symbol

## v4
- Änderungen gehen nicht mehr verloren, wenn die App direkt danach geschlossen wird

Neu seit v2: fünf Bereiche, Rückgängig und Wiederholen, schnellerer Start, mehr Speicherplatz.

## v3
- Fünf Bereiche mit Leiste unten statt einer langen Seite
- Rückgängig und Wiederholen für alle Änderungen, auch für Patches
- App startet mit gespeicherten Dateien deutlich schneller
- Mehr Platz für gespeicherte Dateien, vorhandene Daten werden übernommen
- „Ganzes Kennfeld“ bleibt nach + und − gewählt
- Rückfrage, bevor eine neue BIN deine Änderungen ersetzt
- Zurück-Taste führt erst zum Start, statt die App zu schließen

## v2
- MS4X Community Patchlist v2.9.2 ist fest eingebaut, kein Laden mehr nötig
- Updates direkt in der App laden und installieren (Menü ⋯ → Nach Updates suchen)
- Diagnose: BMW-Direktabfrage entfernt, sie nutzte das falsche Protokoll und konnte an der MS43 nicht funktionieren
- Mehrere Fehlercode-Erklärungen berichtigt
- Anzeige unter Android 15 verdeckt die Statusleiste nicht mehr

## v1.0
- Erste APK: Tuning-Simulator, Checksummen, Logger-Import und OBD-Diagnose
