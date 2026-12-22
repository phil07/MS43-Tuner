# Release

## Neue Version veröffentlichen

1. Änderung machen.
2. In `app/version.js` die Version um eins erhöhen, z. B. `v2` → `v3`.
3. In `CHANGELOG.md` einen Abschnitt `## v3` ergänzen. Er erscheint im Update-Hinweis der App.
4. Auf `main` pushen oder Pull Request mergen.

`android-release.yml` testet, baut, signiert und veröffentlicht die APK. Installierte Apps bieten sie danach als Update an. Wurde die App geändert, aber die Version nicht erhöht, schlägt der Lauf fehl. Reine Doku-Änderungen erzeugen kein Release.

## Einmalige Einrichtung

Unter **Settings → Secrets and variables → Actions** zwei Secrets anlegen:

| Secret | Inhalt |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Signierschlüssel als Base64-Text |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort des Schlüssels |

Danach unter **Actions → Android-APK → Run workflow** den ersten Lauf starten.

Das Repo muss öffentlich sein, sonst kann die App die Releases nicht ohne Anmeldung abrufen.

## Signierschlüssel

Android nimmt ein Update nur an, wenn es mit demselben Schlüssel signiert ist wie die installierte App. Geht der Schlüssel verloren, müssen alle Nutzer die App neu installieren und verlieren ihre gespeicherten Dateien. Deshalb an einem sicheren Ort aufbewahren und nie einchecken. `android/signing-cert.sha256` enthält nur den öffentlichen Fingerabdruck; die CI vergleicht ihn mit der gebauten APK.
