# Portfolio von Pascal Wagner

Statische Portfolio-Website auf Deutsch und Englisch. Node.js erzeugt vollständige HTML-Seiten ohne zusätzliche Pakete. Im Browser werden CSS und ein kleines Skript für Filter und externe Videos geladen.

## Lokal starten

Node.js 24 und Python 3 verwenden. Im Projektordner ausführen.

```sh
node build.mjs
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

[Lokale Startseite](http://127.0.0.1:4173/) öffnen. Unter Windows kann `py` anstelle von `python` verwendet werden. Nach jeder Inhalts- oder Designänderung erneut `node build.mjs` ausführen und die Seite aktualisieren. `dist/` wird bei jedem Build neu erzeugt.

## Projekte hinzufügen und bearbeiten

In `content/projects.json` einen vorhandenen Eintrag kopieren oder direkt bearbeiten. Pfade beginnen mit `assets/`. Für zweisprachige Felder ein Objekt mit `de` und `en` verwenden. Gemeinsame Werte wie App-Namen können als Zeichenkette angegeben werden.

| Feld | Inhalt |
| --- | --- |
| `slug` | Eindeutiger URL-Name, zum Beispiel `mein-projekt` |
| `title`, `description` | Name und Einleitung |
| `categories` | Liste aus `motion`, `video`, `graphic`, `digital`, `app`, `learning` |
| `cover`, `coverAlt` | Vorschaubild und Alternativtext für informative Bilder |
| `screenshot`, `screenshotAlt` | Optionaler App-Screenshot im Smartphone-Mockup |
| `year`, `client`, `role`, `software` | Jahr, Auftraggeber, persönliche Rolle und Liste der Programme |
| `brief`, `approach`, `process`, `outcome` | Aufgabenstellung, Ansatz, Prozess und Ergebnis |
| `gallery` | Liste mit Objekten aus `src`, `alt` und optional `caption` |
| `video` | Medienkonfiguration oder `null` |
| `preview` | Optionaler HTTPS-Link auf eine interaktive App-Vorschau |
| `order` | Kleinere Zahlen erscheinen zuerst |
| `visible`, `placeholder` | Sichtbarkeit und Kennzeichnung als Platzhalter |

Projekte mit der Kategorie `app` erscheinen auch im App-Bereich. Ein Screenshot erscheint im Geräte-Mockup, wenn kein Vorschaubild gesetzt ist. Leere optionale Angaben werden ausgeblendet. In einem öffentlichen Repository bleiben die Quelldateien einsehbar. Vertrauliche Arbeitsproben und personenbezogene Dateien erst nach Freigabe und Bereinigung hinzufügen.

## Medien austauschen

Dateien in `assets/` speichern und die Pfade in der Projektdatei anpassen. Für Bilder eignen sich WebP oder AVIF. Die mitgelieferten abstrakten Motive wurden als Illustrationen für das Portfolio generiert und sind als Projektvorschauen gekennzeichnet. `assets/hero.webp` ist das Startmotiv. Die lokal eingebundene Schrift Manrope steht unter der SIL Open Font License.

Beispiele für das Feld `video` (IDs durch die des freigegebenen Videos ersetzen).

```json
{"type":"local","src":"assets/arbeitsprobe.mp4","poster":"assets/standbild.webp","captions":"assets/untertitel-de.vtt"}
{"type":"youtube","id":"VIDEO_ID_11","poster":"assets/standbild.webp"}
{"type":"vimeo","id":"123456789","poster":"assets/standbild.webp"}
```

Für lokale Videos werden Daten beim Abspielen angefordert. Für YouTube und Vimeo steht ein Datenschutzhinweis direkt am Player. Erst der Klick auf das Play-Symbol lädt den Player und fordert die Wiedergabe an. Ein lokales Standbild hält die Vorschau frei von Drittanbieter-Anfragen. Die gleiche Konfiguration in `showreel` ergänzt ein Showreel auf der Startseite.

Mit `"format":"portrait"` lässt sich ein externer Player für Hochformatvideos einstellen. Für einen LinkedIn-Beitrag als externen Link steht `{"type":"linkedin","src":"https://www.linkedin.com/feed/update/…" }` zur Verfügung.

## Profil und Rechtstexte aktualisieren

- `content/profile.json` enthält Name, LinkedIn, GitHub, Anschrift, Showreel und öffentliche Website-Adresse. `resume` erhält den Pfad zur freigegebenen PDF, zum Beispiel `assets/lebenslauf.pdf`.
- Die E-Mail-Adresse lokal in `content/.email.local` hinterlegen. Die Datei ist von Git ausgeschlossen.
- `content/copy.mjs` enthält die zweisprachigen Profil-, Kompetenz- und Rechtstexte.
- Vor der Veröffentlichung geprüfte Kontaktangaben und freigegebenen Lebenslauf eintragen. Impressum und Datenschutzerklärung an den tatsächlichen Betrieb, die Datenverarbeitung und die aktivierten Dienste anpassen. Die mitgelieferten Texte sind Entwürfe. [§ 5 DDG](https://www.gesetze-im-internet.de/ddg/__5.html) · [DSGVO, Art. 13](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679)

## Über GitHub Pages veröffentlichen

1. Die freigegebenen Quelldateien in ein öffentliches GitHub-Repository übertragen. Für GitHub Free ist GitHub Pages für öffentliche Repositories vorgesehen.
2. Unter **Settings → Secrets and variables → Actions** das Repository-Secret `PORTFOLIO_EMAIL` mit der Kontaktadresse anlegen. Der Workflow übernimmt die öffentliche Pages-Adresse für kanonische URLs und die Sitemap.
3. Im Repository unter **Settings → Pages → Build and deployment** die Quelle **GitHub Actions** wählen.
4. Nach `main` pushen oder den Workflow **GitHub Pages** im Tab **Actions** manuell starten. Er baut `dist/` und veröffentlicht das Ergebnis. Die öffentliche Adresse erscheint beim Deployment.

[GitHub Pages einrichten](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

