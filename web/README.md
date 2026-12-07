# Website

Die öffentliche Projektseite für Secure Client Additions. Rein statisch: HTML
und CSS, ohne JavaScript, Framework, Build-Schritt oder externe Abhängigkeiten.

Es werden keine Release-Daten nachgeladen und keine externen Links angezeigt.

## Lokal entwickeln

Die Seite nicht per Doppelklick über `file://` öffnen. Einen einfachen lokalen
Server starten:

```sh
python3 -m http.server 8000 -d web
```

Dann `http://localhost:8000` öffnen.

## Veröffentlichung

GitHub Pages aus dem Ordner `web/` (Workflow `.github/workflows/pages.yml`).
In den Repo-Einstellungen muss Pages auf „GitHub Actions“ stehen.
