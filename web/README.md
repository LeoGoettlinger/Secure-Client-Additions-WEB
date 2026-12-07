# Website

Die öffentliche Seite für Secure Client Additions. Statisch: HTML, CSS,
JavaScript. Kein Framework, kein Build-Schritt, keine externen Abhängigkeiten.

Version, Dateiname, Größe und SHA-256 werden zur Laufzeit aus dem Release
(`api.github.com/repos/LeoGoettlinger/Secure-Client/releases/latest`) und der
Allowlist (`raw.githubusercontent.com/LeoGoettlinger/SC-ModPack/...`) gelesen.
Nichts davon steht fest im Code.

## Lokal entwickeln

Die Seite nicht per Doppelklick über `file://` öffnen — der Browser blockiert
dann das Nachladen der Daten. Stattdessen einen einfachen Server starten:

```sh
python3 -m http.server 8000 -d web
```

Dann `http://localhost:8000` öffnen.

## Veröffentlichung

GitHub Pages aus dem Ordner `web/` (Workflow `.github/workflows/pages.yml`).
In den Repo-Einstellungen muss Pages auf „GitHub Actions“ stehen.
